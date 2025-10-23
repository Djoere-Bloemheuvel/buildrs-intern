ALTER TABLE "contact_activities" ALTER COLUMN "user_id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "next_campaign_due" timestamp with time zone;