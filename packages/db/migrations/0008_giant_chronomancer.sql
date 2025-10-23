CREATE TYPE "public"."automation_template_type" AS ENUM('smart_conversion', 'smart_assign', 'lead_scoring', 'deal_followup', 'email_sequence', 'data_enrichment', 'custom');--> statement-breakpoint
CREATE TYPE "public"."automation_schedule_type" AS ENUM('schedule', 'event', 'manual');--> statement-breakpoint
CREATE TYPE "public"."automation_run_status" AS ENUM('queued', 'claimed', 'running', 'succeeded', 'failed', 'canceled', 'expired');--> statement-breakpoint
CREATE TYPE "public"."credit_type" AS ENUM('lead_conversion', 'email');--> statement-breakpoint
CREATE TABLE "automation_template_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"schema" jsonb,
	"changelog" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "automation_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "automation_template_type" NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"version" integer DEFAULT 1 NOT NULL,
	"is_active" text DEFAULT 'true' NOT NULL,
	"schema" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "automations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"template_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"schedule_type" "automation_schedule_type" DEFAULT 'manual' NOT NULL,
	"schedule_config" jsonb,
	"event_config" jsonb,
	"execution_config" jsonb,
	"priority" integer DEFAULT 5 NOT NULL,
	"concurrency_limit" integer DEFAULT 1 NOT NULL,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"last_run_at" timestamp with time zone,
	"next_run_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "automation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"automation_id" uuid NOT NULL,
	"status" "automation_run_status" DEFAULT 'queued' NOT NULL,
	"attempt" integer DEFAULT 1 NOT NULL,
	"worker_id" text,
	"queued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"claimed_at" timestamp with time zone,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"heartbeat_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"input" jsonb,
	"output" jsonb,
	"error" jsonb,
	"error_code" text,
	"correlation_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "automation_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"automation_id" uuid,
	"event_type" text NOT NULL,
	"event_data" jsonb,
	"source_table" text,
	"source_id" uuid,
	"processed" text DEFAULT 'false' NOT NULL,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "client_credit_balances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"lead_conversion_balance" integer DEFAULT 0 NOT NULL,
	"email_balance" integer DEFAULT 0 NOT NULL,
	"last_updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_credit_balances_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
CREATE TABLE "credit_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"credit_type" "credit_type" NOT NULL,
	"delta" integer NOT NULL,
	"reason" text NOT NULL,
	"reference_table" text,
	"reference_id" uuid,
	"correlation_id" text,
	"performed_by" text,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"balance_after" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_clients" (
	"user_id" text NOT NULL,
	"client_id" uuid NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"invited_by" text,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_clients_user_id_client_id_pk" PRIMARY KEY("user_id","client_id")
);
--> statement-breakpoint
ALTER TABLE "automation_template_versions" ADD CONSTRAINT "automation_template_versions_template_id_automation_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."automation_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automations" ADD CONSTRAINT "automations_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automations" ADD CONSTRAINT "automations_template_id_automation_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."automation_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_runs" ADD CONSTRAINT "automation_runs_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_runs" ADD CONSTRAINT "automation_runs_automation_id_automations_id_fk" FOREIGN KEY ("automation_id") REFERENCES "public"."automations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_events" ADD CONSTRAINT "automation_events_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "automation_events" ADD CONSTRAINT "automation_events_automation_id_automations_id_fk" FOREIGN KEY ("automation_id") REFERENCES "public"."automations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_credit_balances" ADD CONSTRAINT "client_credit_balances_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_clients" ADD CONSTRAINT "user_clients_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_clients" ADD CONSTRAINT "user_clients_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_automations_client_enabled" ON "automations" USING btree ("client_id","is_enabled");--> statement-breakpoint
CREATE INDEX "idx_automations_schedule_priority" ON "automations" USING btree ("schedule_type","priority","next_run_at");--> statement-breakpoint
CREATE INDEX "idx_automations_template" ON "automations" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "idx_automation_runs_status" ON "automation_runs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_automation_runs_automation_status" ON "automation_runs" USING btree ("automation_id","status");--> statement-breakpoint
CREATE INDEX "idx_automation_runs_client_status" ON "automation_runs" USING btree ("client_id","status");--> statement-breakpoint
CREATE INDEX "idx_automation_runs_worker" ON "automation_runs" USING btree ("worker_id");--> statement-breakpoint
CREATE INDEX "idx_automation_runs_queued" ON "automation_runs" USING btree ("queued_at");--> statement-breakpoint
CREATE INDEX "idx_automation_runs_correlation" ON "automation_runs" USING btree ("correlation_id");--> statement-breakpoint
CREATE INDEX "idx_automation_events_client_event" ON "automation_events" USING btree ("client_id","event_type");--> statement-breakpoint
CREATE INDEX "idx_automation_events_processed" ON "automation_events" USING btree ("processed","created_at");--> statement-breakpoint
CREATE INDEX "idx_automation_events_automation" ON "automation_events" USING btree ("automation_id");--> statement-breakpoint
CREATE INDEX "idx_automation_events_source" ON "automation_events" USING btree ("source_table","source_id");--> statement-breakpoint
CREATE INDEX "idx_ledger_client_type_created" ON "credit_ledger" USING btree ("client_id","credit_type","created_at");--> statement-breakpoint
CREATE INDEX "idx_ledger_performed_by_created" ON "credit_ledger" USING btree ("performed_by","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_ledger_corr" ON "credit_ledger" USING btree ("client_id","credit_type","correlation_id");