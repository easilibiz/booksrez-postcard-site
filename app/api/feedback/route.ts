export { POST } from '@/server/feedback-route';

/* Legacy D1 implementation retained temporarily during the local migration.
import { NextResponse } from 'next/server';
import { ensureDatabase, getDb } from '@/db';
import { campaignEvents, feedback, leads } from '@/db/schema';
import { findRecipientByToken } from '@/lib/personalization';

function clean(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export async function POST(request: Request) {
  try {
    const input = await request.json() as Record<string, unknown>;
    const name = clean(input.name, 120);
    const email = clean(input.email, 160);
    const formType = clean(input.formType, 30) || 'feedback';
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ ok: false, error: 'Invalid form' }, { status: 400 });
    }
    await ensureDatabase();
    const db = getDb();
    const recipientToken = clean(input.recipientToken, 160);
    const recipient = recipientToken ? await findRecipientByToken(recipientToken) : null;

    if (recipient && formType === 'evaluation') {
      await db.insert(leads).values({
          campaignId: recipient.campaign.id,
          recipientId: recipient.recipient.id,
          name,
          email,
          llcBand: clean(input.llcBand, 20) || null,
          currentTools: clean(input.currentTools, 200) || null,
          message: clean(input.message, 2000) || null,
          status: 'new',
          createdAt: new Date().toISOString(),
        });
      await db.insert(campaignEvents).values({
          campaignId: recipient.campaign.id,
          recipientId: recipient.recipient.id,
          eventType: 'lead_submitted',
          path: `/r/${recipientToken}`,
          createdAt: new Date().toISOString(),
        });
      return NextResponse.json({ ok: true });
    }

    await db.insert(feedback).values({
      formType,
      campaignId: clean(input.campaignId, 80) || null,
      recipientToken: recipientToken || null,
      name,
      email,
      llcBand: clean(input.llcBand, 20) || null,
      currentTools: clean(input.currentTools, 200) || null,
      message: clean(input.message, 2000) || null,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Unable to save feedback' }, { status: 500 });
  }
}
*/
