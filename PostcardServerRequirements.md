# BooksRez Postcard Server Requirements

Protocol version 1. The production origin is `https://go.booksrez.com`. “Go” below means the public BooksRez website on Ubuntu. The Postcard server runs on the Windows PC at `http://127.0.0.1:4321` and initiates all communication with Go.

## Ownership and data flow

1. The Postcard server owns campaigns, the approved creative and proof, contacts, addresses, recipient assignments and vendor orders. It generates one frozen QR URL per mailpiece and keeps the private mapping from campaign ID and public recipient ID to the contact and vendor mailpiece.
2. Before releasing the order, the Postcard server sends Go a privacy-minimized snapshot containing the token **hash**, the campaign and public recipient IDs, and approved landing-page text. It verifies the acknowledgment and tests a proof from a phone before releasing anything to the vendor.
3. The vendor gets the approved artwork, postal information, and each mailpiece's raw QR URL or rendered QR. It encodes the complete URL in the QR. Go receives no vendor CSV.
4. Go resolves the raw token when a browser opens the URL and uses PostgreSQL to record engagement. The Postcard server polls Go, joins results to its local mailpieces, and displays the status and lead information locally.

A scan identifies the postcard link. A link can be forwarded or opened by someone else. Names and email addresses in the results come from a voluntary evaluation form.

## Connection and credentials

Use HTTPS with normal TLS certificate validation. Disable following redirects for authenticated requests. Keep the PC listener on loopback. Neither the PC nor Go's PostgreSQL needs an Internet-facing database or callback port.

Store the two independent server-side bearer secrets, `CAMPAIGN_IMPORT_SECRET` and `CAMPAIGN_EVENTS_SECRET`, in `%LOCALAPPDATA%\BooksRez\go-relay.env` on Windows. Use `KEY=value` lines and the same respective values as on Go. `PUBLIC_SITE_URL=https://go.booksrez.com` is the default. Go loads its values from `/etc/booksrez-go/production.env` and keeps its `DATABASE_URL` exclusively on Ubuntu. Keep secrets, bearer headers, raw URLs, and returned personal data out of application logs, browser code, GitHub, and support messages. Restart the local app after changing secrets. Rotate each secret on both ends together.

## Generate and freeze the QR URL

- Generate 24 cryptographic random bytes, base64url-encode without padding, and form `https://go.booksrez.com/r/<token>`. The resulting token is 32 case-sensitive characters. The token is separate from the public recipient ID.
- Hash the exact token string as UTF-8 with SHA-256 and encode the 32-byte result as 64 lowercase hexadecimal characters. Store the raw URL and hash privately and keep them stable across retries and reprints. Use a new opaque recipient ID for a separate mailpiece in a different campaign.
- Give the raw URL to the vendor only in the private order. Use the same URL on the scanned proof. Go keeps the hash for lookup and records visits using the public recipient ID. Links frozen with another hostname require an explicit review before printing.

## Postcard → Go: publish the snapshot

`POST /api/admin/import-campaign` with `Authorization: Bearer <CAMPAIGN_IMPORT_SECRET>` and `Content-Type: application/json`.

```json
{
  "campaign": {
    "id": "camp_test_001",
    "name": "Synthetic New York proof",
    "marketCode": "nyc",
    "defaultHeadline": "Bookkeeping for real estate owners with multiple LLCs.",
    "defaultBody": "One portfolio. Clean books for each LLC.",
    "ctaLabel": "Request a free evaluation",
    "createdAt": "2026-12-07T18:00:00.000Z"
  },
  "recipients": [{
    "id": "public_test_001",
    "campaignId": "camp_test_001",
    "tokenHash": "0000000000000000000000000000000000000000000000000000000000000000",
    "marketCode": "nyc",
    "llcCount": 3,
    "propertyCount": 4,
    "llcCountBand": "2-4",
    "geographyKind": "metro",
    "geographyLabel": "New York",
    "messageVariant": "proof"
  }]
}
```

