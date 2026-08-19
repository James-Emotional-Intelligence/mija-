import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { UserRole } from '../../types/api';
import { ServerUnavailable } from '../../components/common/ServerUnavailable';

interface GuardProps {
  children: React.ReactNode;
}

/**
 * Route Guard that requires authentication.
 * Redirects to /login if the user is not authenticated.
 * Displays ServerUnavailable screen if the backend server is down.
 */
export const RequireAuth: React.FC<GuardProps> = ({ children }) => {
  const { user, status, checkSession } = useAuth();
  const location = useLocation();

  if (status === 'BOOTSTRAPPING') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Đang xác thực phiên làm việc MIJA...</p>
        </div>
      </div>
    );
  }

  if (status === 'SERVER_UNAVAILABLE') {
    return <ServerUnavailable onRetry={checkSession} />;
  }

  if (status === 'UNAUTHENTICATED' || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

interface RequireRoleProps extends GuardProps {
  allowedRoles: UserRole[];
}

/**
 * Route Guard that requires a specific role or list of roles.
 * Displays a 403 Forbidden page if unauthorized.
 */
export const RequireRole: React.FC<RequireRoleProps> = ({ children, allowedRoles }) => {
  const { user, status } = useAuth();

  if (status === 'UNAUTHENTICATED' || !user) {
    return <Navigate to="/login" replace />;
  }

  const hasAllowedRole = user.roles.some((role) => allowedRoles.includes(role));

  if (!hasAllowedRole) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-3xl text-center space-y-4">
        <div className="w-16 h-16 bg-brand-error/10 text-brand-error rounded-full flex items-center justify-center text-2xl font-bold">
          403
        </div>
        <h3 className="text-xl font-bold text-slate-800">Quyền truy cập bị từ chối</h3>
        <p className="text-slate-500 max-w-md text-sm">
          Tài khoản của bạn không được cấp quyền hạn cần thiết để xem hoặc thực hiện chức năng tại đường dẫn này.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};

/**
 * Route Guard that requires the user to belong to a school context.
 * Redirects or warns if the user has no schools associated.
 */
export const RequireSchoolContext: React.FC<GuardProps> = ({ children }) => {
  const { user, status } = useAuth();

  if (status === 'UNAUTHENTICATED' || !user) {
    return <Navigate to="/login" replace />;
  }

  // platform_admin can bypass school association
  if (user.roles.includes('platform_admin')) {
    return <>{children}</>;
  }

  const hasSchool = user.schools && user.schools.length > 0;

  if (!hasSchool) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 bg-white border border-slate-200 rounded-3xl text-center space-y-4">
        <div className="w-16 h-16 bg-brand-warning/10 text-brand-warning rounded-full flex items-center justify-center text-2xl font-bold">
          ⚠️
        </div>
        <h3 className="text-xl font-bold text-slate-800">Thiếu thông tin Trường học</h3>
        <p className="text-slate-500 max-w-md text-sm">
          Tài khoản của bạn chưa được liên kết với bất kỳ trường học nào trên hệ thống. Vui lòng liên hệ ban quản trị để được hỗ trợ.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
