CREATE TABLE `memberships` (
	`identity` text PRIMARY KEY NOT NULL,
	`workspace` text NOT NULL,
	`person_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `workspaces` (
	`id` text PRIMARY KEY NOT NULL,
	`document` text NOT NULL,
	`version` integer DEFAULT 0 NOT NULL
);
