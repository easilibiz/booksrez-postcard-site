import { withTransaction } from '@/db';
import { authorizeRelay, opaqueId, relayResponse } from '@/server/campaign-relay';

type SafeRecipient = Record<string, unknown>;
function text(value: unknown, max: number) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function count(value: unknown) { const parsed = Number(value); return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : -1; }
const campaignFields = new Set(['id', 'name', 'marketCode', 'defaultHeadline', 'defaultBody', 'ctaLabel', 'createdAt']);
const recipientFields = new Set(['id', 'tokenHash', 'campaignId', 'marketCode', 'llcCount', 'propertyCount', 'llcCountBand', 'geographyKind', 'geographyLabel', 'geographyDetail', 'state', 'messageVariant', 'landingHeadline', 'landingBody', 'landingCta']);
function allowedRecord(value: unknown, fields: Set<string>): value is SafeRecipient {
  return !!value && typeof value === 'object' && !Array.isArray(value) && Object.entries(value).every(
    ([key, child]) => fields.has(key) && (child === null || typeof child === 'string' || typeof child === 'number'),
  );
}
class InvalidImport extends Error {}

export async function POST(request: Request) {
  const denied = authorizeRelay(request, process.env.CAMPAIGN_IMPORT_SECRET);
  if (denied) return denied;
  try {
    const input = await request.json() as { campaign?: unknown; recipients?: unknown };
    if (!input || Object.keys(input).some((key) => !['campaign', 'recipients'].includes(key)) || !allowedRecord(input.campaign, campaignFields)) {
      throw new InvalidImport('Expected privacy-safe campaign metadata and recipients.');
    }
    const campaign = input.campaign;
    const campaignId = text(campaign.id, 80);
    const marketCode = text(campaign.marketCode, 40);
    const recipients = Array.isArray(input.recipients) ? input.recipients : [];
    if (!opaqueId.test(campaignId) || campaign.id !== campaignId || !opaqueId.test(marketCode) || !recipients.length || recipients.length > 250) {
      throw new InvalidImport('Campaign ID, market code, and 1-250 recipients are required.');
    }
    const rows = recipients.map((record) => {
      if (!allowedRecord(record, recipientFields)) throw new InvalidImport('Recipient contains an unsupported field.');
      const row = { id: text(record.id, 100), tokenHash: text(record.tokenHash, 64), campaignId: text(record.campaignId, 80), marketCode: text(record.marketCode, 40), llcCount: count(record.llcCount), propertyCount: count(record.propertyCount), llcCountBand: text(record.llcCountBand, 20), geographyKind: text(record.geographyKind, 40), geographyLabel: text(record.geographyLabel, 120), geographyDetail: text(record.geographyDetail, 160) || null, state: text(record.state, 2) || null, messageVariant: text(record.messageVariant, 80), landingHeadline: text(record.landingHeadline, 240) || null, landingBody: text(record.landingBody, 1200) || null, landingCta: text(record.landingCta, 120) || null };
      if (!opaqueId.test(row.id) || record.id !== row.id || record.tokenHash !== row.tokenHash || !/^[a-f0-9]{64}$/.test(row.tokenHash) || record.campaignId !== campaignId || row.marketCode !== marketCode || row.llcCount < 2 || row.llcCount > 2147483647 || row.propertyCount < 1 || row.propertyCount > 2147483647 || !row.llcCountBand || !row.geographyKind || !row.geographyLabel || !row.messageVariant) throw new InvalidImport('Invalid privacy-safe recipient fields.');
      return row;
    });
    if (new Set(rows.map((row) => row.id)).size !== rows.length || new Set(rows.map((row) => row.tokenHash)).size !== rows.length) {
      throw new InvalidImport('Recipient IDs and token hashes must be distinct per batch.');
    }
    if (campaign.createdAt != null && (typeof campaign.createdAt !== 'string' || !Number.isFinite(Date.parse(campaign.createdAt)))) throw new InvalidImport('Invalid campaign timestamp.');
    await withTransaction(async (client) => {
      await client.query(`INSERT INTO campaigns(id,name,market_code,default_headline,default_body,cta_label,active,created_at) VALUES($1,$2,$3,$4,$5,$6,true,COALESCE($7::timestamptz,now())) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,market_code=EXCLUDED.market_code,default_headline=EXCLUDED.default_headline,default_body=EXCLUDED.default_body,cta_label=EXCLUDED.cta_label,active=true`, [campaignId, text(campaign.name, 160) || campaignId, marketCode, text(campaign.defaultHeadline, 240) || 'Bookkeeping designed for a multi-LLC real-estate portfolio.', text(campaign.defaultBody, 1200) || 'Separate books for every entity and a practical view of the portfolio as a whole.', text(campaign.ctaLabel, 120) || 'Request a confidential evaluation', text(campaign.createdAt, 50) || null]);
      for (const row of rows) {
        const result = await client.query(`INSERT INTO recipient_snapshots(id,token_hash,campaign_id,market_code,llc_count,property_count,llc_count_band,geography_kind,geography_label,geography_detail,state,message_variant,landing_headline,landing_body,landing_cta,active)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,true)
          ON CONFLICT(id) DO NOTHING`, [row.id,row.tokenHash,row.campaignId,row.marketCode,row.llcCount,row.propertyCount,row.llcCountBand,row.geographyKind,row.geographyLabel,row.geographyDetail,row.state,row.messageVariant,row.landingHeadline,row.landingBody,row.landingCta]);
        if (!result.rowCount) {
          const existing = await client.query('SELECT 1 FROM recipient_snapshots WHERE id=$1 AND campaign_id=$2 AND token_hash=$3 AND active', [row.id, row.campaignId, row.tokenHash]);
          if (!existing.rowCount) throw new InvalidImport('A frozen recipient cannot change campaigns or tokens.');
        }
      }
    });
    return relayResponse({ ok: true, imported: rows.length, campaignId });
  } catch (error) {
    if (error instanceof InvalidImport || error instanceof SyntaxError) return relayResponse({ ok: false, error: error instanceof InvalidImport ? error.message : 'Invalid JSON.' }, 400);
    if ((error as { code?: string })?.code === '23505') return relayResponse({ ok: false, error: 'QR token is already assigned.' }, 409);
    console.error('Campaign import failed', error instanceof Error ? error.name : 'UnknownError');
    return relayResponse({ ok: false, error: 'Campaign import is temporarily unavailable.' }, 503);
  }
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
