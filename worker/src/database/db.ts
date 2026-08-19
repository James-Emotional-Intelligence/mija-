import { createPool, Pool } from 'mysql2/promise';
import { Env } from '../env';
import { AppError } from '../utils/errors';

let globalPool: Pool | null = null;

export function classifyDatabaseError(error: any): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const code = error?.code || error?.errno || 'UNKNOWN';

  // If pool or connection suffered a fatal socket error, clear cached global pool for auto-recovery
  if (
    code === 'ECONNRESET' ||
    code === 'PROTOCOL_CONNECTION_LOST' ||
    code === 'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNREFUSED'
  ) {
    globalPool = null;
  }

  if (code === 'ER_ACCESS_DENIED_ERROR' || code === 1045) {
    return new AppError(
      'DATABASE_CONFIGURATION_ERROR',
      'Lỗi xác thực tài khoản MySQL (Access Denied). Vui lòng kiểm tra lại cấu hình DB.',
      503,
      { originalCode: code, message: error?.message }
    );
  }

  if (
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'PROTOCOL_CONNECTION_LOST' ||
    code === 'ER_BAD_DB_ERROR' ||
    code === 'ENOTFOUND' ||
    code === 'EHOSTUNREACH'
  ) {
    return new AppError(
      'DATABASE_UNAVAILABLE',
      'Hệ thống cơ sở dữ liệu đang kết nối lại hoặc tạm thời không khả dụng.',
      503,
      { originalCode: code, message: error?.message }
    );
  }

  return new AppError(
    'DATABASE_ERROR',
    `Lỗi truy vấn cơ sở dữ liệu: ${error?.message || 'Không xác định'}`,
    503,
    { originalCode: code }
  );
}

/**
 * Get or initialize database pool compliant with Cloudflare Workers I/O isolation.
 */
export function getDb(env: Env): Pool {
  const reqEnv = env as any;

  // 1. If running within a Hono request that has a shadowed env
  if (reqEnv && typeof reqEnv === 'object' && '_request_pool' in reqEnv) {
    if (reqEnv._request_pool) {
      return reqEnv._request_pool;
    }
  } else {
    // 2. Fallback outside request context (cron, queue, scripts)
    if (globalPool) {
      return globalPool;
    }
  }

  const poolConfig: any = {
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 5,
    idleTimeout: 10000,
    connectTimeout: 5000,
    queueLimit: 0,
    enableKeepAlive: false,
    disableEval: true,
  };

  // 1. Check for Hyperdrive first
  if (env.DB_HYPERDRIVE?.connectionString) {
    poolConfig.uri = env.DB_HYPERDRIVE.connectionString;
  } 
  // 2. Fallback to direct credentials (local development)
  else if (env.MYSQL_HOST) {
    poolConfig.host = env.MYSQL_HOST;
    poolConfig.port = Number(env.MYSQL_PORT) || 3306;
    poolConfig.user = env.MYSQL_USERNAME || '';
    poolConfig.password = env.MYSQL_PASSWORD || '';
    poolConfig.database = env.MYSQL_DATABASE || '';
  }

  if (!poolConfig.uri && !poolConfig.host) {
    throw new AppError(
      'DATABASE_CONFIGURATION_ERROR',
      'Thiếu cấu hình cơ sở dữ liệu. Vui lòng cung cấp DB_HYPERDRIVE hoặc các biến MYSQL_*.',
      503
    );
  }

  const pool = createPool(poolConfig);

  if (reqEnv && typeof reqEnv === 'object' && '_request_pool' in reqEnv) {
    reqEnv._request_pool = pool;
  } else {
    globalPool = pool;
  }

  return pool;
}

/**
 * Reset global pool (for testing or restart)
 */
export async function resetDbPool(): Promise<void> {
  if (globalPool) {
    try {
      await globalPool.end();
    } catch {
      // ignore
    }
    globalPool = null;
  }
}

/**
 * Helper to run query with parameters safely.
 * Automatic single retry for read queries on transient connection loss.
 */
export async function dbQuery<T = any>(pool: Pool, sql: string, params: any[] = []): Promise<T> {
  const isRead = sql.trim().substring(0, 6).toUpperCase() === 'SELECT';
  try {
    const [rows] = await (pool as any).execute(sql, params);
    return rows as T;
  } catch (error: any) {
    if (isRead) {
      const code = error?.code || '';
      if (code === 'ECONNRESET' || code === 'PROTOCOL_CONNECTION_LOST' || code === 'ETIMEDOUT') {
        try {
          await new Promise((r) => setTimeout(r, 200));
          const [rows] = await (pool as any).execute(sql, params);
          return rows as T;
        } catch (retryErr) {
          throw classifyDatabaseError(retryErr);
        }
      }
    }
    throw classifyDatabaseError(error);
  }
}

/**
 * Helper to run query in a transaction
 */
export async function dbTransaction<T>(
  pool: Pool,
  callback: (connection: any) => Promise<T>
): Promise<T> {
  let connection: any;
  try {
    connection = await pool.getConnection();
  } catch (err) {
    throw classifyDatabaseError(err);
  }

  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Ignore rollback errors
    }
    throw classifyDatabaseError(error);
  } finally {
    try {
      connection.release();
    } catch {
      // Ignore release errors
    }
  }
}

