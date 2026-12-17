// Kết nối SQL Server bằng thư viện mssql
import sql from 'mssql';
import 'dotenv/config';

const config = {
  server: process.env.DB_SERVER || 'localhost',
  port: Number(process.env.DB_PORT) || 1433,
  database: process.env.DB_NAME || 'WedMate',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_CERT !== 'false',
    useUTC: false, // giờ trong DB là giờ máy (SYSDATETIME), không đổi sang UTC
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

// Nếu dùng SQL Server dạng "named instance" (vd: localhost\SQLEXPRESS) thì bỏ cổng, dùng instanceName
if (config.server.includes('\\')) {
  const [server, instanceName] = config.server.split('\\');
  config.server = server;
  config.options.instanceName = instanceName;
  delete config.port;
}

let poolPromise;
export function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config).connect();
    poolPromise.catch(() => { poolPromise = undefined; });
  }
  return poolPromise;
}

export async function closePool() {
  if (poolPromise) {
    const pool = await poolPromise.catch(() => null);
    poolPromise = undefined;
    await pool?.close();
  }
}

function bind(request, params) {
  for (const [k, v] of Object.entries(params)) request.input(k, v === undefined ? null : v);
  return request;
}

/**
 * Chạy câu lệnh SQL có tham số (chống SQL injection).
 *   await query('SELECT * FROM Tasks WHERE PlanId = @planId', { planId: 1 })
 * Trả về mảng bản ghi.
 */
export async function query(text, params = {}) {
  const pool = await getPool();
  const result = await bind(pool.request(), params).query(text);
  return result.recordset ?? [];
}

/** Như query nhưng chỉ lấy bản ghi đầu tiên (hoặc null). */
export const one = async (text, params) => (await query(text, params))[0] ?? null;

/**
 * Chạy nhiều câu lệnh trong 1 transaction: lỗi ở bất kỳ bước nào thì hoàn tác tất cả.
 *   await withTransaction(async (tx) => {
 *     const p = await tx.one('INSERT ... OUTPUT INSERTED.Id AS id ...', {...});
 *     await tx.query('INSERT ...', {...});
 *   });
 */
export async function withTransaction(fn) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  const tx = {
    query: async (text, params = {}) => (await bind(new sql.Request(transaction), params).query(text)).recordset ?? [],
    one: async (text, params) => (await tx.query(text, params))[0] ?? null,
  };
  try {
    const result = await fn(tx);
    await transaction.commit();
    return result;
  } catch (e) {
    await transaction.rollback().catch(() => {});
    throw e;
  }
}

export { sql, config as dbConfig };
