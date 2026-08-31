import { readFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const directory = path.resolve(process.argv[2] || '');
const campaignId = process.argv[3];
if (!directory || !campaignId || !process.env.DATABASE_URL) {
  throw new Error('Usage: DATABASE_URL=postgresql://... node scripts/import-campaign.mjs <campaign-directory> <campaign-id>');
}

const campaign = JSON.parse(readFileSync(path.join(directory, `${campaignId}_campaign.json`), 'utf8'));
const recipients = readFileSync(path.join(directory, `${campaignId}_website.jsonl`), 'utf8')
  .trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));

if (campaign.id !== campaignId || !recipients.length) throw new Error('Campaign package is incomplete.');
for (const row of recipients) {
  if (row.campaignId !== campaignId || !/^[a-f0-9]{64}$/.test(row.tokenHash || '') || !row.id || Number(row.llcCount) < 2 || Number(row.propertyCount) < 1) {
    throw new Error(`Invalid privacy-safe campaign record: ${row.id || 'missing id'}`);
  }
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query(`
    INSERT INTO campaigns (id,name,market_code,default_headline,default_body,cta_label,active,created_at)
    VALUES ($1,$2,$3,$4,$5,$6,true,$7)
    ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,market_code=EXCLUDED.market_code,active=true
  `, [campaign.id, campaign.name, campaign.marketCode, campaign.defaultHeadline, campaign.defaultBody, campaign.ctaLabel, campaign.createdAt]);

  for (const row of recipients) {
    const result = await client.query(`
      INSERT INTO recipient_snapshots (
        id,token_hash,campaign_id,market_code,llc_count,property_count,llc_count_band,
        geography_kind,geography_label,geography_detail,state,message_variant,
        landing_headline,landing_body,landing_cta,active,imported_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,true,now())
      ON CONFLICT (id) DO UPDATE SET
        campaign_id=EXCLUDED.campaign_id,market_code=EXCLUDED.market_code,llc_count=EXCLUDED.llc_count,
        property_count=EXCLUDED.property_count,llc_count_band=EXCLUDED.llc_count_band,
        geography_kind=EXCLUDED.geography_kind,geography_label=EXCLUDED.geography_label,
        geography_detail=EXCLUDED.geography_detail,state=EXCLUDED.state,message_variant=EXCLUDED.message_variant,
        landing_headline=EXCLUDED.landing_headline,landing_body=EXCLUDED.landing_body,
        landing_cta=EXCLUDED.landing_cta,active=true,imported_at=now()
      WHERE recipient_snapshots.token_hash=EXCLUDED.token_hash
    `, [row.id,row.tokenHash,row.campaignId,row.marketCode,row.llcCount,row.propertyCount,row.llcCountBand,row.geographyKind,row.geographyLabel,row.geographyDetail || null,row.state || null,row.messageVariant,row.landingHeadline || null,row.landingBody || null,row.landingCta || null]);
    if (result.rowCount !== 1) throw new Error(`Recipient ${row.id} already exists with a different QR token. Frozen campaign links cannot be replaced.`);
  }
  await client.query('COMMIT');
  console.log(`Imported ${recipients.length} privacy-safe recipients for ${campaignId}.`);
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
