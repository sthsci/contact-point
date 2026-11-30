CREATE TABLE `records` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace` text NOT NULL,
	`student_id` text NOT NULL,
	`supervisor_id` text NOT NULL,
	`cycle_id` text NOT NULL,
	`document` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `record_per_student_month` ON `records` (`workspace`,`student_id`,`cycle_id`);--> statement-breakpoint
CREATE INDEX `record_workspace` ON `records` (`workspace`);--> statement-breakpoint
ALTER TABLE `workspaces` ADD `write_token` text DEFAULT '' NOT NULL;