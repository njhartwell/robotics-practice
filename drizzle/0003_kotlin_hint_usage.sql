CREATE TABLE `kotlin_hint_usage` (
	`user_id` text NOT NULL,
	`day` text NOT NULL,
	`count` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `kotlin_hint_usage_day_user_idx` ON `kotlin_hint_usage` (`day`,`user_id`);