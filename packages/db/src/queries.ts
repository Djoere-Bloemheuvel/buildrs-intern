import { eq, and, desc, count, gte, lte, inArray, sum, avg, sql } from 'drizzle-orm';
import { db } from './client';
import { 
  campaigns, 
  campaignContacts, 
  companies, 
  contacts, 
  leads,
  communications,
  propositions,
  clients,
  pipelines,
  pipelineStages,
  deals,
  users
} from './schema/index';


/**
 * Get client ID from user ID
 * Critical helper function for multi-tenant architecture
 */
export async function getClientByUserId(userId: string) {
  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.ownerUserId, userId))
    .limit(1);

  if (!client) {
    throw new Error(`Client not found for user ${userId}`);
  }

  return client;
}

/**
 * Get all active campaigns for a specific client
 */
export async function getActiveCampaignsByClient(clientId: string) {
  return db
    .select()
    .from(campaigns)
    .where(
      and(
        eq(campaigns.clientId, clientId),
        eq(campaigns.status, 'running')
      )
    )
    .orderBy(desc(campaigns.createdAt));
}

/**
 * Get companies with contact count for a specific client
 */
export async function getCompaniesWithContactCount(clientId: string) {
  return db
    .select({
      company: companies,
      contactCount: count(contacts.id),
    })
    .from(companies)
    .leftJoin(contacts, eq(companies.id, contacts.companyId))
    .where(eq(companies.clientId, clientId))
    .groupBy(companies.id)
    .orderBy(desc(companies.createdAt));
}

/**
 * Get pipeline with stages and deals (with analytics)
 */
export async function getPipelineWithStagesAndDeals(pipelineId: string) {
  const [pipelineData] = await db
    .select()
    .from(pipelines)
    .where(eq(pipelines.id, pipelineId));

  if (!pipelineData) {
    return null;
  }

  const stages = await db
    .select({
      id: pipelineStages.id,
      pipelineId: pipelineStages.pipelineId,
      name: pipelineStages.name,
      orderIndex: pipelineStages.orderIndex,
      color: pipelineStages.color,
      createdAt: pipelineStages.createdAt
    })
    .from(pipelineStages)
    .where(eq(pipelineStages.pipelineId, pipelineId))
    .orderBy(pipelineStages.orderIndex);

  const dealsData = await db
    .select({
      deal: deals,
      contact: {
        id: contacts.id,
        firstName: contacts.firstName,
        lastName: contacts.lastName,
        email: contacts.email,
        phone: contacts.phone,
        jobTitle: contacts.jobTitle,
      },
      company: {
        id: companies.id,
        name: companies.name,
        websiteUrl: companies.websiteUrl,
        industry: companies.industry,
        size: companies.size,
      },
    })
    .from(deals)
    .leftJoin(contacts, eq(deals.contactId, contacts.id))
    .leftJoin(companies, eq(deals.companyId, companies.id))
    .where(eq(deals.pipelineId, pipelineId))
    .orderBy(desc(deals.createdAt));

  return {
    pipeline: pipelineData,
    stages,
    deals: dealsData,
  };
}

/**
 * Get pipeline analytics with stage metrics
 */
