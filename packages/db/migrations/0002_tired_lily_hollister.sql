ALTER TABLE "clients" ADD COLUMN "domain" text;--> statement-breakpoint
ALTER TABLE "clients" ADD CONSTRAINT "clients_domain_unique" UNIQUE("domain");