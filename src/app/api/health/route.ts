import { NextResponse } from 'next/server';
import { sqlite } from '@/database';

export async function GET() {
  const row = sqlite.prepare('SELECT 1 AS ok').get() as { ok: number };
  return NextResponse.json({ status: 'ok', db: row.ok === 1 ? 'connected' : 'error' });
}
