import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { databaseIsConfigured, query } from '@/db';

function text(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function verifySignature(raw: string, signature: string, secret: string) {
  const expected = createHmac('sha256', secret).update(raw).digest('hex');
  return expected.length === signature.length && timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function POST(request: Request) {
  const secret = process.env.PROVIDER_WEBHOOK_SECRET;
  if (!databaseIsConfigured() || !secret) return NextResponse.json({ ok: false, error: 'Provider relay is not configured.' }, { status: 503 });
  const raw = await request.text();
  const signature = request.headers.get('x-booksrez-provider-signature') || '';
  if (!verifySignature(raw, signature, secret)) return NextResponse.json({ ok: false, error: 'Invalid provider signature.' }, { status: 401 });

  try {
    const input = JSON.parse(raw) as Record<string, unknown>;
    const eventId = text(input.eventId, 160);
    const mailpieceId = text(input.mailpieceId, 160);
    const status = text(input.status, 40);
    const occurredAt = text(input.timestamp, 50) || new Date().toISOString();
    if (!eventId || !mailpieceId || !status || !/^\d{4}-\d\d-\d\dT/.test(occurredAt)) return NextResponse.json({ ok: false, error: 'eventId, mailpieceId, status, and timestamp are required.' }, { status: 400 });
    const result = await query(`INSERT INTO provider_relay_events(event_id,mailpiece_id,status,occurred_at,raw_json)
      VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT(event_id) DO NOTHING`, [eventId, mailpieceId, status, occurredAt, raw]);
    return NextResponse.json({ ok: true, duplicate: result.rowCount === 0 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid provider event.' }, { status: 400 });
  }
}
