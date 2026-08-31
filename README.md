# BooksRez postcard website

This is the stable Next.js and PostgreSQL application for personalized postcard landing pages.

## Privacy boundary

The website database stores only a frozen campaign snapshot: campaign recipient ID, hashed QR token, LLC and property counts, segment, geography label, and approved landing-page copy. Mailing addresses, addressee names, LLC names, property addresses, and parcel records stay in the campaign data project and postcard-vendor export.

## Local development

1. Install current Node.js 22 LTS and Docker Desktop.
2. Copy `.env.example` to `.env.local` and use the local database password from `compose.yaml`.
3. Start PostgreSQL with `docker compose up -d postgres`.
4. Run `pnpm db:migrate`.
5. Run `pnpm dev`.

Without a local database, the public homepage and two synthetic routes remain available for design review:

- `/r/demo-nyc-queens-7`
- `/r/demo-chicago-suburbs-5`

## Campaign release flow

1. Keep the enriched source CSV unchanged in the metro data project.
2. Run `campaign:prepare` only after postal validation and campaign release approval.
3. Freeze the generated package; never regenerate it after printing.
4. Import its privacy-safe JSONL into PostgreSQL with `campaign:import`.
5. Send only the vendor CSV to the postcard printer.
6. Scan multiple printed proofs with real phones before releasing postage.

## VPS deployment

The production compose file runs the Next.js app, PostgreSQL, and Caddy. PostgreSQL is isolated from the public network; Caddy is the only public service and obtains HTTPS certificates automatically.
