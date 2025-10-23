import postgres from 'postgres';
import { config } from 'dotenv';
import { join } from 'path';

// Load .env from project root
config({ path: join(process.cwd(), '../../.env') });

const connectionString = process.env.DATABASE_URL;

console.log('Testing database connection...');
console.log('Connection string pattern:', connectionString?.replace(/:[^:@]*@/, ':***@'));

async function testConnection() {
  try {
    // Configure postgres.js for Supabase
    const sql = postgres(connectionString, {
      prepare: false,
      ssl: 'require'
    });

    console.log('✅ Connected to database successfully!');

    // Test basic query
    const result = await sql`SELECT version()`;
    console.log('📊 Database version:', result[0].version);

    // List existing tables
    const tables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `;
    
    console.log('📋 Existing tables:');
    tables.forEach(table => console.log(`   - ${table.table_name}`));

    // Check if deals tables exist
    const dealsTables = ['pipelines', 'pipeline_stages', 'deals'];
    console.log('🔍 Checking for deals tables:');
    
    for (const tableName of dealsTables) {
      const exists = tables.some(t => t.table_name === tableName);
      console.log(`   - ${tableName}: ${exists ? '✅ EXISTS' : '❌ MISSING'}`);
    }

    await sql.end();
    console.log('🎉 Connection test completed successfully!');

  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
    process.exit(1);
  }
}

testConnection();