ALTER TABLE "leads" DROP CONSTRAINT "leads_email_unique";--> statement-breakpoint
ALTER TABLE "clients" ALTER COLUMN "domain" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "idx_leads_client_company" ON "leads" USING btree ("client_id","company_id");--> statement-breakpoint
CREATE INDEX "idx_leads_client_verified" ON "leads" USING btree ("client_id","verified");--> statement-breakpoint
CREATE INDEX "idx_leads_client_function" ON "leads" USING btree ("client_id","function_group");--> statement-breakpoint
CREATE INDEX "idx_deals_client_pipeline" ON "deals" USING btree ("client_id","pipeline_id");--> statement-breakpoint
CREATE INDEX "idx_deals_client_stage" ON "deals" USING btree ("client_id","stage_id");--> statement-breakpoint
CREATE INDEX "idx_deals_client_status" ON "deals" USING btree ("client_id","status");--> statement-breakpoint
CREATE INDEX "idx_deals_client_owner" ON "deals" USING btree ("client_id","owner_user_id");--> statement-breakpoint
CREATE INDEX "idx_deals_pipeline_stage" ON "deals" USING btree ("pipeline_id","stage_id");--> statement-breakpoint
CREATE INDEX "idx_deals_stage_created" ON "deals" USING btree ("stage_id","created_at");--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_client_email_unique" UNIQUE("client_id","email");