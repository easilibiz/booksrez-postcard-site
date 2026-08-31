import { readFileSync } from 'node:fs';
import path from 'node:path';

const directory = path.resolve(process.argv[2] || '');
const campaignId = process.argv[3];
const siteUrl = (process.env.BOOKSREZ_SITE_URL || '').replace(/\/$/, '');
const secret = process.env.CAMPAIGN_IMPORT_SECRET;
if (!directory || !campaignId || !siteUrl || !secret) throw new Error('Usage: BOOKSREZ_SITE_URL=https://... CAMPAIGN_IMPORT_SECRET=... node scripts/upload-campaign.mjs <directory> <campaign-id>');

const campaign = JSON.parse(readFileSync(path.join(directory, `${campaignId}_campaign.json`), 'utf8'));
const recipients = readFileSync(path.join(directory, `${campaignId}_website.jsonl`), 'utf8').trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
for (let index = 0; index < recipients.length; index += 200) {
  const batch = recipients.slice(index, index + 200);
  const response = await fetch(`${siteUrl}/api/admin/import-campaign`, {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
    body: JSON.stringify({ campaign, recipients: batch }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(`Import failed at row ${index + 1}: ${result.error || response.statusText}`);
  console.log(`Imported ${Math.min(index + batch.length, recipients.length)} of ${recipients.length}`);
}