Replace the example hash with the hash of the generated token. The top-level object allows `campaign` and `recipients` only. Each request contains 1–250 distinct records from one campaign. The campaign ID and market code allow letters, digits, `_`, and `-`, with maximum lengths of 80 and 40 respectively. Each public recipient `id` follows the same character policy with a maximum of 100 and is globally unique. Each row repeats the exact `campaignId` and the campaign's `marketCode` and requires `tokenHash`, `llcCount` (integer at least 2), `propertyCount` (integer at least 1), `llcCountBand` (20 characters), `geographyKind` (40), `geographyLabel` (120), and `messageVariant` (80). Optional `geographyDetail` (160), `state` (two letters), `landingHeadline` (240), `landingBody` (1200), and `landingCta` (120) customize the landing page. The campaign name (160), default headline (240), default body (1200), CTA (120), and ISO 8601 timestamp are optional. Omit optional fields when unused.

Only send broad, approved geography and copy. Keep mailing or property addresses, addressees, contact emails, LLC names, parcel IDs, proofs, HTML, provider identifiers, QR URLs and raw tokens on the private side. The API checks field names. The Postcard server must also check that free-text values contain no private details.

Success returns `200 {"ok":true,"imported":1,"campaignId":"camp_test_001"}`. The count includes already-registered rows with the same IDs and tokens. The batch commits together. Verify both the campaign ID and count before marking its links published. Retry a timeout, network failure, or HTTP 5xx with the same frozen payload and exponential backoff. Correct a `400` payload or frozen-recipient conflict, a `401` credential error, or a `409` duplicate token assignment before retrying. Existing public recipient records keep their original token, campaign assignment, and recipient-specific content on replay.

## Go → Postcard: poll scans and leads

`GET /api/admin/campaign-events?campaignId=camp_test_001&after=0&limit=100` with `Authorization: Bearer <CAMPAIGN_EVENTS_SECRET>`.

```json
{
  "ok": true,
  "events": [{
    "eventId": "42",
    "campaignId": "camp_test_001",
    "recipientId": "public_test_001",
    "eventType": "landing_page_visit_unique",
    "occurredAt": "2026-12-07T19:05:00.000Z",
    "lead": null
  }],
  "nextCursor": "42",
  "hasMore": false
}
```

`after` is the exclusive cursor, initially `0`. `limit` defaults to 100 and supports 1–250. Store event IDs and cursors as decimal strings. Consume in event ID order, deduplicate by event ID, and apply each page together with its returned cursor in one local transaction. When `hasMore` is true, fetch the next page with `nextCursor`. An empty page preserves the cursor. Treat unknown recipient IDs as a reconciliation error and retain the previous cursor.

Event types are `landing_page_visit_unique` (first observed by that browser's local storage), `landing_page_visit_repeat`, and `lead_submitted`. A browser with blocked storage may report additional first visits. These are visit indicators, not counts of distinct people. A `lead_submitted` event includes `lead` with `leadId`, `name`, `email`, and nullable `llcBand`, `currentTools`, and `message`. Keep those fields restricted to authorized operators. The poll response omits raw tokens, URLs, IP addresses and mailing data. Use timestamps for display and the cursor for synchronization. Outages on the PC don't prevent Go from continuing to record engagement.

## Operator workflow and release test

1. Restart the local Postcard app. Create a fresh synthetic sandbox campaign, approve the creative, and prepare the mock order. Existing sandbox campaign links are not regenerated.
2. Open the campaign's **Public QR tracking** panel and click **Publish QR links to Go**. Open a published link, or scan the matching QR on a proof using a regular phone browser with JavaScript enabled.
3. Refresh the same landing page to exercise a repeat visit. Submit the evaluation form with invented test details if testing leads.
4. In the local campaign click **Sync scans and leads**. Confirm the events affect the intended recipient and a submitted evaluation appears as a lead. Sync a second time to verify there are no duplicates. Use a different QR for a second test recipient to verify attribution.
5. For real orders, require explicit approval, acknowledged publication, and a proof that scans correctly before submitting to the vendor. The local app currently uses the mock provider. A real PostGrid submission and delivery-status polling are separate from this engagement protocol.

Go's public health endpoint is `GET /api/health`. It should return `200 {"ok":true,"database":"ready"}`. The four prior sample links remain available for legacy proofs and do not enter the PostgreSQL event feed.
