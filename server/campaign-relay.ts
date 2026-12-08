import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { databaseIsConfigured } from '@/db';

export const opaqueId = /^[A-Za-z0-9_-]+$/;

export function relayResponse(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function authorizeRelay(request: Request, secret?: string) {
  if (!databaseIsConfigured() || !secret) {
    return relayResponse({ ok: false, error: 'Campaign relay is unavailable.' }, 503);
  }
  const supplied = Buffer.from(request.headers.get('authorization') || '');
  const expected = Buffer.from(`Bearer ${secret}`);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return relayResponse({ ok: false, error: 'Unauthorized.' }, 401);
  }
}
