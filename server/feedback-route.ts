import { NextResponse } from 'next/server';
import { databaseIsConfigured, hashPublicToken, query, withTransaction } from '@/db';
import { findRecipientByToken } from '@/lib/personalization-postgres';

function clean(value: unknown, max: number) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }

export async function POST(request: Request) {
  try {
    if (!databaseIsConfigured()) return NextResponse.json({ ok: false, error: 'Contact forms are not configured.' }, { status: 503 });
    const input = await request.json() as Record<string, unknown>;
    const name = clean(input.name, 120);
    const email = clean(input.email, 160).toLowerCase();
    const formType = clean(input.formType, 30) || 'feedback';
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ ok: false, error: 'Invalid form' }, { status: 400 });
    const recipientToken = clean(input.recipientToken, 160);
    const recipient = recipientToken ? await findRecipientByToken(recipientToken) : null;
    if (recipientToken && !recipient) return NextResponse.json({ ok: false, error: 'Invitation unavailable.' }, { status: 404 });
    if (recipient && formType === 'evaluation') {
      await withTransaction(async (client) => {
        await client.query('SELECT id FROM campaigns WHERE id=$1 FOR UPDATE', [recipient.campaignId]);
        const { rows } = await client.query<{ id: string }>(`INSERT INTO leads (campaign_id,recipient_id,name,email,llc_band,current_tools,message) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [recipient.campaignId, recipient.recipientId, name, email, clean(input.llcBand, 30) || null, clean(input.currentTools, 200) || null, clean(input.message, 2000) || null]);
        await client.query(`INSERT INTO campaign_events (campaign_id,recipient_id,event_type,lead_id) VALUES ($1,$2,'lead_submitted',$3)`, [recipient.campaignId, recipient.recipientId, rows[0].id]);
      });
      return NextResponse.json({ ok: true });
    }
    await query(`INSERT INTO feedback (form_type,campaign_id,recipient_token_hash,name,email,llc_band,current_tools,message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, [formType, clean(input.campaignId, 80) || null, recipientToken ? hashPublicToken(recipientToken) : null, name, email, clean(input.llcBand, 30) || null, clean(input.currentTools, 200) || null, clean(input.message, 2000) || null]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Unable to save feedback' }, { status: 500 });
  }
}
