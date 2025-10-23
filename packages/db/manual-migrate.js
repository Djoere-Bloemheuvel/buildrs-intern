import postgres from 'postgres';
import { config } from 'dotenv';
import { join } from 'path';

// Load .env from project root
config({ path: join(process.cwd(), '../../.env') });

const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  ssl: 'require'
});

// Migration SQL for only the deals tables
const migrationSql = `
-- Check if pipelines table exists before creating
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'pipelines') THEN
    CREATE TABLE "pipelines" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "client_id" uuid NOT NULL,
      "name" text NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "pipelines_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE cascade
    );
    
    CREATE UNIQUE INDEX "unique_client_pipeline_name" ON "pipelines" ("client_id", "name");
    CREATE INDEX "pipelines_client_id_idx" ON "pipelines" ("client_id");
    CREATE INDEX "pipelines_client_name_idx" ON "pipelines" ("client_id", "name");
  END IF;
END $$;

-- Check if pipeline_stages table exists before creating
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'pipeline_stages') THEN
    CREATE TABLE "pipeline_stages" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "pipeline_id" uuid NOT NULL,
      "name" text NOT NULL,
      "order_index" integer NOT NULL,
      "color" text,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "pipeline_stages_pipeline_id_pipelines_id_fk" FOREIGN KEY ("pipeline_id") REFERENCES "pipelines"("id") ON DELETE cascade
    );
    
    CREATE UNIQUE INDEX "unique_pipeline_order_index" ON "pipeline_stages" ("pipeline_id", "order_index");
    CREATE INDEX "pipeline_stages_pipeline_id_idx" ON "pipeline_stages" ("pipeline_id");
    CREATE INDEX "pipeline_stages_pipeline_order_idx" ON "pipeline_stages" ("pipeline_id", "order_index");
  END IF;
END $$;

-- Check if deals table exists before creating  
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'deals') THEN
    CREATE TABLE "deals" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "pipeline_id" uuid NOT NULL,
      "stage_id" uuid NOT NULL,
      "contact_id" uuid,
      "company_id" uuid,
      "client_id" uuid NOT NULL,
      "title" text NOT NULL,
      "value" numeric,
      "probability" numeric,
      "expected_close_date" timestamp with time zone,
      "owner_user_id" text,
      "labels" text[],
      "next_step" text,
      "status" text DEFAULT 'open' NOT NULL,
      "last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
      "stage_entered_at" timestamp with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "deals_pipeline_id_pipelines_id_fk" FOREIGN KEY ("pipeline_id") REFERENCES "pipelines"("id"),
      CONSTRAINT "deals_stage_id_pipeline_stages_id_fk" FOREIGN KEY ("stage_id") REFERENCES "pipeline_stages"("id"),
      CONSTRAINT "deals_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id"),
      CONSTRAINT "deals_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "clients"("id")
    );
    
    CREATE INDEX "idx_deals_client_pipeline" ON "deals" ("client_id", "pipeline_id");
    CREATE INDEX "idx_deals_client_stage" ON "deals" ("client_id", "stage_id");
    CREATE INDEX "idx_deals_client_status" ON "deals" ("client_id", "status");
    CREATE INDEX "idx_deals_client_owner" ON "deals" ("client_id", "owner_user_id");
    CREATE INDEX "idx_deals_pipeline_stage" ON "deals" ("pipeline_id", "stage_id");
    CREATE INDEX "idx_deals_stage_created" ON "deals" ("stage_id", "created_at");
  END IF;
END $$;
`;

try {
  console.log('Running migration to create deals pipeline tables...');
  await sql.unsafe(migrationSql);
  console.log('✅ Migration completed successfully!');
  console.log('Created tables: pipelines, pipeline_stages, deals');
  await sql.end();
} catch (error) {
  console.error('❌ Migration failed:', error);
  await sql.end();
  process.exit(1);
}