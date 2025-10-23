import postgres from 'postgres';
import { config } from 'dotenv';
import { join } from 'path';

// Load .env from project root
config({ path: join(process.cwd(), '../../.env') });

const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  ssl: 'require'
});

// Sample seed data for deals pipeline - using gen_random_uuid() for proper UUIDs
const CLIENT_ID = '550e8400-e29b-41d4-a716-446655440000';
const PIPELINE_ID = '550e8400-e29b-41d4-a716-446655440001';

const seedData = {
  stages: [
    { name: 'Lead', order_index: 1, color: '#3B82F6' },
    { name: 'Qualified', order_index: 2, color: '#8B5CF6' },
    { name: 'Proposal', order_index: 3, color: '#F59E0B' },
    { name: 'Negotiation', order_index: 4, color: '#EF4444' },
    { name: 'Won', order_index: 5, color: '#10B981' },
    { name: 'Lost', order_index: 6, color: '#6B7280' }
  ],
  deals: [
    {
      title: 'Acme Corp - CRM Implementation',
      value: 50000,
      probability: 25,
      next_step: 'Schedule discovery call',
      labels: ['enterprise', 'hot lead'],
      stage_index: 1
    },
    {
      title: 'StartupXYZ - Marketing Automation',
      value: 15000,
      probability: 60,
      next_step: 'Send proposal',
      labels: ['startup', 'marketing'],
      stage_index: 2
    },
    {
      title: 'BigTech Ltd - Analytics Platform',
      value: 75000,
      probability: 80,
      next_step: 'Contract negotiation',
      labels: ['enterprise', 'analytics'],
      stage_index: 3
    }
  ]
};

async function seedDealsData() {
  try {
    console.log('🌱 Starting to seed deals data...');

    // Check if we have a valid client first, use existing one or create sample
    let clientId;
    const clients = await sql`SELECT id FROM clients LIMIT 1`;
    if (clients.length === 0) {
      console.log('No clients found. Creating a sample client first...');
      const newClient = await sql`
        INSERT INTO clients (id, name, email, domain, created_at, updated_at)
        VALUES (${CLIENT_ID}, 'Sample Client', 'client@example.com', 'example.com', NOW(), NOW())
        RETURNING id
      `;
      clientId = newClient[0].id;
      console.log('✅ Sample client created');
    } else {
      clientId = clients[0].id;
      console.log('✅ Using existing client');
    }

    // Create pipeline
    console.log('Creating sample pipeline...');
    const pipeline = await sql`
      INSERT INTO pipelines (id, client_id, name, created_at)
      VALUES (${PIPELINE_ID}, ${clientId}, 'Sales Pipeline', NOW())
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name
      RETURNING id
    `;
    const pipelineId = pipeline[0].id;
    console.log('✅ Pipeline created');

    // Create stages and get their IDs
    console.log('Creating pipeline stages...');
    const stageIds = [];
    for (const stage of seedData.stages) {
      const newStage = await sql`
        INSERT INTO pipeline_stages (pipeline_id, name, order_index, color, created_at)
        VALUES (${pipelineId}, ${stage.name}, ${stage.order_index}, ${stage.color}, NOW())
        ON CONFLICT (pipeline_id, order_index) DO UPDATE SET 
          name = EXCLUDED.name,
          color = EXCLUDED.color
        RETURNING id
      `;
      stageIds.push(newStage[0].id);
    }
    console.log('✅ Pipeline stages created');

    // Create deals
    console.log('Creating sample deals...');
    for (const deal of seedData.deals) {
      const stageId = stageIds[deal.stage_index - 1]; // stage_index is 1-based
      await sql`
        INSERT INTO deals (pipeline_id, stage_id, client_id, title, value, probability, next_step, labels, created_at, last_activity_at, stage_entered_at)
        VALUES (${pipelineId}, ${stageId}, ${clientId}, ${deal.title}, ${deal.value}, ${deal.probability}, ${deal.next_step}, ${deal.labels}, NOW(), NOW(), NOW())
        ON CONFLICT DO NOTHING
      `;
    }
    console.log('✅ Sample deals created');

    console.log('🎉 Seed data inserted successfully!');
    console.log('📊 Summary:');
    console.log(`   - 1 pipeline`);
    console.log(`   - ${seedData.stages.length} stage(s)`);
    console.log(`   - ${seedData.deals.length} deal(s)`);

    await sql.end();
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    await sql.end();
    process.exit(1);
  }
}

// Run the seed function
seedDealsData();