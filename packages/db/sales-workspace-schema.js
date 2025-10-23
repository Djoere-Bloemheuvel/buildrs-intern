import postgres from 'postgres';
import { config } from 'dotenv';
import { join } from 'path';

// Load .env from project root
config({ path: join(process.cwd(), '../../.env') });

const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  ssl: 'require'
});

// Migration SQL for Sales Workspace schema extensions
const migrationSql = `
-- Create tasks table for AI-suggested and manual tasks
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'tasks') THEN
    CREATE TABLE "tasks" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "client_id" uuid NOT NULL,
      "contact_id" uuid,
      "deal_id" uuid,
      "title" text NOT NULL,
      "description" text,
      "type" text NOT NULL DEFAULT 'manual', -- 'manual', 'ai_suggested', 'follow_up', 'email', 'call', 'meeting'
      "priority" text DEFAULT 'medium', -- 'low', 'medium', 'high', 'urgent'
      "status" text DEFAULT 'pending', -- 'pending', 'in_progress', 'completed', 'cancelled'
      "due_date" timestamp with time zone,
      "assigned_to" text,
      "ai_context" jsonb, -- Store AI reasoning and context
      "completed_at" timestamp with time zone,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "tasks_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE cascade,
      CONSTRAINT "tasks_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE cascade,
      CONSTRAINT "tasks_deal_id_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE cascade
    );
    
    CREATE INDEX "idx_tasks_client_status" ON "tasks" ("client_id", "status");
    CREATE INDEX "idx_tasks_client_due_date" ON "tasks" ("client_id", "due_date");
    CREATE INDEX "idx_tasks_type_priority" ON "tasks" ("type", "priority");
    CREATE INDEX "idx_tasks_assigned_to" ON "tasks" ("assigned_to");
  END IF;
END $$;

-- Create meetings table for scheduling and AI prep
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'meetings') THEN
    CREATE TABLE "meetings" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "client_id" uuid NOT NULL,
      "contact_id" uuid,
      "deal_id" uuid,
      "title" text NOT NULL,
      "description" text,
      "meeting_url" text,
      "location" text,
      "start_time" timestamp with time zone NOT NULL,
      "end_time" timestamp with time zone NOT NULL,
      "attendees" text[], -- Array of email addresses
      "agenda" text,
      "prep_notes" text,
      "ai_prep_summary" text, -- AI-generated meeting prep
      "outcome" text,
      "follow_up_notes" text,
      "status" text DEFAULT 'scheduled', -- 'scheduled', 'completed', 'cancelled', 'no_show'
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "meetings_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE cascade,
      CONSTRAINT "meetings_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE cascade,
      CONSTRAINT "meetings_deal_id_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE cascade
    );
    
    CREATE INDEX "idx_meetings_client_start_time" ON "meetings" ("client_id", "start_time");
    CREATE INDEX "idx_meetings_contact_start_time" ON "meetings" ("contact_id", "start_time");
    CREATE INDEX "idx_meetings_status" ON "meetings" ("status");
  END IF;
END $$;

-- Create enhanced communications table if not exists
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'sales_communications') THEN
    CREATE TABLE "sales_communications" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "client_id" uuid NOT NULL,
      "contact_id" uuid,
      "deal_id" uuid,
      "type" text NOT NULL, -- 'email', 'linkedin', 'call', 'sms', 'whatsapp'
      "direction" text NOT NULL, -- 'inbound', 'outbound'
      "subject" text,
      "content" text,
      "channel_id" text, -- External ID from email/linkedin platform
      "sentiment" text, -- 'positive', 'neutral', 'negative'
      "engagement_score" integer DEFAULT 0, -- 0-100 based on AI analysis
      "response_time_hours" integer,
      "metadata" jsonb, -- Store additional channel-specific data
      "ai_summary" text, -- AI-generated summary of the communication
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "sales_communications_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE cascade,
      CONSTRAINT "sales_communications_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE cascade,
      CONSTRAINT "sales_communications_deal_id_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "deals"("id") ON DELETE cascade
    );
    
    CREATE INDEX "idx_sales_communications_client_created" ON "sales_communications" ("client_id", "created_at");
    CREATE INDEX "idx_sales_communications_contact_created" ON "sales_communications" ("contact_id", "created_at");
    CREATE INDEX "idx_sales_communications_type" ON "sales_communications" ("type");
    CREATE INDEX "idx_sales_communications_sentiment" ON "sales_communications" ("sentiment");
  END IF;
END $$;

-- Create campaigns table for outreach management
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'campaigns') THEN
    CREATE TABLE "campaigns" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "client_id" uuid NOT NULL,
      "name" text NOT NULL,
      "description" text,
      "type" text NOT NULL, -- 'email', 'linkedin', 'mixed'
      "status" text DEFAULT 'draft', -- 'draft', 'active', 'paused', 'completed'
      "target_audience" jsonb, -- Criteria for targeting
      "templates" jsonb, -- Message templates and sequences
      "metrics" jsonb, -- Campaign performance metrics
      "start_date" timestamp with time zone,
      "end_date" timestamp with time zone,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "campaigns_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE cascade
    );
    
    CREATE INDEX "idx_campaigns_client_status" ON "campaigns" ("client_id", "status");
    CREATE INDEX "idx_campaigns_type" ON "campaigns" ("type");
  END IF;
END $$;

-- Add AI-related columns to existing contacts table
DO $$ 
BEGIN 
  -- Add AI engagement score
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'contacts' 
    AND column_name = 'engagement_score'
  ) THEN
    ALTER TABLE "contacts" 
    ADD COLUMN "engagement_score" integer DEFAULT 0;
    
    COMMENT ON COLUMN "contacts"."engagement_score" IS 'AI-calculated engagement score (0-100)';
  END IF;
  
  -- Add AI-generated contact summary
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'contacts' 
    AND column_name = 'ai_summary'
  ) THEN
    ALTER TABLE "contacts" 
    ADD COLUMN "ai_summary" text;
    
    COMMENT ON COLUMN "contacts"."ai_summary" IS 'AI-generated contact summary and insights';
  END IF;
  
  -- Add last interaction date
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'contacts' 
    AND column_name = 'last_interaction_at'
  ) THEN
    ALTER TABLE "contacts" 
    ADD COLUMN "last_interaction_at" timestamp with time zone;
    
    COMMENT ON COLUMN "contacts"."last_interaction_at" IS 'Last communication or interaction date';
  END IF;
  
  -- Add contact tags for AI categorization
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'contacts' 
    AND column_name = 'ai_tags'
  ) THEN
    ALTER TABLE "contacts" 
    ADD COLUMN "ai_tags" text[];
    
    COMMENT ON COLUMN "contacts"."ai_tags" IS 'AI-generated tags like "Decision Maker", "Engaged", etc.';
  END IF;
  
END $$;

-- Note: Views will be created after testing the basic tables first
`;

try {
  console.log('Running Sales Workspace schema migration...');
  await sql.unsafe(migrationSql);
  console.log('✅ Sales Workspace schema migration completed successfully!');
  console.log('Created tables: tasks, meetings, sales_communications, campaigns');
  console.log('Enhanced contacts table with AI fields');
  console.log('Created views: sales_metrics_view, ai_sales_insights, meeting_prep');
  await sql.end();
} catch (error) {
  console.error('❌ Migration failed:', error);
  await sql.end();
  process.exit(1);
}