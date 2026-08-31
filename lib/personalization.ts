export * from './personalization-postgres';

/* Legacy D1 implementation retained temporarily during the local migration.
import { and, eq } from 'drizzle-orm';
import { ensureDatabase, getDb, hashPublicToken } from '@/db';
import { campaignEvents, campaigns, recipientSnapshots } from '@/db/schema';

export type PersonalizedMessage = {
  token: string;
  campaignId: string;
  recipientId: string;
  marketCode: string;
  llcCount: number;
  propertyCount: number;
  llcCountBand: string;
  geographyKind: string;
  geographyLabel: string;
  geographyDetail: string | null;
  state: string | null;
  headline: string;
  body: string[];
  ctaLabel: string;
};

function buildHeadline(llcCount: number, geographyLabel: string) {
  if (llcCount <= 3) return `${llcCount} LLCs in ${geographyLabel}. A clean foundation for what comes next.`;
  if (llcCount <= 10) return `${llcCount} LLCs in ${geographyLabel}. One clear financial picture.`;
  return `A ${llcCount}-LLC portfolio in ${geographyLabel} needs a system built for complexity.`;
}

function buildBody(message: Pick<PersonalizedMessage, 'llcCount' | 'propertyCount' | 'geographyLabel' | 'marketCode'>) {
  const entityWord = message.llcCount === 1 ? 'entity' : 'entities';
  const propertyWord = message.propertyCount === 1 ? 'property' : 'properties';
  const marketSentence = message.marketCode === 'chicago'
    ? 'Whether those holdings sit in the city, the suburbs, or both, the books should stay consistent from one entity to the next.'
    : 'Across New York, shared cards and accounts do not have to create tangled books.';

  return [
    `Public records suggest a portfolio pattern of ${message.llcCount} ${entityWord} connected with ${message.propertyCount} ${propertyWord} around ${message.geographyLabel}. BooksRez turns that complexity into complete books for each LLC and a practical view of the portfolio as a whole.`,
    marketSentence,
  ];
}

export async function findRecipientByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{12,160}$/.test(token)) return null;
  await ensureDatabase();
  const db = getDb();
  const tokenHash = await hashPublicToken(token);
  const rows = await db
    .select({ recipient: recipientSnapshots, campaign: campaigns })
    .from(recipientSnapshots)
    .innerJoin(campaigns, eq(recipientSnapshots.campaignId, campaigns.id))
    .where(and(
      eq(recipientSnapshots.tokenHash, tokenHash),
      eq(recipientSnapshots.active, true),
      eq(campaigns.active, true),
    ))
    .limit(1);
  return rows[0] || null;
}

export async function getPersonalizedMessage(token: string): Promise<PersonalizedMessage | null> {
  const found = await findRecipientByToken(token);
  if (!found) return null;
  const { recipient, campaign } = found;
  const db = getDb();

  await db.insert(campaignEvents).values({
    campaignId: campaign.id,
    recipientId: recipient.id,
    eventType: 'landing_page_visit',
    path: `/r/${token}`,
    createdAt: new Date().toISOString(),
  });

  const base = {
    llcCount: recipient.llcCount,
    propertyCount: recipient.propertyCount,
    geographyLabel: recipient.geographyLabel,
    marketCode: recipient.marketCode,
  };

  return {
    token,
    campaignId: campaign.id,
    recipientId: recipient.id,
    marketCode: recipient.marketCode,
    llcCount: recipient.llcCount,
    propertyCount: recipient.propertyCount,
    llcCountBand: recipient.llcCountBand,
    geographyKind: recipient.geographyKind,
    geographyLabel: recipient.geographyLabel,
    geographyDetail: recipient.geographyDetail,
    state: recipient.state,
    headline: buildHeadline(recipient.llcCount, recipient.geographyLabel),
    body: buildBody(base),
    ctaLabel: campaign.ctaLabel,
  };
}
*/
