import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');

const directory = path.dirname(fileURLToPath(import.meta.url));
const schema = await readFile(path.join(directory, '..', 'db', 'schema.sql'), 'utf8');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

try {
  await pool.query(schema);
  console.log('PostgreSQL schema is ready.');
} finally {
  await pool.end();
}
