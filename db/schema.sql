CREATE TABLE IF NOT EXISTS campaigns (
  id text PRIMARY KEY,
  name text NOT NULL,
  market_code text NOT NULL,
  default_headline text NOT NULL,
  default_body text NOT NULL,
  cta_label text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recipient_snapshots (
  id text PRIMARY KEY,
  token_hash char(64) NOT NULL UNIQUE,
  campaign_id text NOT NULL REFERENCES campaigns(id),
  market_code text NOT NULL,
  llc_count integer NOT NULL CHECK (llc_count >= 2),
  property_count integer NOT NULL CHECK (property_count >= 1),
  llc_count_band text NOT NULL,
  geography_kind text NOT NULL,
  geography_label text NOT NULL,
  geography_detail text,
  state char(2),
  message_variant text NOT NULL,
  landing_headline text,
  landing_body text,
  landing_cta text,
  active boolean NOT NULL DEFAULT true,
  imported_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS recipient_snapshots_campaign_active_idx ON recipient_snapshots (campaign_id, active);

CREATE TABLE IF NOT EXISTS campaign_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  campaign_id text NOT NULL REFERENCES campaigns(id),
  recipient_id text NOT NULL REFERENCES recipient_snapshots(id),
  event_type text NOT NULL,
  event_key text,
  path text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS campaign_events_campaign_type_created_idx ON campaign_events (campaign_id, event_type, created_at DESC);
ALTER TABLE campaign_events ADD COLUMN IF NOT EXISTS event_key text;
CREATE UNIQUE INDEX IF NOT EXISTS campaign_events_event_key_unique_idx ON campaign_events (event_key) WHERE event_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS provider_relay_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id text NOT NULL UNIQUE,
  mailpiece_id text NOT NULL,
  status text NOT NULL,
  occurred_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  raw_json jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS provider_relay_events_received_idx ON provider_relay_events (received_at DESC);

CREATE TABLE IF NOT EXISTS leads (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  campaign_id text NOT NULL REFERENCES campaigns(id),
  recipient_id text NOT NULL REFERENCES recipient_snapshots(id),
  name text NOT NULL,
  email text NOT NULL,
  llc_band text,
  current_tools text,
  message text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leads_campaign_status_created_idx ON leads (campaign_id, status, created_at DESC);
ALTER TABLE campaign_events ADD COLUMN IF NOT EXISTS lead_id bigint REFERENCES leads(id);
CREATE INDEX IF NOT EXISTS campaign_events_campaign_cursor_idx ON campaign_events (campaign_id, id);

CREATE TABLE IF NOT EXISTS feedback (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  form_type text NOT NULL,
  campaign_id text,
  recipient_token_hash char(64),
  name text NOT NULL,
  email text NOT NULL,
  llc_band text,
  current_tools text,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS feedback_created_idx ON feedback (created_at DESC);
