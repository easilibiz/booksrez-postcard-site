import { NextResponse } from 'next/server';
import { databaseIsConfigured, query } from '@/db';

export async function GET() {
  try {
    if (!databaseIsConfigured()) return NextResponse.json({ ok: false, database: 'not-configured' }, { status: 503 });
    await query('SELECT 1');
    return NextResponse.json({ ok: true, database: 'ready' });
  } catch {
    return NextResponse.json({ ok: false, database: 'unavailable' }, { status: 503 });
  }
}
