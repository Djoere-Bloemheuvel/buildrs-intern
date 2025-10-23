CREATE TABLE "contact_activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contact_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"activity_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "tags" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "custom_fields" jsonb DEFAULT '{}'::jsonb;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "last_contact_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "contact_activities" ADD CONSTRAINT "contact_activities_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_activities" ADD CONSTRAINT "contact_activities_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_activities" ADD CONSTRAINT "contact_activities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_contact_activities_client_contact" ON "contact_activities" USING btree ("client_id","contact_id");--> statement-breakpoint
CREATE INDEX "idx_contact_activities_client_contact_activity" ON "contact_activities" USING btree ("client_id","contact_id","activity_at");--> statement-breakpoint
CREATE INDEX "idx_contact_activities_client_type" ON "contact_activities" USING btree ("client_id","type");--> statement-breakpoint
CREATE INDEX "idx_contact_activities_timeline" ON "contact_activities" USING btree ("contact_id","activity_at");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_status" ON "contacts" USING btree ("client_id","status");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_verified" ON "contacts" USING btree ("client_id","verified");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_last_contact" ON "contacts" USING btree ("client_id","last_contact_at");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_function_group" ON "contacts" USING btree ("client_id","function_group");