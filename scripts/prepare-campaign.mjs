import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (!key.startsWith('--')) continue;
    const name = key.slice(2);
    if (['allow-unvalidated', 'dry-run', 'force'].includes(name)) args[name] = true;
    else args[name] = argv[++index];
  }
  return args;
}

function parseCsv(input) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') { field += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += char;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  const headers = (rows.shift() || []).map((header, index) => index === 0 ? header.replace(/^\uFEFF/, '') : header);
  return rows.filter((values) => values.some(Boolean)).map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] || ''])));
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  return `${headers.map(csvCell).join(',')}\n${rows.map((row) => headers.map((header) => csvCell(row[header])).join(',')).join('\n')}\n`;
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function band(count) {
  if (count <= 3) return '2-3';
  if (count <= 6) return '4-6';
  if (count <= 10) return '7-10';
  return '11+';
}

function boroughForZip(zip) {
  const number = Number(zip);
  if (number >= 10001 && number <= 10292) return 'Manhattan';
  if (number >= 10301 && number <= 10314) return 'Staten Island';
  if (number >= 10451 && number <= 10475) return 'the Bronx';
  if (number >= 11201 && number <= 11256) return 'Brooklyn';
  if ([11004, 11005].includes(number) || (number >= 11101 && number <= 11109) || (number >= 11351 && number <= 11697)) return 'Queens';
  return null;
}

