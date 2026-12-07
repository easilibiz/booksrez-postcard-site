import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { query } from '@/db';
import { findRecipientByToken } from '@/lib/personalization-postgres';

export async function POST(request: Request) {
  try {
    const input = await request.json() as { token?: unknown; eventId?: unknown; visitKind?: unknown };
    const token = typeof input.token === 'string' ? input.token.trim().slice(0, 160) : '';
    const recipient = token ? await findRecipientByToken(token) : null;
    if (!recipient) return NextResponse.json({ ok: false }, { status: 404 });
    const eventId = typeof input.eventId === 'string' ? input.eventId.trim().slice(0, 160) : randomUUID();
    const visitKind = input.visitKind === 'repeat' ? 'repeat' : 'unique';
    await query(`INSERT INTO campaign_events (campaign_id,recipient_id,event_type,event_key,path) VALUES ($1,$2,$3,$4,$5) ON CONFLICT(event_key) DO NOTHING`, [recipient.campaignId, recipient.recipientId, `landing_page_visit_${visitKind}`, `${recipient.recipientId}:${eventId}`, `/r/${token}`]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