export async function getPipelineAnalytics(pipelineId: string) {
  // Get stage metrics with deal counts and values
  const stageMetrics = await db
    .select({
      stageId: pipelineStages.id,
      stageName: pipelineStages.name,
      dealCount: count(deals.id),
      totalValue: sum(deals.value),
      avgValue: avg(deals.value),
      color: pipelineStages.color,
    })
    .from(pipelineStages)
    .leftJoin(deals, eq(pipelineStages.id, deals.stageId))
    .where(eq(pipelineStages.pipelineId, pipelineId))
    .groupBy(pipelineStages.id, pipelineStages.name, pipelineStages.color)
    .orderBy(pipelineStages.orderIndex);

  // Calculate weighted values (deals with probability)
  const weightedMetrics = await db
    .select({
      stageId: deals.stageId,
      weightedValue: sum(
        sql`CASE WHEN ${deals.probability} IS NOT NULL AND ${deals.value} IS NOT NULL 
            THEN ${deals.value} * ${deals.probability} / 100.0 
            ELSE 0 END`
      ),
    })
    .from(deals)
    .leftJoin(pipelineStages, eq(deals.stageId, pipelineStages.id))
    .where(eq(pipelineStages.pipelineId, pipelineId))
    .groupBy(deals.stageId);

  // Get aging statistics
  const agingStats = await db
    .select({
      stageId: deals.stageId,
      avgDaysInStage: avg(sql`EXTRACT(EPOCH FROM (NOW() - ${deals.stageEnteredAt})) / 86400`),
      dealsOver14Days: count(sql`CASE WHEN EXTRACT(EPOCH FROM (NOW() - ${deals.stageEnteredAt})) / 86400 > 14 THEN 1 END`),
      dealsOver30Days: count(sql`CASE WHEN EXTRACT(EPOCH FROM (NOW() - ${deals.stageEnteredAt})) / 86400 > 30 THEN 1 END`),
    })
    .from(deals)
    .leftJoin(pipelineStages, eq(deals.stageId, pipelineStages.id))
    .where(eq(pipelineStages.pipelineId, pipelineId))
    .groupBy(deals.stageId);

  // Combine metrics
  const combinedMetrics = stageMetrics.map(stage => {
    const weighted = weightedMetrics.find(w => w.stageId === stage.stageId);
    const aging = agingStats.find(a => a.stageId === stage.stageId);
    
    return {
      ...stage,
      weightedValue: weighted?.weightedValue || '0',
      avgDaysInStage: aging?.avgDaysInStage || 0,
      dealsOver14Days: aging?.dealsOver14Days || 0,
      dealsOver30Days: aging?.dealsOver30Days || 0,
    };
  });

  return combinedMetrics;
}

/**
 * Move deal to different stage and update stage entered timestamp
 */
export async function moveDealToStage(dealId: string, stageId: string) {
  return db
    .update(deals)
    .set({ 
      stageId,
      stageEnteredAt: new Date(),
      lastActivityAt: new Date()
    })
    .where(eq(deals.id, dealId));
}

/**
 * Update deal with all fields
 */
export async function updateDeal(dealId: string, updateData: {
  title?: string;
  value?: string;
  probability?: string;
  expectedCloseDate?: Date;
  ownerUserId?: string;
  labels?: string[];
  nextStep?: string;
  status?: string;
  contactId?: string;
  companyId?: string;
}) {
  return db
    .update(deals)
    .set({
      ...updateData,
      lastActivityAt: new Date()
    })
    .where(eq(deals.id, dealId))
    .returning();
}

/**
 * Get all pipelines for a client
 */
export async function getClientPipelines(clientId: string) {
  return db
    .select()
    .from(pipelines)
    .where(eq(pipelines.clientId, clientId))
    .orderBy(desc(pipelines.createdAt));
}

/**
 * Create new pipeline with initial stages
 */
export async function createPipelineWithStages(
  clientId: string,
  name: string,
  stageNames: string[] = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Closed']
) {
  const [newPipeline] = await db
    .insert(pipelines)
    .values({ clientId, name })
    .returning();

  if (!newPipeline) {
    throw new Error('Failed to create pipeline');
  }

  // Default color palette for pipeline stages
  const defaultColors = [
    '#64748b', // Lead - slate
    '#3b82f6', // Qualified - blue  
    '#8b5cf6', // Proposal - violet
    '#f59e0b', // Negotiation - amber
    '#22c55e', // Closed - green
    '#ef4444', // Lost - red
    '#6366f1', // Additional - indigo
    '#8b5cf6', // Additional - purple
    '#ec4899', // Additional - pink
    '#06b6d4', // Additional - cyan
  ];

  const stageInserts = stageNames.map((stageName, index) => ({
    pipelineId: newPipeline.id,
    name: stageName,
    orderIndex: index,
    color: defaultColors[index] || defaultColors[index % defaultColors.length], // Cycle through colors if more stages than colors
  }));

  const newStages = await db
    .insert(pipelineStages)
    .values(stageInserts)
    .returning();

  return {
    pipeline: newPipeline,
    stages: newStages,
  };
}

/**
 * Create new stage in pipeline
 */
