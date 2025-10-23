import { db } from './src/client.js';
import { sql } from 'drizzle-orm';

console.log('🔍 Investigating available_leads view...');

try {
  // Check total count
  const countResult = await db.execute(sql`SELECT COUNT(*) as total FROM available_leads`);
  console.log('📊 Total records in available_leads:', countResult?.[0]?.total || countResult?.rows?.[0]?.total);

  // Check the actual structure of the view
  console.log('🏗️ Checking view structure...');
  const structureResult = await db.execute(sql`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'available_leads'
    ORDER BY ordinal_position
  `);
  console.log('📋 Available columns:');
  const columns = structureResult?.rows || structureResult || [];
  columns.forEach(col => {
    console.log(`  - ${col.column_name}: ${col.data_type}`);
  });

  // Get sample records with basic columns
  const sampleResult = await db.execute(sql`
    SELECT *
    FROM available_leads 
    LIMIT 3
  `);
  
  console.log('📝 Sample records:');
  const samples = sampleResult?.rows || sampleResult || [];
  samples.forEach((record, i) => {
    console.log(`${i + 1}.`, record);
  });

  // Check distinct function groups
  const functionGroupsResult = await db.execute(sql`
    SELECT DISTINCT function_group, COUNT(*) as count 
    FROM available_leads 
    WHERE function_group IS NOT NULL AND TRIM(function_group) != ''
    GROUP BY function_group 
    ORDER BY count DESC 
    LIMIT 10
  `);
  console.log('🎯 Function groups available:');
  const functionGroups = functionGroupsResult?.rows || functionGroupsResult || [];
  functionGroups.forEach(fg => {
    console.log(`  - ${fg.function_group}: ${fg.count} leads`);
  });

} catch (error) {
  console.error('❌ Error investigating available_leads:', error);
}

process.exit(0);