# BooksRez personalized postcard integration

## What the integration does

One website template serves every postcard recipient. Each printed QR code contains a unique URL such as `https://booksrez.com/r/<random-token>`. The token resolves to a privacy-minimized campaign snapshot and selects the page message from:

- exact LLC and property counts;
- portfolio-size band;
- market (New York or Chicago); and
- holdings geography (New York borough, Chicago city/suburbs, or a mixed/distributed market).

The public website never receives mailing addresses, addressee names, LLC names, property addresses, or parcel IDs.

## Data flow

1. Finish service-provider screening, CASS/DPV validation, suppression, and print approval in the metro data project.
2. Run `campaign:prepare` against the dated, print-approved CSV.
3. Keep the generated campaign directory frozen. Regenerating it changes every QR URL.
4. Upload only the privacy-safe website JSONL to the website database with `campaign:upload`.
5. Send only the vendor CSV to the postcard vendor. The `qr_value` column is the value the vendor encodes as the variable QR code.
6. Test several printed proofs with a real phone before releasing postage.

## Outputs

Every prepared campaign produces four files:

- `<campaign>_vendor.csv`: postal fields, approved personalization, unique URL, and QR value;
- `<campaign>_website.jsonl`: hashed tokens and safe personalization fields only;
- `<campaign>_campaign.json`: campaign-level message defaults;
- `<campaign>_summary.json`: counts by message variant and LLC band.

## New York preparation

```powershell
pnpm campaign:prepare -- --market nyc --input "<print-approved NYC CSV>" --campaign NYC-2026-01 --base-url https://booksrez.com --output "<frozen campaign folder>"
```

Property ZIP evidence determines Manhattan, Brooklyn, Queens, the Bronx, Staten Island, or a distributed New York message.

## Chicago preparation

```powershell
pnpm campaign:prepare -- --market chicago --input "<print-approved Chicago CSV>" --campaign CHI-2026-01 --base-url https://booksrez.com --evidence-dir "<Chicago 03_PROCESSED folder>" --output "<frozen campaign folder>"
```

Parcel evidence distinguishes Chicago-centered, suburban, and mixed portfolios. Cook County alone is not assumed to mean Chicago city.

## Upload to the website

Configure `CAMPAIGN_IMPORT_SECRET` in the hosted site, then set the same secret and the deployed URL in the local environment before upload:

```powershell
$env:BOOKSREZ_SITE_URL="https://booksrez.com"
$env:CAMPAIGN_IMPORT_SECRET="<secret>"
pnpm campaign:upload -- "<frozen campaign folder>" "NYC-2026-01"
```

The upload route accepts at most 250 privacy-safe records per request; the uploader sends batches of 200.

## Release controls

- Preparation stops when postal validation or print approval is missing.
- `--allow-unvalidated` exists only for dry-run testing and should never be used to create a live print file.
- Tokens contain 192 bits of randomness; the database stores only SHA-256 token hashes.
- Personalized routes are marked `noindex` and do not inherit the public social-sharing image.
- A campaign folder is not overwritten unless `--force` is supplied. Do not use `--force` after any postcard has been printed.

## Built-in demonstrations

- `/r/demo-nyc-queens-7`: seven LLCs in Queens;
- `/r/demo-chicago-suburbs-5`: five LLCs in the Chicago suburbs.

These are synthetic demonstration records and are safe to show during review.
