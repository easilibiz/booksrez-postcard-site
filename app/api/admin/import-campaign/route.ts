import { NextResponse } from 'next/server';
import { databaseIsConfigured, withTransaction } from '@/db';

type SafeRecipient = Record<string, unknown>;
function text(value: unknown, max: number) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function count(value: unknown) { const parsed = Number(value); return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : -1; }
const prohibited = /address|parcel|llc.?name|property.?address|street|city|zip|addressee|token(?!Hash)|raw.?token/i;
function containsPrivateField(value: unknown): boolean { if (!value || typeof value !== 'object') return false; return Object.entries(value as Record<string, unknown>).some(([key, child]) => prohibited.test(key) || (typeof child === 'object' && containsPrivateField(child))); }

export async function POST(request: Request) {
  if (!databaseIsConfigured()) return NextResponse.json({ ok: false, error: 'Campaign importing is not configured.' }, { status: 503 });
  const secret = process.env.CAMPAIGN_IMPORT_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  try {
    const input = await request.json() as { campaign?: Record<string, unknown>; recipients?: SafeRecipient[] };
    const campaign = input.campaign || {};
    const campaignId = text(campaign.id, 80);
    const marketCode = text(campaign.marketCode, 40);
    const recipients = Array.isArray(input.recipients) ? input.recipients : [];
    if (!campaignId || !marketCode || !recipients.length || recipients.length > 250 || containsPrivateField(input)) return NextResponse.json({ ok: false, error: 'Privacy-safe campaign metadata and 1-250 recipients are required.' }, { status: 400 });
    const rows = recipients.map((record) => {
      const row = { id: text(record.id, 100), tokenHash: text(record.tokenHash, 64), campaignId: text(record.campaignId, 80), marketCode: text(record.marketCode, 40), llcCount: count(record.llcCount), propertyCount: count(record.propertyCount), llcCountBand: text(record.llcCountBand, 20), geographyKind: text(record.geographyKind, 40), geographyLabel: text(record.geographyLabel, 120), geographyDetail: text(record.geographyDetail, 160) || null, state: text(record.state, 2) || null, messageVariant: text(record.messageVariant, 80), landingHeadline: text(record.landingHeadline, 240) || null, landingBody: text(record.landingBody, 1200) || null, landingCta: text(record.landingCta, 120) || null };
      if (!row.id || !/^[a-f0-9]{64}$/.test(row.tokenHash) || row.campaignId !== campaignId || row.marketCode !== marketCode || row.llcCount < 2 || row.propertyCount < 1 || !row.llcCountBand || !row.geographyKind || !row.geographyLabel || !row.messageVariant) throw new Error(`Invalid privacy-safe campaign row: ${row.id || 'missing id'}`);
      return row;
    });
    await withTransaction(async (client) => {
      await client.query(`INSERT INTO campaigns(id,name,market_code,default_headline,default_body,cta_label,active,created_at) VALUES($1,$2,$3,$4,$5,$6,true,COALESCE($7::timestamptz,now())) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,market_code=EXCLUDED.market_code,default_headline=EXCLUDED.default_headline,default_body=EXCLUDED.default_body,cta_label=EXCLUDED.cta_label,active=true`, [campaignId, text(campaign.name, 160) || campaignId, marketCode, text(campaign.defaultHeadline, 240) || 'Bookkeeping designed for a multi-LLC real-estate portfolio.', text(campaign.defaultBody, 1200) || 'Separate books for every entity and a practical view of the portfolio as a whole.', text(campaign.ctaLabel, 120) || 'Request a confidential evaluation', text(campaign.createdAt, 50) || null]);
      for (const row of rows) {
        const existing = await client.query<{ token_hash: string }>('SELECT token_hash FROM recipient_snapshots WHERE id=$1', [row.id]);
        if (existing.rowCount && existing.rows[0].token_hash !== row.tokenHash) throw new Error(`Frozen recipient ${row.id} cannot change its QR token.`);
        await client.query(`INSERT INTO recipient_snapshots(id,token_hash,campaign_id,market_code,llc_count,property_count,llc_count_band,geography_kind,geography_label,geography_detail,state,message_variant,landing_headline,landing_body,landing_cta,active)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,true)
          ON CONFLICT(id) DO UPDATE SET campaign_id=EXCLUDED.campaign_id,market_code=EXCLUDED.market_code,llc_count=EXCLUDED.llc_count,property_count=EXCLUDED.property_count,llc_count_band=EXCLUDED.llc_count_band,geography_kind=EXCLUDED.geography_kind,geography_label=EXCLUDED.geography_label,geography_detail=EXCLUDED.geography_detail,state=EXCLUDED.state,message_variant=EXCLUDED.message_variant,landing_headline=EXCLUDED.landing_headline,landing_body=EXCLUDED.landing_body,landing_cta=EXCLUDED.landing_cta,active=true`, [row.id,row.tokenHash,row.campaignId,row.marketCode,row.llcCount,row.propertyCount,row.llcCountBand,row.geographyKind,row.geographyLabel,row.geographyDetail,row.state,row.messageVariant,row.landingHeadline,row.landingBody,row.landingCta]);
      }
    });
    return NextResponse.json({ ok: true, imported: rows.length, campaignId });
  } catch (error) { return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : 'Import failed.' }, { status: 400 }); }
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
