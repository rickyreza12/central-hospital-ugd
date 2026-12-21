import { NextResponse } from 'next/server';
import { pool } from '@/database';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    await pool.query('SELECT 1');
    return NextResponse.json({ status: 'ok', db: 'connected' });
  } catch {
    return NextResponse.json({ status: 'unavailable', db: 'error' }, { status: 503 });
  }
}
