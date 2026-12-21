import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { attachDatabasePool } from '@vercel/functions';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL;
export const pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 10000, idleTimeoutMillis: 10000 });
if (process.env.VERCEL) attachDatabasePool(pool);
export const db = drizzle(pool, { schema });
