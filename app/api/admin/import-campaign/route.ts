export async function POST() {
  return new Response(null, { status: 404 });
}

/* Legacy D1 implementation retained temporarily during the local migration.
import { env } from 'cloudflare:workers';
import { NextResponse } from 'next/server';
import { ensureDatabase, getDb } from '@/db';
import { campaigns, recipientSnapshots } from '@/db/schema';

type ImportRecord = {
  id?: unknown;
  tokenHash?: unknown;
  campaignId?: unknown;
  marketCode?: unknown;
  llcCount?: unknown;
  propertyCount?: unknown;
  llcCountBand?: unknown;
  geographyKind?: unknown;
  geographyLabel?: unknown;
  geographyDetail?: unknown;
  state?: unknown;
  messageVariant?: unknown;
};

function text(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function count(value: unknown) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : -1;
}

export async function POST(request: Request) {
  const secret = env.CAMPAIGN_IMPORT_SECRET;
  const authorization = request.headers.get('authorization');
  if (!secret) return NextResponse.json({ ok: false, error: 'Campaign importing is not configured.' }, { status: 503 });
  if (authorization !== `Bearer ${secret}`) return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });

  try {
    const input = await request.json() as { campaign?: Record<string, unknown>; recipients?: ImportRecord[] };
    const campaign = input.campaign || {};
    const campaignId = text(campaign.id, 80);
    const marketCode = text(campaign.marketCode, 40);
    const recipients = Array.isArray(input.recipients) ? input.recipients : [];
    if (!campaignId || !marketCode || !recipients.length || recipients.length > 250) {
      return NextResponse.json({ ok: false, error: 'Campaign metadata and 1-250 recipients are required.' }, { status: 400 });
    }

    const rows = recipients.map((record) => {
      const row = {
        id: text(record.id, 100),
        tokenHash: text(record.tokenHash, 64),
        campaignId: text(record.campaignId, 80),
        marketCode: text(record.marketCode, 40),
        llcCount: count(record.llcCount),
        propertyCount: count(record.propertyCount),
        llcCountBand: text(record.llcCountBand, 20),
        geographyKind: text(record.geographyKind, 40),
        geographyLabel: text(record.geographyLabel, 120),
        geographyDetail: text(record.geographyDetail, 160) || null,
        state: text(record.state, 2) || null,
        messageVariant: text(record.messageVariant, 80),
        active: true,
        importedAt: new Date().toISOString(),
      };
      if (!row.id || !/^[a-f0-9]{64}$/.test(row.tokenHash) || row.campaignId !== campaignId || row.marketCode !== marketCode || row.llcCount < 2 || row.propertyCount < 2 || !row.llcCountBand || !row.geographyKind || !row.geographyLabel || !row.messageVariant) {
        throw new Error(`Invalid privacy-safe campaign row: ${row.id || 'missing id'}`);
      }
      return row;
    });

    await ensureDatabase();
    const db = getDb();
    await db.insert(campaigns).values({
      id: campaignId,
      name: text(campaign.name, 160) || campaignId,
      marketCode,
      defaultHeadline: text(campaign.defaultHeadline, 240) || 'Bookkeeping designed for a multi-LLC real-estate portfolio.',
      defaultBody: text(campaign.defaultBody, 1000) || 'Separate books for every entity and a practical view of the portfolio as a whole.',
      ctaLabel: text(campaign.ctaLabel, 120) || 'Request a confidential evaluation',
      active: true,
      createdAt: text(campaign.createdAt, 40) || new Date().toISOString(),
    }).onConflictDoUpdate({
      target: campaigns.id,
      set: { name: text(campaign.name, 160) || campaignId, marketCode, active: true },
    });

    for (const row of rows) {
      await db.insert(recipientSnapshots).values(row).onConflictDoUpdate({
        target: recipientSnapshots.id,
        set: {
          tokenHash: row.tokenHash,
          campaignId: row.campaignId,
          marketCode: row.marketCode,
          llcCount: row.llcCount,
          propertyCount: row.propertyCount,
          llcCountBand: row.llcCountBand,
          geographyKind: row.geographyKind,
          geographyLabel: row.geographyLabel,
          geographyDetail: row.geographyDetail,
          state: row.state,
          messageVariant: row.messageVariant,
          active: true,
          importedAt: row.importedAt,
        },
      });
    }

    return NextResponse.json({ ok: true, imported: rows.length, campaignId });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Import failed.' }, { status: 400 });
  }
}
*/
