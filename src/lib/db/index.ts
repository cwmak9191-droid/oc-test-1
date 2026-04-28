import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl && process.env.NODE_ENV !== 'production') {
  console.warn('⚠️  DATABASE_URL not set. Using mock for local dev.');
}

const sql = databaseUrl ? neon(databaseUrl) : null;

export { sql };

export async function getDb() {
  if (!sql) {
    throw new Error('Database not configured. Set DATABASE_URL environment variable.');
  }
  return sql;
}