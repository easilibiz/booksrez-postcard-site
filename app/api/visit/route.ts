import { NextResponse } from 'next/server';
import { query } from '@/db';
import { findRecipientByToken } from '@/lib/personalization-postgres';

export async function POST(request: Request) {
  try {
    const input = await request.json() as { token?: unknown };
    const token = typeof input.token === 'string' ? input.token.trim().slice(0, 160) : '';
    const recipient = token ? await findRecipientByToken(token) : null;
    if (!recipient) return NextResponse.json({ ok: false }, { status: 404 });
    await query(`INSERT INTO campaign_events (campaign_id,recipient_id,event_type,path) VALUES ($1,$2,'landing_page_visit',$3)`, [recipient.campaignId, recipient.recipientId, `/r/${token}`]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
