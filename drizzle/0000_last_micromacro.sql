CREATE TABLE `campaign_recipients` (
	`id` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`campaign_id` text NOT NULL,
	`llc_count_band` text NOT NULL,
	`concentration_scope` text NOT NULL,
	`concentration_county` text,
	`city` text,
	`state` text,
	`zip_code` text,
	`location_label` text,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `campaign_recipients_token_unique` ON `campaign_recipients` (`token`);--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`market_code` text NOT NULL,
	`default_headline` text NOT NULL,
	`default_body` text NOT NULL,
	`cta_label` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`form_type` text NOT NULL,
	`campaign_id` text,
	`recipient_token` text,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`llc_band` text,
	`current_tools` text,
	`message` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `message_fragments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`campaign_id` text NOT NULL,
	`dimension` text NOT NULL,
	`value` text NOT NULL,
	`headline` text,
	`body` text NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `visits` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`campaign_id` text,
	`recipient_token` text,
	`path` text NOT NULL,
	`created_at` text NOT NULL
);
