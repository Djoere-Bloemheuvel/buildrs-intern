import postgres from 'postgres';
import { config } from 'dotenv';
import { join } from 'path';

// Load .env from project root
config({ path: join(process.cwd(), '../../.env') });

const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  ssl: 'require'
});

async function debugUserData() {
  try {
    console.log('🔍 Debugging user and tenant data...\n');

    // Check all tables to understand the user system
    console.log('📋 All Users (if exists):');
    try {
      const users = await sql`SELECT * FROM users ORDER BY created_at`;
      if (users.length > 0) {
        users.forEach(user => {
          console.log(`   - ID: ${user.id}`);
          console.log(`     Active Client: ${user.active_client_id || 'NONE'}`);
          console.log(`     Created: ${user.created_at}`);
          console.log('');
        });
      } else {
        console.log('   No users found');
      }
    } catch (e) {
      console.log('   Users table does not exist');
    }

    // Check user_clients junction table if it exists
    console.log('🔗 User-Client Relations (if exists):');
    try {
      const userClients = await sql`SELECT * FROM user_clients ORDER BY created_at`;
      if (userClients.length > 0) {
        userClients.forEach(uc => {
          console.log(`   - User ID: ${uc.user_id}`);
          console.log(`     Client ID: ${uc.client_id}`);
          console.log(`     Role: ${uc.role || 'N/A'}`);
          console.log('');
        });
      } else {
        console.log('   No user-client relations found');
      }
    } catch (e) {
      console.log('   user_clients table does not exist');
    }

    // List all tables to understand structure
    console.log('📊 All Tables in Database:');
    const tables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `;
    tables.forEach(table => {
      console.log(`   - ${table.table_name}`);
    });

    await sql.end();
  } catch (error) {
    console.error('❌ Error:', error);
    await sql.end();
    process.exit(1);
  }
}

debugUserData();