CREATE TABLE `absence_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`workspace` text NOT NULL,
	`student_id` text NOT NULL,
	`supervisor_id` text NOT NULL,
	`revision` integer NOT NULL,
	`document` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `absence_workspace` ON `absence_requests` (`workspace`);