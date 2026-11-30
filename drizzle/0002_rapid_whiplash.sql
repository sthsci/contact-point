CREATE TABLE `email_campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace` text NOT NULL,
	`cycle_id` text NOT NULL,
	`kind` text NOT NULL,
	`mode` text NOT NULL,
	`digest` text NOT NULL,
	`created_at` text NOT NULL,
	`created_by` text NOT NULL,
	`identity` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `email_campaign_workspace` ON `email_campaigns` (`workspace`,`created_at`);--> statement-breakpoint
CREATE TABLE `email_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`workspace` text NOT NULL,
	`document` text NOT NULL,
	`status` text NOT NULL,
	`claimed_at` text,
	`finished_at` text,
	`detail` text,
	FOREIGN KEY (`campaign_id`) REFERENCES `email_campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `email_delivery_queue` ON `email_deliveries` (`workspace`,`campaign_id`,`status`);