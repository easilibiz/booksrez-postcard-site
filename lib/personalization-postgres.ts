import 'server-only';
import { databaseIsConfigured, hashPublicToken, query } from '@/db';

export type PersonalizedMessage = {
  token: string; campaignId: string; recipientId: string; marketCode: string;
  llcCount: number; propertyCount: number; llcCountBand: string; geographyKind: string;
  geographyLabel: string; geographyDetail: string | null; state: string | null;
  headline: string; body: string[]; ctaLabel: string;
};

type RecipientRow = {
  recipientId: string; campaignId: string; marketCode: string; llcCount: number; propertyCount: number;
  llcCountBand: string; geographyKind: string; geographyLabel: string; geographyDetail: string | null;
  state: string | null; messageVariant: string; landingHeadline: string | null; landingBody: string | null;
  landingCta: string | null; defaultHeadline: string; defaultBody: string; ctaLabel: string;
};

const developmentMessages: Record<string, Omit<PersonalizedMessage, 'token'>> = {
  'demo-nyc-queens-7': {
    campaignId: 'NYC-POSTCARD-2026-01', recipientId: 'DEMO-NYC-QUEENS', marketCode: 'nyc', llcCount: 7,
    propertyCount: 11, llcCountBand: '7-10 LLCs', geographyKind: 'BOROUGH_CONCENTRATED', geographyLabel: 'Queens',
    geographyDetail: 'Queens-centered holdings', state: 'NY',
    headline: 'Seven LLCs in Queens. One clear financial picture.',
    body: ['A portfolio at this scale needs a repeatable way to keep each entity complete while shared cards, accounts, and expenses stay practical.'],
    ctaLabel: 'Request a confidential evaluation',
  },
  'demo-chicago-suburbs-5': {
    campaignId: 'CHI-POSTCARD-2026-01', recipientId: 'DEMO-CHI-SUBURBS', marketCode: 'chicago', llcCount: 5,
    propertyCount: 9, llcCountBand: '4-6 LLCs', geographyKind: 'SUBMARKET', geographyLabel: 'the Chicago suburbs',
    geographyDetail: 'Suburban Chicago holdings', state: 'IL',
    headline: 'Five LLCs in the Chicago suburbs. Clean books for every entity.',
    body: ['BooksRez keeps each LLC complete on its own while giving you a practical view of the portfolio as a whole.'],
    ctaLabel: 'Request a confidential evaluation',
  },
};

function fallbackHeadline(row: RecipientRow) {
  if (row.llcCount <= 3) return `${row.llcCount} LLCs in ${row.geographyLabel}. A clean foundation for what comes next.`;
  if (row.llcCount <= 10) return `${row.llcCount} LLCs in ${row.geographyLabel}. One clear financial picture.`;
  return `A ${row.llcCount}-LLC portfolio in ${row.geographyLabel} needs a system built for complexity.`;
}

function fallbackBody(row: RecipientRow) {
  const entityWord = row.llcCount === 1 ? 'entity' : 'entities';
  const propertyWord = row.propertyCount === 1 ? 'property' : 'properties';
  return `Public records suggest a portfolio pattern of ${row.llcCount} ${entityWord} connected with ${row.propertyCount} ${propertyWord} around ${row.geographyLabel}. BooksRez turns that complexity into complete books for each LLC and a practical view of the portfolio as a whole.`;
}

export async function findRecipientByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{12,160}$/.test(token) || !databaseIsConfigured()) return null;
  const result = await query<RecipientRow>(`
    SELECT r.id AS "recipientId", r.campaign_id AS "campaignId", r.market_code AS "marketCode",
      r.llc_count AS "llcCount", r.property_count AS "propertyCount", r.llc_count_band AS "llcCountBand",
      r.geography_kind AS "geographyKind", r.geography_label AS "geographyLabel",
      r.geography_detail AS "geographyDetail", r.state, r.message_variant AS "messageVariant",
      r.landing_headline AS "landingHeadline", r.landing_body AS "landingBody", r.landing_cta AS "landingCta",
      c.default_headline AS "defaultHeadline", c.default_body AS "defaultBody", c.cta_label AS "ctaLabel"
    FROM recipient_snapshots r JOIN campaigns c ON c.id = r.campaign_id
    WHERE r.token_hash = $1 AND r.active = true AND c.active = true LIMIT 1
  `, [hashPublicToken(token)]);
  return result.rows[0] || null;
}

export async function getPersonalizedMessage(token: string): Promise<PersonalizedMessage | null> {
  if (!databaseIsConfigured() && process.env.NODE_ENV !== 'production') {
    const demo = developmentMessages[token];
    return demo ? { token, ...demo } : null;
  }
  const recipient = await findRecipientByToken(token);
  if (!recipient) return null;
  return {
    token, campaignId: recipient.campaignId, recipientId: recipient.recipientId, marketCode: recipient.marketCode,
    llcCount: recipient.llcCount, propertyCount: recipient.propertyCount, llcCountBand: recipient.llcCountBand,
    geographyKind: recipient.geographyKind, geographyLabel: recipient.geographyLabel,
    geographyDetail: recipient.geographyDetail, state: recipient.state,
    headline: recipient.landingHeadline || fallbackHeadline(recipient) || recipient.defaultHeadline,
    body: [recipient.landingBody || fallbackBody(recipient) || recipient.defaultBody],
    ctaLabel: recipient.landingCta || recipient.ctaLabel,
  };
}
