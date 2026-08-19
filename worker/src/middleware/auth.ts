import { Context, Next } from 'hono';
import { verify } from 'hono/jwt';
import { getCookie, deleteCookie } from 'hono/cookie';
import { getDb, dbQuery } from '../database/db';
import { UserRole, UserSession } from '../../../src/types/api';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';
import { hashSessionToken } from '../security/session-token';

/**
 * Authentication Middleware: Checks the HttpOnly session cookie,
 * verifies the JWT token, and checks session validity in the database.
 */
export async function authMiddleware(c: Context, next: Next) {
  const token = getCookie(c, 'mija_session') || c.req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    throw new UnauthorizedError('Bạn chưa đăng nhập hoặc phiên làm việc đã kết thúc.');
  }

  let payload: any;
  try {
    payload = await verify(token, c.env.JWT_SECRET, 'HS256');
  } catch (jwtError: any) {
    deleteCookie(c, 'mija_session', { path: '/' });
    if (jwtError.name === 'JwtTokenExpired') {
      throw new UnauthorizedError('Phiên đăng nhập đã hết hạn (JWT Expired).');
    }
    throw new UnauthorizedError(`Chữ ký phiên đăng nhập không hợp lệ: ${jwtError.message}`);
  }

  const tokenHash = await hashSessionToken(token);
  
  // Check session in database
  const pool = getDb(c.env);
  const sessions = await dbQuery<any[]>(
    pool,
    'SELECT id, user_id FROM sessions WHERE token_hash = ? AND expires_at > NOW() AND revoked_at IS NULL',
    [tokenHash]
  );

  if (sessions.length === 0) {
    deleteCookie(c, 'mija_session', { path: '/' });
    throw new UnauthorizedError('Phiên làm việc đã bị thu hồi hoặc hết hạn.');
  }

  // Set user session payload in Hono context
  c.set('user' as any, {
    id: payload.sub,
    email: payload.email,
    fullName: payload.fullName,
    roles: payload.roles,
    schools: payload.schools,
  } as UserSession);

  await next();
}

/**
 * Helper to require a user to have at least one of the specified roles globally.
 */
export function requireRole(allowedRoles: UserRole[]) {
  return async (c: Context, next: Next) => {
    const user = c.get('user' as any) as UserSession | undefined;
    if (!user) {
      throw new UnauthorizedError();
    }

    const hasRole = user.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      throw new ForbiddenError('Bạn không có quyền thực hiện chức năng này.');
    }

    await next();
  };
}

/**
 * Helper to require membership and specific role inside a school context.
 * The endpoint path must contain :schoolId parameter or it must be passed in query/body.
 * This ensures strict multi-tenant isolation.
 */
export function requireSchoolAccess(allowedRoles?: UserRole[]) {
  return async (c: Context, next: Next) => {
    const user = c.get('user' as any) as UserSession | undefined;
    if (!user) {
      throw new UnauthorizedError();
    }

    // Attempt to extract schoolId from route params, query, or body
    const schoolId = c.req.param('schoolId') || c.req.query('schoolId');
    if (!schoolId) {
      throw new ForbiddenError('Yêu cầu mã định danh trường học (schoolId) để kiểm tra quyền truy cập.');
    }

    // Platform admin bypassed
    if (user.roles.includes('platform_admin')) {
      await next();
      return;
    }

    // Check if user is a member of the school
    const schoolMembership = user.schools.find((s) => s.id === schoolId);
    if (!schoolMembership) {
      throw new ForbiddenError('Bạn không thuộc thành viên của trường học này.');
    }

    // Check if specific role is required inside the school
    if (allowedRoles && allowedRoles.length > 0) {
      const hasRequiredRole = schoolMembership.roles.some((r) => allowedRoles.includes(r));
      if (!hasRequiredRole) {
        throw new ForbiddenError('Bạn không có quyền hạn cần thiết tại trường học này.');
      }
    }

    await next();
  };
}