function deriveNycGeography(row) {
  const counts = new Map();
  for (const match of row.property_addresses.matchAll(/\b(?:NY\s+)?((?:10|11)\d{3})\b/g)) {
    const borough = boroughForZip(match[1]);
    if (borough) counts.set(borough, (counts.get(borough) || 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const total = ranked.reduce((sum, [, count]) => sum + count, 0);
  if (ranked[0] && ranked[0][1] / total >= 0.6) {
    return { kind: 'borough', label: ranked[0][0], detail: `${ranked[0][0]} holdings`, variant: 'nyc-borough' };
  }
  return { kind: 'metro', label: 'the New York metro area', detail: 'Holdings across multiple New York areas', variant: 'nyc-distributed' };
}

function loadChicagoEvidence(directory) {
  const evidence = new Map();
  const files = ['cook_2026_llc_parcels.csv', 'kendall_20260828_llc_parcels.csv'];
  for (const file of files) {
    const fullPath = path.join(directory, file);
    if (!existsSync(fullPath)) continue;
    for (const row of parseCsv(readFileSync(fullPath, 'utf8'))) {
      const county = row.county;
      const key = `IL:${county}:${row.parcel_id}`;
      let city = row.property_city;
      if (!city && row.property_city_state_zip) city = row.property_city_state_zip.match(/^(.*?)\s+[A-Z]{2}(?:\s+\d{5})?$/)?.[1];
      if (city) evidence.set(key, city.trim().toUpperCase());
    }
  }
  return evidence;
}

function deriveChicagoGeography(row, evidence) {
  const parcelKeys = row.parcel_keys.split('|').map((value) => value.trim()).filter(Boolean);
  const cities = parcelKeys.map((key) => evidence.get(key)).filter(Boolean);
  if (cities.length) {
    const chicago = cities.filter((city) => city === 'CHICAGO').length;
    const share = chicago / cities.length;
    if (share >= 0.7) return { kind: 'submarket', label: 'Chicago', detail: 'Chicago-centered holdings', variant: 'chicago-city' };
    if (share <= 0.3) return { kind: 'submarket', label: 'the Chicago suburbs', detail: 'Suburban Chicago holdings', variant: 'chicago-suburbs' };
    return { kind: 'metro', label: 'the Chicago metro area', detail: 'City and suburban holdings', variant: 'chicago-mixed' };
  }
  const counties = row.counties || '';
  if (/Kendall/i.test(counties) && !/Cook/i.test(counties)) return { kind: 'county', label: 'the Chicago suburbs', detail: 'Kendall County holdings', variant: 'chicago-suburbs' };
  if (/Cook/i.test(counties) && !/Kendall/i.test(counties)) return { kind: 'county', label: 'Cook County', detail: 'Cook County holdings', variant: 'chicago-cook' };
  return { kind: 'metro', label: 'the Chicago metro area', detail: 'Holdings across multiple counties', variant: 'chicago-mixed' };
}

function postalApproved(market, row) {
  const releaseStatus = row.campaign_release_status || '';
  if (releaseStatus && !/PRINT[_ -]?APPROVED|READY[_ -]?TO[_ -]?MAIL|RELEASED/i.test(releaseStatus)) return false;
  if (market === 'nyc') return !/^NOT_/i.test(row.postal_validation_status || '') && /VALID|CASS|DPV/i.test(row.postal_validation_status || '');
  return !/^NOT_/i.test(row.usps_cass_dpv_status || '') && !/^NOT_/i.test(row.mailing_status || '') && /MAIL_READY|PRINT_APPROVED/i.test(row.mailing_status || '');
}

function prepareNyc(row, campaignId, baseUrl) {
  const llcCount = Number(row.distinct_llcs);
  const propertyCount = Number(row.distinct_properties);
  const derivedGeo = deriveNycGeography(row);
  const geo = row.holdings_geography_label ? {
    kind: row.holdings_geography_scope || derivedGeo.kind,
    label: row.holdings_geography_label,
    detail: row.dominant_holdings_borough ? `${row.dominant_holdings_borough}-centered holdings` : derivedGeo.detail,
    variant: row.personalization_segment || derivedGeo.variant,
  } : derivedGeo;
  const token = randomBytes(24).toString('base64url');
  const recipientId = row.mailing_id || `NYC-${sha256(row.mailing_address_full).slice(0, 18)}`;
  const personalizedUrl = `${baseUrl}/r/${token}`;
  return {
    website: {
      id: recipientId, tokenHash: sha256(token), campaignId, marketCode: 'nyc', llcCount, propertyCount,
      llcCountBand: row.llc_count_band || band(llcCount), geographyKind: geo.kind, geographyLabel: geo.label,
      geographyDetail: geo.detail, state: 'NY', messageVariant: row.personalization_segment || geo.variant,
      landingHeadline: row.landing_page_headline || null, landingBody: row.landing_page_body || null,
      landingCta: row.landing_page_cta || null,
    },
    vendor: {
      campaign_id: campaignId, mail_piece_id: recipientId, addressee: row.addressee || 'PROPERTY OWNER',
      street_and_unit: row.street_and_unit, city: row.city, state: row.state, zip_code: row.zip_code,
      mailing_address_full: row.mailing_address_full, llc_count: llcCount, property_count: propertyCount,
      holdings_area: geo.label, message_variant: row.personalization_segment || geo.variant,
      postcard_personalized_line: row.postcard_personalized_line || '', personalized_url: personalizedUrl, qr_value: personalizedUrl,
    },
  };
}

function prepareChicago(row, campaignId, baseUrl, evidence) {
  const llcCount = Number(row.distinct_llc_count);
  const propertyCount = Number(row.property_count);
  const geo = deriveChicagoGeography(row, evidence);
  const token = randomBytes(24).toString('base64url');
  const recipientId = `CHI-${sha256(row.screening_address_key_v2).slice(0, 18)}`;
  const personalizedUrl = `${baseUrl}/r/${token}`;
  return {
    website: { id: recipientId, tokenHash: sha256(token), campaignId, marketCode: 'chicago', llcCount, propertyCount, llcCountBand: band(llcCount), geographyKind: geo.kind, geographyLabel: geo.label, geographyDetail: geo.detail, state: 'IL', messageVariant: geo.variant },
    vendor: { campaign_id: campaignId, mail_piece_id: recipientId, addressee: 'PROPERTY OWNER', street_and_unit: row.mail_address, city: row.mail_city, state: row.mail_state, zip_code: row.mail_zip, mailing_address_full: [row.mail_address, row.mail_city, row.mail_state, row.mail_zip].filter(Boolean).join(', '), llc_count: llcCount, property_count: propertyCount, holdings_area: geo.label, message_variant: geo.variant, personalized_url: personalizedUrl, qr_value: personalizedUrl },
  };
}

const args = parseArgs(process.argv.slice(2));
const market = args.market;
const inputPath = args.input && path.resolve(args.input);
const campaignId = args.campaign;
const baseUrl = (args['base-url'] || '').replace(/\/$/, '');
if (!['nyc', 'chicago'].includes(market) || !inputPath || !campaignId || !/^https:\/\//.test(baseUrl)) {
  throw new Error('Required: --market nyc|chicago --input file.csv --campaign ID --base-url https://example.com');
}

const sourceRows = parseCsv(readFileSync(inputPath, 'utf8'));
const limit = args.limit ? Number(args.limit) : sourceRows.length;
const rows = sourceRows.slice(0, limit);
const blocked = rows.filter((row) => !postalApproved(market, row));
if (blocked.length && !args['allow-unvalidated']) {
  throw new Error(`${blocked.length} selected rows are not postal/print approved. Complete CASS/DPV and campaign suppressions first. Use --allow-unvalidated only for a test dry run.`);
}
if (blocked.length && args['allow-unvalidated'] && !args['dry-run']) {
  throw new Error('--allow-unvalidated is restricted to --dry-run. It cannot create vendor or website campaign files.');
}

const evidenceDir = args['evidence-dir'] ? path.resolve(args['evidence-dir']) : path.resolve(path.dirname(inputPath), '..', '03_PROCESSED');
const evidence = market === 'chicago' ? loadChicagoEvidence(evidenceDir) : new Map();
const prepared = rows.map((row) => market === 'nyc' ? prepareNyc(row, campaignId, baseUrl) : prepareChicago(row, campaignId, baseUrl, evidence));
const summary = {
  campaignId,
  market,
  selectedRows: prepared.length,
  releaseGateOverrides: blocked.length,
  variants: Object.fromEntries([...new Set(prepared.map(({ website }) => website.messageVariant))].map((variant) => [variant, prepared.filter(({ website }) => website.messageVariant === variant).length])),
  llcBands: Object.fromEntries([...new Set(prepared.map(({ website }) => website.llcCountBand))].map((value) => [value, prepared.filter(({ website }) => website.llcCountBand === value).length])),
};
console.log(JSON.stringify(summary, null, 2));
if (args['dry-run']) process.exit(0);

const outputDir = path.resolve(args.output || path.join('campaign-exports', campaignId));
if (existsSync(outputDir) && !args.force) throw new Error(`Output already exists: ${outputDir}. A frozen campaign must not be regenerated after printing.`);
mkdirSync(outputDir, { recursive: true });
const campaign = { id: campaignId, name: args.name || `${market.toUpperCase()} postcard campaign`, marketCode: market, defaultHeadline: 'Bookkeeping designed for a multi-LLC real-estate portfolio.', defaultBody: 'Separate books for every entity and a practical view of the portfolio as a whole.', ctaLabel: 'Request a confidential evaluation', createdAt: new Date().toISOString() };
writeFileSync(path.join(outputDir, `${campaignId}_vendor.csv`), toCsv(prepared.map(({ vendor }) => vendor)), 'utf8');
writeFileSync(path.join(outputDir, `${campaignId}_website.jsonl`), `${prepared.map(({ website }) => JSON.stringify(website)).join('\n')}\n`, 'utf8');
writeFileSync(path.join(outputDir, `${campaignId}_campaign.json`), `${JSON.stringify(campaign, null, 2)}\n`, 'utf8');
writeFileSync(path.join(outputDir, `${campaignId}_summary.json`), `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
console.log(`Created frozen campaign package: ${outputDir}`);
