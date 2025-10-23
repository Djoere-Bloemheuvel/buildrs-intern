import postgres from 'postgres';
import { config } from 'dotenv';
import { join } from 'path';

// Load .env from project root
config({ path: join(process.cwd(), '../../.env') });

const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  ssl: 'require'
});

async function checkSchema() {
  try {
    console.log('🔍 Checking current database schema...\n');

    // Check clients table schema
    console.log('📋 Clients Table Schema:');
    const clientsSchema = await sql`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'clients' 
      ORDER BY ordinal_position
    `;
    clientsSchema.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
    });

    console.log('\n🧾 Current Clients Data:');
    const clients = await sql`SELECT * FROM clients`;
    clients.forEach(client => {
      console.log(`   - ID: ${client.id}`);
      Object.keys(client).forEach(key => {
        if (key !== 'id') {
          console.log(`     ${key}: ${client[key]}`);
        }
      });
      console.log('');
    });

    await sql.end();
  } catch (error) {
    console.error('❌ Error:', error);
    await sql.end();
    process.exit(1);
  }
}

checkSchema();