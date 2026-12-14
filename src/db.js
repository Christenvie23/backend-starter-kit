import pg from 'pg';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// Idle clients can be dropped by hosted databases (e.g. Neon). Without this
// handler, that error would crash the whole process.
pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err.message);
});

export const query = (text, params) => pool.query(text, params);
