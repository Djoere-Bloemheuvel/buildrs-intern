import postgres from 'postgres';
import { config } from 'dotenv';
import { join } from 'path';

// Load .env from project root
config({ path: join(process.cwd(), '../../.env') });

const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  ssl: 'require'
});

async function debugClientData() {
  try {
    console.log('🔍 Debugging client and pipeline data...\n');

    // Check all clients
    console.log('📋 All Clients:');
    const clients = await sql`SELECT * FROM clients ORDER BY created_at`;
    clients.forEach(client => {
      console.log(`   - ID: ${client.id}`);
      console.log(`     Name: ${client.name}`);
      console.log(`     Email: ${client.email}`);
      console.log(`     Domain: ${client.domain}`);
      console.log('');
    });

    // Check all pipelines
    console.log('🔧 All Pipelines:');
    const pipelines = await sql`SELECT * FROM pipelines ORDER BY created_at`;
    pipelines.forEach(pipeline => {
      console.log(`   - ID: ${pipeline.id}`);
      console.log(`     Client ID: ${pipeline.client_id}`);
      console.log(`     Name: ${pipeline.name}`);
      console.log('');
    });

    // Check pipeline stages
    console.log('📊 All Pipeline Stages:');
    const stages = await sql`SELECT * FROM pipeline_stages ORDER BY pipeline_id, order_index`;
    stages.forEach(stage => {
      console.log(`   - ID: ${stage.id}`);
      console.log(`     Pipeline ID: ${stage.pipeline_id}`);
      console.log(`     Name: ${stage.name}`);
      console.log(`     Order: ${stage.order_index}`);
      console.log(`     Color: ${stage.color}`);
      console.log('');
    });

    // Check deals
    console.log('💼 All Deals:');
    const deals = await sql`SELECT * FROM deals ORDER BY created_at`;
    deals.forEach(deal => {
      console.log(`   - ID: ${deal.id}`);
      console.log(`     Pipeline ID: ${deal.pipeline_id}`);
      console.log(`     Stage ID: ${deal.stage_id}`);
      console.log(`     Client ID: ${deal.client_id}`);
      console.log(`     Title: ${deal.title}`);
      console.log(`     Value: ${deal.value}`);
      console.log('');
    });

    await sql.end();
  } catch (error) {
    console.error('❌ Error:', error);
    await sql.end();
    process.exit(1);
  }
}

debugClientData();