export async function createStage(pipelineId: string, name: string) {
  // Get the highest order index for this pipeline
  const [maxOrderResult] = await db
    .select({ maxOrder: pipelineStages.orderIndex })
    .from(pipelineStages)
    .where(eq(pipelineStages.pipelineId, pipelineId))
    .orderBy(desc(pipelineStages.orderIndex))
    .limit(1);

  const nextOrderIndex = (maxOrderResult?.maxOrder ?? -1) + 1;

  // Default colors cycle for new stages
  const defaultColors = [
    '#64748b', '#3b82f6', '#8b5cf6', '#f59e0b', '#22c55e', 
    '#ef4444', '#6366f1', '#ec4899', '#06b6d4', '#84cc16'
  ];

  const [newStage] = await db
    .insert(pipelineStages)
    .values({
      pipelineId,
      name,
      orderIndex: nextOrderIndex,
      color: defaultColors[nextOrderIndex % defaultColors.length], // Use order index to cycle through colors
    })
    .returning();

  return newStage;
}

/**
 * Create new deal with extended fields
 */
export async function createDeal(dealData: {
  pipelineId: string;
  stageId: string;
  clientId: string;
  title: string;
  value?: string;
  probability?: string;
  expectedCloseDate?: Date;
  ownerUserId?: string;
  labels?: string[];
  nextStep?: string;
  contactId?: string;
  companyId?: string;
}) {
  return db
    .insert(deals)
    .values(dealData)
    .returning();
}

/**
 * Get contacts for a specific campaign with their current status
 */
export async function getCampaignContacts(campaignId: string) {
  return db
    .select({
      contact: contacts,
      campaignStatus: campaignContacts.status,
      responseType: campaignContacts.responseType,
      linkedinConnectedAt: campaignContacts.linkedinConnectedAt,
    })
    .from(campaignContacts)
    .innerJoin(contacts, eq(campaignContacts.contactId, contacts.id))
    .where(eq(campaignContacts.campaignId, campaignId))
    .orderBy(desc(campaignContacts.createdAt));
}

/**
 * Get communication history for a specific contact
 */
export async function getContactCommunications(contactId: string) {
  return db
    .select()
    .from(communications)
    .where(eq(communications.contactId, contactId))
    .orderBy(desc(communications.createdAt));
}

/**
 * Get all propositions for a client
 */
export async function getClientPropositions(clientId: string) {
  return db
    .select()
    .from(propositions)
    .where(eq(propositions.clientId, clientId))
    .orderBy(desc(propositions.createdAt));
}

/**
 * Get campaign performance summary
 */
export async function getCampaignPerformance(campaignId: string) {
  const [totalContacts] = await db
    .select({ count: count() })
    .from(campaignContacts)
    .where(eq(campaignContacts.campaignId, campaignId));

  const [connectedContacts] = await db
    .select({ count: count() })
    .from(campaignContacts)
    .where(
      and(
        eq(campaignContacts.campaignId, campaignId),
        eq(campaignContacts.status, 'completed')
      )
    );

  const [positiveResponses] = await db
    .select({ count: count() })
    .from(campaignContacts)
    .where(
      and(
        eq(campaignContacts.campaignId, campaignId),
        eq(campaignContacts.responseType, 'positive')
      )
    );

  const totalCount = totalContacts?.count || 0;
  const connectedCount = connectedContacts?.count || 0;
  const positiveCount = positiveResponses?.count || 0;

  return {
    totalContacts: totalCount,
    connectedContacts: connectedCount,
    positiveResponses: positiveCount,
    connectionRate: totalCount > 0 
      ? (connectedCount / totalCount) * 100 
      : 0,
    responseRate: connectedCount > 0 
      ? (positiveCount / connectedCount) * 100 
      : 0,
  };
}

/**
 * Get recent communications for a client dashboard
 */
export async function getRecentCommunications(clientId: string, limit = 10) {
  return db
    .select({
      communication: communications,
      contactName: contacts.firstName,
      companyName: companies.name,
    })
    .from(communications)
    .innerJoin(contacts, eq(communications.contactId, contacts.id))
    .innerJoin(companies, eq(contacts.companyId, companies.id))
    .where(eq(communications.clientId, clientId))
    .orderBy(desc(communications.createdAt))
    .limit(limit);
}

/**
 * Get filtered leads (contacts) with company data for database page
 * NOTE: This is a global leads database - not filtered by clientId
 */
