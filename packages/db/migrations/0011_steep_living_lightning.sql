CREATE TABLE "taxonomy" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"parent_id" uuid,
	"type" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contacts" ALTER COLUMN "next_campaign_due" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "taxonomy" ADD CONSTRAINT "taxonomy_parent_id_taxonomy_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."taxonomy"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_taxonomy_slug" ON "taxonomy" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "idx_taxonomy_parent_id" ON "taxonomy" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "idx_taxonomy_type" ON "taxonomy" USING btree ("type");--> statement-breakpoint
CREATE INDEX "idx_taxonomy_parent_type" ON "taxonomy" USING btree ("parent_id","type");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_next_campaign_due" ON "contacts" USING btree ("client_id","next_campaign_due");--> statement-breakpoint
CREATE INDEX "idx_contacts_ready_campaigns" ON "contacts" USING btree ("client_id","next_campaign_due","last_contact_at","created_at");