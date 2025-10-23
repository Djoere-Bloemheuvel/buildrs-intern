#!/usr/bin/env tsx

/**
 * Extract Taxonomy Data Script
 * 
 * This read-only script extracts industry taxonomy data from the database
 * and generates a hardcoded constant for frontend use.
 * 
 * Usage:
 *   cd packages/db && npm run extract-taxonomy
 *   or
 *   npx tsx src/tools/extract-taxonomy.ts
 * 
 * Output:
 *   - Console output for review
 *   - Generated constant file: apps/frontend/src/modules/database/constants/industryTaxonomy.ts
 */

import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { desc, eq, isNull } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

// Database connection (read-only) 
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres.jgwzetzaavqxijhxxjqx:Kankertuinhek123!@aws-1-eu-central-1.pooler.supabase.com:6543/postgres';

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

// Taxonomy table schema (minimal for read-only access)
const taxonomyTable = {
  id: 'id',
  parent_id: 'parent_id', 
  name: 'name',
  label: 'label',
  slug: 'slug',
  type: 'type'
};

interface TaxonomyRecord {
  id: string;
  parent_id: string | null;
  label: string;
  slug: string | null;
}

interface IndustryMapping {
  parent: string;
  children: string[];
}

async function extractTaxonomyData() {
  console.log('🔍 Starting taxonomy data extraction...');
  
  let pool: Pool | null = null;
  
  try {
    // Create read-only connection
    pool = new Pool({ 
      connectionString: DATABASE_URL,
      max: 1, // Single connection
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    
    const db = drizzle(pool);
    
    console.log('📊 Fetching taxonomy data from database...');
    
    // Raw SQL query for maximum compatibility  
    const result = await pool.query(`
      SELECT id, parent_id, label, slug
      FROM taxonomy 
      WHERE label IS NOT NULL 
        AND TRIM(label) != ''
      ORDER BY label ASC
    `);
    
    const taxonomyData = result.rows as TaxonomyRecord[];
    
    console.log(`✅ Retrieved ${taxonomyData.length} taxonomy records`);
    
    if (taxonomyData.length === 0) {
      console.warn('⚠️ No taxonomy data found in database');
      return null;
    }
    
    // Separate parents and children
    const parents = taxonomyData.filter(item => item.parent_id === null);
    const children = taxonomyData.filter(item => item.parent_id !== null);
    
    console.log(`📋 Found ${parents.length} parent industries`);
    console.log(`🏷️ Found ${children.length} sub-industries`);
    
    // Log some examples
    console.log('📌 Sample parents:', parents.slice(0, 3).map(p => p.label));
    console.log('📌 Sample children:', children.slice(0, 5).map(c => `${c.label} (parent: ${c.parent_id})`));
    
    // Build parent -> children mapping
    const industryMapping: IndustryMapping[] = [];
    const parentToChildren: Record<string, string[]> = {};
    
    // Initialize all parents
    for (const parent of parents) {
      const parentName = parent.label.trim();
      if (parentName && !parentToChildren[parentName]) {
        parentToChildren[parentName] = [];
      }
    }
    
    // Map children to parents
    for (const child of children) {
      const parent = parents.find(p => p.id === child.parent_id);
      if (parent) {
        const parentName = parent.label.trim();
        const childName = child.label.trim();
        
        if (parentName && childName && !parentToChildren[parentName].includes(childName)) {
          parentToChildren[parentName].push(childName);
        }
      }
    }
    
    // Sort and clean up
    for (const parentName of Object.keys(parentToChildren)) {
      // Sort children alphabetically
      parentToChildren[parentName] = parentToChildren[parentName]
        .filter(child => child.length > 0)
        .sort((a, b) => a.localeCompare(b, 'nl', { sensitivity: 'base' }));
        
      // Add to structured format
      industryMapping.push({
        parent: parentName,
        children: parentToChildren[parentName]
      });
    }
    
    // Sort parents alphabetically  
    industryMapping.sort((a, b) => a.parent.localeCompare(b.parent, 'nl', { sensitivity: 'base' }));
    
    // Remove parents with no children
    const filteredMapping = industryMapping.filter(item => item.children.length > 0);
    
    console.log(`🎯 Final result: ${filteredMapping.length} parent industries with children`);
    
    // Log summary
    filteredMapping.forEach(item => {
      console.log(`  📁 ${item.parent} (${item.children.length} sub-industries)`);
    });
    
    return {
      mapping: parentToChildren,
      structured: filteredMapping,
      stats: {
        totalParents: filteredMapping.length,
        totalChildren: filteredMapping.reduce((sum, item) => sum + item.children.length, 0),
        extractedAt: new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('❌ Error extracting taxonomy data:', error);
    return null;
  } finally {
    // Clean up connection
    if (pool) {
      await pool.end();
    }
  }
}

function generateConstantFile(data: NonNullable<Awaited<ReturnType<typeof extractTaxonomyData>>>) {
  console.log('📝 Generating TypeScript constant file...');
  
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const outputPath = path.resolve(__dirname, '../../../apps/frontend/src/modules/database/constants/industryTaxonomy.ts');
  
  // Ensure directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const content = `/**
 * Industry Taxonomy Constants
 * 
 * This file contains hardcoded industry taxonomy data extracted from the database.
 * 
 * ⚠️ GENERATED FILE - DO NOT EDIT MANUALLY
 * 
 * Source: taxonomy table
 * Generated: ${data.stats.extractedAt}
 * Total parents: ${data.stats.totalParents}
 * Total children: ${data.stats.totalChildren}
 * 
 * To regenerate:
 *   cd packages/db && npx tsx src/tools/extract-taxonomy.ts
 */

export interface IndustryTaxonomyItem {
  parent: string;
  children: string[];
}

export type IndustryTaxonomyMapping = Record<string, string[]>;

/**
 * Structured industry taxonomy data
 * Array format for easy iteration and grouping in UI components
 */
export const INDUSTRY_TAXONOMY: IndustryTaxonomyItem[] = ${JSON.stringify(data.structured, null, 2)};

/**
 * Flat mapping format for quick lookups
 * parent -> children mapping for performance-critical operations
 */
export const INDUSTRY_TAXONOMY_MAPPING: IndustryTaxonomyMapping = ${JSON.stringify(data.mapping, null, 2)};

/**
 * Flat array of all sub-industries for search/autocomplete
 */
export const ALL_SUB_INDUSTRIES: string[] = [
${data.structured.map(item => 
  item.children.map(child => `  '${child}'`).join(',\n')
).join(',\n')}
];

/**
 * Flat array of all parent industries
 */
export const ALL_PARENT_INDUSTRIES: string[] = [
${data.structured.map(item => `  '${item.parent}'`).join(',\n')}
];

/**
 * Get children for a specific parent industry
 */
export function getSubIndustries(parentIndustry: string): string[] {
  return INDUSTRY_TAXONOMY_MAPPING[parentIndustry] || [];
}

/**
 * Get parent industry for a specific sub-industry
 */
export function getParentIndustry(subIndustry: string): string | null {
  for (const [parent, children] of Object.entries(INDUSTRY_TAXONOMY_MAPPING)) {
    if (children.includes(subIndustry)) {
      return parent;
    }
  }
  return null;
}

/**
 * Search industries and sub-industries by query
 */
export function searchIndustries(query: string): IndustryTaxonomyItem[] {
  const lowerQuery = query.toLowerCase();
  
  return INDUSTRY_TAXONOMY.filter(item => {
    // Match parent name
    if (item.parent.toLowerCase().includes(lowerQuery)) {
      return true;
    }
    
    // Match any child name
    return item.children.some(child => 
      child.toLowerCase().includes(lowerQuery)
    );
  });
}

/**
 * Generation metadata
 */
export const TAXONOMY_META = {
  extractedAt: '${data.stats.extractedAt}',
  totalParents: ${data.stats.totalParents},
  totalChildren: ${data.stats.totalChildren},
  source: 'taxonomy table via extract-taxonomy.ts'
};
`;

  fs.writeFileSync(outputPath, content, 'utf8');
  
  console.log('✅ Constant file generated at:', outputPath);
  
  return outputPath;
}

// Main execution
async function main() {
  console.log('🚀 Taxonomy Data Extraction Tool');
  console.log('================================');
  
  const data = await extractTaxonomyData();
  
  if (!data) {
    console.error('❌ Failed to extract taxonomy data');
    process.exit(1);
  }
  
  const outputPath = generateConstantFile(data);
  
  console.log('\n🎉 Extraction completed successfully!');
  console.log(`📊 Stats: ${data.stats.totalParents} parents, ${data.stats.totalChildren} children`);
  console.log(`📁 Output: ${outputPath}`);
  console.log('\nNext steps:');
  console.log('1. Review the generated constant file');
  console.log('2. Commit the file to version control');  
  console.log('3. Update frontend components to use the new constants');
}

// Run if called directly (ES module compatible)
const __filename = fileURLToPath(import.meta.url);
const isMain = process.argv[1] === __filename;

if (isMain) {
  main().catch(console.error);
}

export { extractTaxonomyData, generateConstantFile };