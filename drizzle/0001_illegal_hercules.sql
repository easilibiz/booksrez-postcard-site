CREATE TABLE `campaign_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`campaign_id` text NOT NULL,
	`recipient_id` text NOT NULL,
	`event_type` text NOT NULL,
	`path` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `leads` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`campaign_id` text NOT NULL,
	`recipient_id` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`llc_band` text,
	`current_tools` text,
	`message` text,
	`status` text DEFAULT 'new' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `recipient_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`campaign_id` text NOT NULL,
	`market_code` text NOT NULL,
	`llc_count` integer NOT NULL,
	`property_count` integer NOT NULL,
	`llc_count_band` text NOT NULL,
	`geography_kind` text NOT NULL,
	`geography_label` text NOT NULL,
	`geography_detail` text,
	`state` text,
	`message_variant` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`imported_at` text NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recipient_snapshots_token_hash_unique` ON `recipient_snapshots` (`token_hash`);