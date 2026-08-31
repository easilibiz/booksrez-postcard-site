CREATE INDEX `idx_campaign_events_campaign_type` ON `campaign_events` (`campaign_id`,`event_type`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_leads_campaign_status` ON `leads` (`campaign_id`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_recipient_snapshots_campaign` ON `recipient_snapshots` (`campaign_id`,`active`);