export async function getDatabaseContacts(
  clientId: string, // Still passed for compatibility but not used for filtering
  filters: {
    functionGroup?: string[];
    industry?: string[];
    subIndustry?: string[];
    companySize?: { min?: number; max?: number };
    location?: string[];
  } = {},
  pagination: { offset: number; limit: number } = { offset: 0, limit: 25 }
): Promise<{ data: any[]; total: number }> {
  const { functionGroup, industry, subIndustry, companySize, location } = filters;
  
  // Apply filters - NO CLIENT FILTERING for global leads database
  const conditions: any[] = [];
  
  if (functionGroup && functionGroup.length > 0) {
    conditions.push(inArray(contacts.functionGroup, functionGroup));
  }
  
  if (industry && industry.length > 0) {
    conditions.push(inArray(companies.industry, industry));
  }
  
  if (subIndustry && subIndustry.length > 0) {
    conditions.push(inArray(companies.subIndustry, subIndustry));
  }
  
  if (companySize) {
    if (companySize.min !== undefined) {
      conditions.push(gte(companies.size, companySize.min));
    }
    if (companySize.max !== undefined) {
      conditions.push(lte(companies.size, companySize.max));
    }
  }
  
  if (location && location.length > 0) {
    conditions.push(inArray(companies.location, location));
  }
  
  // Get total count for pagination
  const [totalResult] = await db
    .select({ count: count() })
    .from(contacts)
    .innerJoin(companies, eq(contacts.companyId, companies.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const total = totalResult?.count || 0;

  // Get actual data
  const data = await db
    .select({
      id: contacts.id,
      firstName: contacts.firstName,
      lastName: contacts.lastName,
      email: contacts.email,
      phone: contacts.phone,
      jobTitle: contacts.jobTitle,
      functionGroup: contacts.functionGroup,
      status: contacts.status,
      linkedinUrl: contacts.linkedinUrl,
      companyId: companies.id,
      companyName: companies.name,
      companyDomain: companies.domain,
      companySize: companies.size,
      industry: companies.industry,
      subIndustry: companies.subIndustry,
      location: companies.location,
      companyLinkedinUrl: companies.linkedinUrl,
    })
    .from(contacts)
    .innerJoin(companies, eq(contacts.companyId, companies.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(contacts.createdAt))
    .limit(pagination.limit)
    .offset(pagination.offset);

  return { data, total };
}

/**
 * Update pipeline stage properties (color, name)
 */
export async function updateStage(stageId: string, updates: {
  name?: string;
  color?: string;
  wipLimit?: number;
}) {
  return db
    .update(pipelineStages)
    .set(updates)
    .where(eq(pipelineStages.id, stageId))
    .returning();
}

export type LeadsQuery = {
  page?: number;
  pageSize?: number;
  q?: string;
  verified?: boolean;
  functionGroup?: string; // Backward compatibility
  functionGroups?: string[]; // New multi-select support
  industries?: string[];
  subIndustries?: string[]; // Support for sub-industry filtering
  locations?: string[];
  companySize?: {
    min?: number;
    max?: number;
  };
  // Additional support for separate min/max parameters (for URL query params)
  companySizeMin?: number;
  companySizeMax?: number;
  sortBy?: 'created_at' | 'full_name' | 'company_name' | 'conversions' | 'verified';
  direction?: 'asc' | 'desc';
};

/**
 * Get available leads directly from available_leads VIEW with per-client exclusion
 * Follows security best practices with parameterized queries and whitelisted sorts
 */
/**
 * Validate and sanitize filter parameters to prevent invalid queries
 */
function validateLeadsQuery(params: LeadsQuery): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validate arrays are not empty
  if (params.functionGroups?.length === 0) {
    errors.push('functionGroups cannot be empty array');
  }
  if (params.industries?.length === 0) {
    errors.push('industries cannot be empty array');
  }
  if (params.subIndustries?.length === 0) {
    errors.push('subIndustries cannot be empty array');
  }
  if (params.locations?.length === 0) {
    errors.push('locations cannot be empty array');
  }

  // Validate string lengths to prevent SQL injection attempts
  const maxStringLength = 255;
  const validateStringArray = (arr: string[] | undefined, name: string) => {
    if (arr) {
      arr.forEach((item, index) => {
        if (typeof item !== 'string') {
          errors.push(`${name}[${index}] must be string, got ${typeof item}`);
        } else if (item.length > maxStringLength) {
          errors.push(`${name}[${index}] too long (max ${maxStringLength} chars)`);
        }
      });
    }
  };

  validateStringArray(params.functionGroups, 'functionGroups');
  validateStringArray(params.industries, 'industries');
  validateStringArray(params.subIndustries, 'subIndustries');
  validateStringArray(params.locations, 'locations');

  // Validate search query
  if (params.q && typeof params.q !== 'string') {
    errors.push('q must be string');
  }
  if (params.q && params.q.length > 1000) {
    errors.push('q too long (max 1000 chars)');
  }

  // Validate company size
  if (params.companySize) {
    if (params.companySize.min !== undefined && (typeof params.companySize.min !== 'number' || params.companySize.min < 0)) {
      errors.push('companySize.min must be positive number');
    }
    if (params.companySize.max !== undefined && (typeof params.companySize.max !== 'number' || params.companySize.max < 0)) {
      errors.push('companySize.max must be positive number');
    }
    if (params.companySize.min !== undefined && params.companySize.max !== undefined && params.companySize.min > params.companySize.max) {
      errors.push('companySize.min cannot be greater than companySize.max');
    }
  }

  return { valid: errors.length === 0, errors };
}

export async function getAvailableLeads(clientId: string, params: LeadsQuery) {
  // 🔍 Debug logging for filter troubleshooting
  console.log('\n🔍 getAvailableLeads Debug:', {
    clientId,
    params: JSON.stringify(params, null, 2),
    timestamp: new Date().toISOString()
  });

  // 🛡️ Validate parameters
  const validation = validateLeadsQuery(params);
  if (!validation.valid) {
    console.error('❌ Parameter validation failed:', validation.errors);
    throw new Error(`Invalid parameters: ${validation.errors.join(', ')}`);
  }

  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  // Whitelist sort columns for security
  const sortMap = {
    created_at: 'created_at',
    full_name: 'full_name',
    company_name: 'company_name',
    conversions: 'conversions',
    verified: 'verified',
  } as const;
  const sortCol = sortMap[params.sortBy ?? 'created_at'];
  const dir = (params.direction ?? 'desc') === 'asc' ? 'asc' : 'desc';

  // Build parameterized WHERE conditions for security
  const conditions: any[] = [];

  // Default filter: Exclude leads that are already contacts (by email)
  conditions.push(sql`
    NOT EXISTS (
      SELECT 1 FROM contacts c 
      WHERE c.email = al.email 
      AND c.client_id = ${clientId}
    )
  `);

  // Apply search filter
  if (params.q?.trim()) {
    const searchTerm = `%${params.q.trim()}%`;
    conditions.push(
      sql`(
        al.full_name ILIKE ${searchTerm} OR 
        al.email ILIKE ${searchTerm} OR 
        al.company_name ILIKE ${searchTerm}
      )`
    );
  }

  // Apply verified filter
  if (typeof params.verified === 'boolean') {
    conditions.push(sql`al.verified = ${params.verified}`);
  }

  // Apply function group filters - HARD EXACT matching with JSONB fallback
  if (params.functionGroups && params.functionGroups.length > 0) {
    const trimmedGroups = params.functionGroups.map(g => g.trim()).filter(Boolean);
    if (trimmedGroups.length > 0) {
      const placeholders = trimmedGroups.map(group => sql`LOWER(TRIM(${group}))`);
      conditions.push(sql`
        LOWER(TRIM(COALESCE(al.function_group, ''))) 
        IN (${sql.join(placeholders, sql`, `)})
      `);
    }
  } else if (params.functionGroup && params.functionGroup.trim()) {
    conditions.push(sql`
      LOWER(TRIM(COALESCE(al.function_group, ''))) 
      = LOWER(TRIM(${params.functionGroup}))
    `);
  }

  // Apply industry filters - HARD EXACT matching with JSONB fallback
  if (params.industries && params.industries.length > 0) {
    const trimmedIndustries = params.industries.map(i => i.trim()).filter(Boolean);
    if (trimmedIndustries.length > 0) {
      const placeholders = trimmedIndustries.map(industry => sql`LOWER(TRIM(${industry}))`);
      conditions.push(sql`
        LOWER(TRIM(COALESCE((al.company->>'industry'), al.industry, ''))) 
        IN (${sql.join(placeholders, sql`, `)})
      `);
    }
  }

  // Apply sub-industry filters - HARD EXACT matching with JSONB fallback
  if (params.subIndustries && params.subIndustries.length > 0) {
    const trimmedSubIndustries = params.subIndustries.map(s => s.trim()).filter(Boolean);
    if (trimmedSubIndustries.length > 0) {
      const placeholders = trimmedSubIndustries.map(subIndustry => sql`LOWER(TRIM(${subIndustry}))`);
      conditions.push(sql`
        LOWER(TRIM(COALESCE((al.company->>'sub_industry'), al.sub_industry, ''))) 
        IN (${sql.join(placeholders, sql`, `)})
      `);
    }
  }

  // Apply location filters - HARD EXACT matching with JSONB fallback
  if (params.locations && params.locations.length > 0) {
    const trimmedLocations = params.locations.map(l => l.trim()).filter(Boolean);
    if (trimmedLocations.length > 0) {
      const placeholders = trimmedLocations.map(location => sql`LOWER(TRIM(${location}))`);
      conditions.push(sql`
        LOWER(TRIM(COALESCE((al.company->>'location'), al.location, ''))) 
        IN (${sql.join(placeholders, sql`, `)})
      `);
    }
  }

  // Apply company size range filter with JSONB fallback
  // Support both companySize object and separate min/max params
  const sizeMin = params.companySizeMin ?? params.companySize?.min;
  const sizeMax = params.companySizeMax ?? params.companySize?.max;
  
  if (sizeMin !== undefined) {
    conditions.push(sql`
      COALESCE(
        (al.company->>'size')::int, 
        al.size::int, 
        0
      ) >= ${sizeMin}
    `);
  }
  if (sizeMax !== undefined) {
    conditions.push(sql`
      COALESCE(
        (al.company->>'size')::int, 
        al.size::int, 
        999999
      ) <= ${sizeMax}
    `);
  }

  // Apply client exclusion - exclude already converted leads for this client
  conditions.push(sql`
    NOT EXISTS (
      SELECT 1 FROM contacts c 
      WHERE c.lead_id = al.lead_id 
      AND c.client_id = ${clientId}
    )
  `);

  const whereClause = conditions.length 
    ? sql`WHERE ${sql.join(conditions, sql` AND `)}`
    : sql``;

  // 🔍 Log the constructed SQL for debugging
  console.log('🔍 SQL WHERE conditions:', conditions.length, 'conditions');
  if (conditions.length > 0) {
    console.log('🔍 Filter conditions applied:', conditions.map(c => c.sql || c.toString()));
  }

  // Override sort for Smart Conversion - use priority-based fixed sorting
  const isPriorityMode = params.sortBy === 'conversions' && params.direction === 'asc';
  const orderClause = isPriorityMode 
    ? sql`ORDER BY 
        COALESCE((al.lead->>'conversions')::int, 0) ASC,
        COALESCE((al.lead->>'verified')::boolean, false) DESC,
        al.created_at DESC,
        al.lead_id ASC`
    : sql`ORDER BY ${sql.raw(`al.${sortCol}`)} ${sql.raw(dir)}`;

  // Execute queries in parallel for performance
  const [itemsResult, countResult] = await Promise.all([
    db.execute(sql`
      SELECT
        al.lead_id,
        al.company_id,
        al.full_name,
        COALESCE((al.lead->>'first_name'), al.full_name) AS first_name,
        COALESCE((al.lead->>'last_name'), '') AS last_name,
        al.email,
        COALESCE((al.lead->>'phone'), '') AS phone,
        COALESCE((al.lead->>'job_title'), '') AS job_title,
        al.function_group,
        COALESCE((al.lead->>'verified')::boolean, false) AS verified,
        COALESCE((al.lead->>'conversions')::int, 0) AS conversions,
        al.created_at,
        al.created_at AS updated_at,
        al.company_name,
        al.company_website,
        al.company_summary,
        (al.company->>'industry') AS company_industry,
        (al.company->>'sub_industry') AS company_sub_industry,
        (al.company->>'location') AS company_location,
        (al.company->>'state') AS company_state,
        (al.company->>'linkedin_url') AS company_linkedin_url,
        (al.company->>'website_url') AS company_website_url,
        (al.company->>'linkedin_url') AS linkedin_url,
        al.company
      FROM available_leads al
      ${whereClause}
      ${orderClause}
      LIMIT ${pageSize} OFFSET ${offset}
    `),
    db.execute(sql`
      SELECT COUNT(*)::int AS total
      FROM available_leads al
      ${whereClause}
    `)
  ]);

  // Extract rows from query result and ensure proper array format
  const items = (itemsResult as any).rows ?? (itemsResult as any);
  const total = ((countResult as any).rows?.[0]?.total ?? (countResult as any)[0]?.total) ?? 0;

  // 🔍 Log final results
  console.log('🔍 Query Results:', {
    totalFound: total,
    itemsReturned: items.length,
    page,
    pageSize,
    hasFilters: conditions.length > 0
  });

  return { 
    items, 
    total, 
    page, 
    pageSize 
  };
}

/**
 * Simple function to get available leads for database page
 * Uses direct SQL query with proper escaping
 */
export async function getDatabaseLeads(clientId: string, params: {
  page?: number;
  pageSize?: number;
  q?: string;
  sortBy?: string;
  direction?: 'asc' | 'desc';
} = {}) {
  const page = params.page || 1;
  const pageSize = params.pageSize || 25;
  const offset = (page - 1) * pageSize;

  try {
    // Simple approach - just get all available leads with basic filtering
    let whereClause = sql``;
    
    if (params.q && params.q.trim()) {
      const searchTerm = `%${params.q.trim()}%`;
      whereClause = sql`WHERE (
        al.full_name ILIKE ${searchTerm} OR 
        al.company_name ILIKE ${searchTerm} OR 
        al.email ILIKE ${searchTerm}
      )`;
    }

    // Get items with simple SQL
    const itemsQuery = sql`
      SELECT * FROM available_leads al 
      ${whereClause}
      ORDER BY al.created_at DESC
      LIMIT ${pageSize} OFFSET ${offset}
    `;

    const countQuery = sql`
      SELECT COUNT(*) as count FROM available_leads al 
      ${whereClause}
    `;

    const [items, countResult] = await Promise.all([
      db.execute(itemsQuery),
      db.execute(countQuery)
    ]);

    // Handle different result formats and transform to expected Lead interface
    const itemsArray = Array.isArray(items) ? items : (items as any).rows || [];
    const totalCount = Array.isArray(countResult) 
      ? countResult[0]?.count 
      : (countResult as any).rows?.[0]?.count || 0;


    // Transform available_leads view data to match Lead interface
    const transformedItems = itemsArray.map((item: any) => {
      // Simply use the objects directly - no JSON parsing needed
      const leadData = item.lead || {};
      const companyData = item.company || {};
      
      const transformed = {
        // Transform to DatabaseContact interface (camelCase)
        id: item.lead_id || leadData.id,
        firstName: leadData.first_name || leadData.full_name?.split(' ')[0] || '',
        lastName: leadData.last_name || leadData.full_name?.split(' ').slice(1).join(' '),
        email: item.email || leadData.email,
        phone: leadData.phone,
        jobTitle: leadData.job_title,
        functionGroup: item.function_group || leadData.function_group,
        status: leadData.verified ? 'verified' : 'unverified',
        linkedinUrl: leadData.linkedin_url,
        companyId: item.company_id || leadData.company_id,
        companyName: item.company_name || companyData.name,
        companyDomain: item.company_website || companyData.website_url || companyData.domain,
        companySize: companyData.size,
        industry: companyData.industry,
        subIndustry: companyData.sub_industry,
        location: companyData.location,
        companyLinkedinUrl: companyData.linkedin_url
      };
      
      // Debug first item
      if (itemsArray.indexOf(item) === 0) {
        console.log('Transformed first item:', JSON.stringify(transformed, null, 2));
      }
      
      return transformed;
    });

    return {
      items: transformedItems,
      total: Number(totalCount),
      page,
      pageSize
    };
  } catch (error) {
    console.error('Error in getDatabaseLeads:', error);
    return {
      items: [],
      total: 0,
      page,
      pageSize
    };
  }
}

