import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'drizzle-kit';

fs.mkdirSync(path.dirname(process.env.DATABASE_URL ?? './data/central-hospital-ugd.db'), { recursive: true });

export default defineConfig({
  schema: './src/database/schema/index.ts',
  out: './src/database/migrations',
  dialect: 'sqlite',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? './data/central-hospital-ugd.db',
  },
});
