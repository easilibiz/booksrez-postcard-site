import { query } from '@/db';
import { authorizeRelay, opaqueId, relayResponse } from '@/server/campaign-relay';

export async function GET(request: Request) {
  const denied = authorizeRelay(request, process.env.CAMPAIGN_EVENTS_SECRET);
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  const campaignId = params.get('campaignId') || '';
  const after = params.get('after') ?? '0';
  const limit = params.get('limit') ?? '100';
  if (campaignId.length > 80 || !opaqueId.test(campaignId) || !/^\d{1,19}$/.test(after) ||
      BigInt(after) > BigInt('9223372036854775807') || !/^\d{1,3}$/.test(limit) || +limit < 1 || +limit > 250) {
    return relayResponse({ ok: false, error: 'Invalid campaignId, after, or limit.' }, 400);
  }
  try {
    const result = await query<{ eventId: string }>(`
      SELECT e.id::text AS "eventId", e.campaign_id AS "campaignId", e.recipient_id AS "recipientId",
        e.event_type AS "eventType", e.created_at AS "occurredAt",
        CASE WHEN l.id IS NOT NULL THEN json_build_object('leadId', l.id::text, 'name', l.name,
          'email', l.email, 'llcBand', l.llc_band, 'currentTools', l.current_tools, 'message', l.message) END AS lead
      FROM campaign_events e LEFT JOIN leads l ON l.id=e.lead_id
      WHERE e.campaign_id=$1 AND e.id>$2 ORDER BY e.id LIMIT $3
    `, [campaignId, after, +limit + 1]);
    const events = result.rows.slice(0, +limit);
    return relayResponse({ ok: true, events, nextCursor: events.at(-1)?.eventId ?? after, hasMore: result.rows.length > +limit });
  } catch (error) {
    console.error('Campaign event read failed', error instanceof Error ? error.name : 'UnknownError');
    return relayResponse({ ok: false, error: 'Campaign events are temporarily unavailable.' }, 503);
  }
}
