CREATE INDEX "idx_companies_client_name_search" ON "companies" USING btree ("client_id","name");--> statement-breakpoint
CREATE INDEX "idx_companies_client_domain_search" ON "companies" USING btree ("client_id","domain");--> statement-breakpoint
CREATE INDEX "idx_companies_client_name_performance" ON "companies" USING btree ("client_id","name","domain");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_company_name_search" ON "contacts" USING btree ("client_id","company_id","first_name");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_name_search" ON "contacts" USING btree ("client_id","first_name","last_name");--> statement-breakpoint
CREATE INDEX "idx_contacts_client_email_search" ON "contacts" USING btree ("client_id","email");--> statement-breakpoint
CREATE INDEX "idx_contacts_company_filtered" ON "contacts" USING btree ("company_id","client_id","first_name");