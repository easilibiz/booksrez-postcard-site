# BooksRez public/private campaign contract

This contract is additive to the existing BooksRez homepage and personalized routes. It does not change homepage content or design.

## Private to public snapshot

`POST /api/admin/import-campaign` requires `Authorization: Bearer <CAMPAIGN_IMPORT_SECRET>` and accepts only campaign metadata plus 1–250 records containing:

- recipient ID and SHA-256 `tokenHash`;
- market code, LLC/property counts and bands;
- geography kind/label and message variant; and
- approved landing headline/body/CTA.

The route rejects address, addressee, LLC-name, property-address, parcel, street, city, ZIP, email, and raw-token fields. A recipient's existing hash cannot be replaced after import.

## Provider to public relay

`POST /api/relay/provider-events` requires `X-BooksRez-Provider-Signature: <hex HMAC-SHA256(body)>` using `PROVIDER_WEBHOOK_SECRET` and accepts only:

```json
{
  "eventId": "opaque-provider-event-id",
  "mailpieceId": "opaque-mailpiece-id",
  "status": "delivered",
  "timestamp": "2026-11-19T18:00:00.000Z"
}
```

Events are deduplicated by `eventId` in `provider_relay_events`. The public service stores no mailing address and performs no join to private owner records. The private PC pulls this relay and joins opaque mailpiece IDs locally.

## Anonymous engagement

Personalized routes remain `noindex`. The visit tracker records `landing_page_visit_unique` or `landing_page_visit_repeat` with a browser-generated event key; it does not send IP, address, LLC, or parcel data. CTA leads remain in the existing public lead tables and contain only the visitor-supplied contact fields.
