import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export async function openDatabase(sqlitePath) {
  let query;
  if (process.env.DATABASE_URL) {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    query = async (sql, values = []) => {
      let index = 0;
      const result = await pool.query(sql.replace(/\?/g, () => `$${++index}`), values);
      return result.rows;
    };
  } else {
    if (process.env.RENDER) throw new Error('DATABASE_URL is required on Render.');
    if (sqlitePath !== ':memory:') mkdirSync(dirname(sqlitePath), { recursive: true });
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(sqlitePath);
    query = async (sql, values = []) => {
      const statement = db.prepare(sql);
      if (/^\s*(SELECT|WITH)\b/i.test(sql)) return statement.all(...values);
      statement.run(...values);
      return [];
    };
  }
  for (const sql of [
    `CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY, author TEXT NOT NULL, category TEXT NOT NULL,
      title TEXT NOT NULL, body TEXT NOT NULL, rating INTEGER, created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS replies (
      id TEXT PRIMARY KEY, post_id TEXT NOT NULL, author TEXT NOT NULL,
      body TEXT NOT NULL, created_at TEXT NOT NULL
    )`,
    'CREATE INDEX IF NOT EXISTS replies_post ON replies(post_id, created_at)'
  ]) await query(sql);
  return query;
}
