import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { env } from './env';

let _pool: Pool | null = null;
let _db: ReturnType<typeof drizzle> | null = null;

function initDb() {
  if (!_db) {
    // Use secure env validator - fail-fast if DATABASE_URL missing or invalid
    const { DATABASE_URL } = env();
    
    _pool = new Pool({ connectionString: DATABASE_URL });
    _db = drizzle(_pool);
  }
  return { pool: _pool!, db: _db! };
}

export const pool = new Proxy({} as Pool, {
  get(_, prop) {
    return initDb().pool[prop as keyof Pool];
  }
});

export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_, prop) {
    return initDb().db[prop as keyof ReturnType<typeof drizzle>];
  }
});

