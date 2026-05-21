import { Pool } from 'pg';

const globalForPool = global;

const pool =
  globalForPool.pgPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 1,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 30000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPool.pgPool = pool;
}

export default pool;
