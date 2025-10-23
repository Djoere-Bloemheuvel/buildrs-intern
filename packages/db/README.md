# @newbuildrs/db

A comprehensive database package for NewBuildrs CRM system using Drizzle ORM with Neon PostgreSQL.

## ⚠️ CRITICAL: Generated Files - DO NOT EDIT

The following files are **automatically generated** by Drizzle and must **NEVER** be edited manually:

- `migrations/schema.ts` - Generated from schema files
- `migrations/meta/**` - Migration metadata  
- `migrations/0xxx_*.sql` - Generated migration files

**Editing these files will cause data loss and migration conflicts.**

### What to edit instead:
- ✅ `src/schema/tables/*.ts` - Table definitions
- ✅ `src/schema/relations.ts` - Table relationships
- ✅ `src/schema/index.ts` - Schema exports

## 🔒 Security Requirements

**Environment variables are REQUIRED** - no hardcoded fallbacks for security:

```bash
SUPABASE_DATABASE_URL="postgresql://postgres.xxx:password@host:port/database"
```

## Overview

This package provides a complete database solution for a modern CRM system with Lead Engine, Campaign Management, Propositions, and Communication tracking capabilities.

## Features

- **Modern ORM**: Built with Drizzle ORM for type-safe database operations
- **PostgreSQL**: Uses Neon serverless PostgreSQL for scalability
- **UUID Primary Keys**: All entities use UUID for distributed system compatibility
- **Comprehensive Relations**: Full relational mapping between all entities
- **Environment Validation**: Zod-based environment variable validation
- **Sample Queries**: Pre-built query functions for common operations
- **Migration Support**: Automated database migration system

## Database Schema

### Core Tables

#### 1. `users`
User authentication data (integrated with Clerk)
- `id` (text, PK) - Clerk user ID
- `email` (text, unique) - User email
- `full_name` (text, nullable) - User's full name
- `created_at` (timestamp) - Account creation time

#### 2. `clients`
Client/tenant isolation
- `id` (uuid, PK) - Client identifier
- `owner_user_id` (text, FK → users.id) - Owner reference
- `company_name` (text) - Client company name
- `created_at` (timestamp) - Client creation time

#### 3. `companies` (Lead Engine)
Target companies for lead generation
- `id` (uuid, PK) - Company identifier
- `client_id` (uuid, FK → clients.id) - Client reference
- `name` (text) - Company name
- `domain` (text, unique, nullable) - Company domain
- `size` (integer, nullable) - Company size (employee count)
- `industry` (text, nullable) - Primary industry
- `sub_industry` (text, nullable) - Sub-industry classification
- `location` (text, nullable) - Company location
- `linkedin_url` (text, nullable) - LinkedIn company page
- `website_url` (text, nullable) - Company website
- `company_summary` (text, nullable) - Long-form AI summary
- `short_summary` (text, nullable) - Short summary (max 300 chars)
- `keywords` (jsonb, nullable) - Positioning keywords array
- `created_at` (timestamp) - Record creation time

#### 4. `contacts` (Lead Engine)
Contact information for leads
- `id` (uuid, PK) - Contact identifier
- `company_id` (uuid, FK → companies.id) - Associated company
- `client_id` (uuid, FK → clients.id) - Client reference
- `first_name` (text) - Contact's first name
- `last_name` (text, nullable) - Contact's last name
- `email` (text, unique, nullable) - Contact email
- `phone` (text, nullable) - Phone number
- `linkedin_url` (text, nullable) - LinkedIn profile
- `function_group` (text, nullable) - Functional area (marketing, sales, technical)
- `job_title` (text, nullable) - Current job title
- `status` (text, default 'cold') - Lead status
- `created_at` (timestamp) - Record creation time

#### 5. `campaigns`
Campaign management with A/B testing
- `id` (uuid, PK) - Campaign identifier
- `client_id` (uuid, FK → clients.id) - Client reference
- `name` (text) - Campaign name
- `status` (text) - Campaign status (planned, running, paused, completed)
- `priority` (integer, default 0) - Campaign priority
- `channel` (text) - Communication channel (email, linkedin, abm)
- `audience_filter` (jsonb, nullable) - Target audience criteria
- `auto_assign_enabled` (boolean, default false) - Auto-assignment flag
- **A/B Testing Fields:**
  - `subject_a` (text, nullable) - A variant subject line
  - `subject_b` (text, nullable) - B variant subject line
  - `email_a` (text, nullable) - A variant email content
  - `email_b` (text, nullable) - B variant email content
- `created_at` (timestamp) - Campaign creation time

#### 6. `campaign_contacts` (Link Table)
Campaign-contact relationship tracking
- `id` (uuid, PK) - Relationship identifier
- `campaign_id` (uuid, FK → campaigns.id) - Campaign reference
- `contact_id` (uuid, FK → contacts.id) - Contact reference
- `status` (text) - Relationship status (planned, active, completed, coolingdown)
- `linkedin_connected_at` (timestamp, nullable) - LinkedIn connection time
- `linkedin_replied_at` (timestamp, nullable) - LinkedIn reply time
- `response_type` (text, nullable) - Response classification (positive, neutral, negative, meeting)
- `channel` (text) - Communication channel used
- `created_at` (timestamp) - Relationship start time
- **Constraint**: Unique (campaign_id, contact_id)

#### 7. `propositions`
Value proposition management
- `id` (uuid, PK) - Proposition identifier
- `client_id` (uuid, FK → clients.id) - Client reference
- `name` (text) - Proposition name
- `description` (text) - Detailed description
- `target_audience` (text, nullable) - Target audience description
- `value_proposition` (text, nullable) - Core value proposition
- `use_cases` (jsonb, nullable) - Use case examples array
- `created_at` (timestamp) - Proposition creation time

#### 8. `communications` (CRM Log)
Communication history tracking
- `id` (uuid, PK) - Communication identifier
- `client_id` (uuid, FK → clients.id) - Client reference
- `contact_id` (uuid, FK → contacts.id, nullable) - Associated contact
- `campaign_id` (uuid, FK → campaigns.id, nullable) - Associated campaign
- `channel` (text) - Communication channel (email, linkedin, call)
- `direction` (text) - Direction (inbound, outbound)
- `type` (text) - Communication type (message, note, call, meeting)
- `content` (text, nullable) - Communication content
- `sentiment` (text, nullable) - Sentiment analysis (positive, neutral, negative)
- `metadata` (jsonb, nullable) - Additional metadata
- `created_at` (timestamp) - Communication time

#### 9. `payments`
Payment and subscription tracking
- `id` (uuid, PK) - Payment identifier
- `client_id` (uuid, FK → clients.id) - Client reference
- `polar_subscription_id` (text, unique) - Polar subscription ID
- `status` (text) - Payment status
- `created_at` (timestamp) - Payment record creation

## Usage

### Environment Setup

Create a `.env` file with:

```env
SUPABASE_DATABASE_URL="postgresql://user:password@host:port/database"
```

The SUPABASE_DATABASE_URL is validated using Zod and must be a valid PostgreSQL connection string. **No fallback values are provided for security reasons.**

### Basic Usage

```typescript
import { db, users, clients, companies } from '@newbuildrs/db';
import { eq } from 'drizzle-orm';

// Insert a new user
await db.insert(users).values({
  id: 'clerk_user_id',
  email: 'user@example.com',
  fullName: 'John Doe'
});

// Query companies with relations
const companiesWithContacts = await db
  .select()
  .from(companies)
  .leftJoin(contacts, eq(companies.id, contacts.companyId))
  .where(eq(companies.clientId, clientId));
```

### Sample Queries

The package includes several pre-built query functions:

```typescript
import { 
  getActiveCampaignsByClient,
  getCompaniesWithContactCount,
  getCampaignContacts,
  getCampaignPerformance 
} from '@newbuildrs/db';

// Get active campaigns
const campaigns = await getActiveCampaignsByClient(clientId);

// Get campaign performance metrics
const performance = await getCampaignPerformance(campaignId);
// Returns: { totalContacts, connectedContacts, positiveResponses, connectionRate, responseRate }
```

## Migration Management

### Generate Migrations

```bash
# From project root
pnpm db:generate

# Or from db package
cd packages/db
pnpm generate
```

### Run Migrations

```bash
# From project root
pnpm db:migrate

# Or from db package
cd packages/db
pnpm migrate
```

### Migration Flow

1. Modify schema files in `src/schema/tables/`
2. Run `pnpm db:generate` to create migration files
3. Review generated migration in `migrations/` folder
4. Run `pnpm db:migrate` to apply to database
5. Commit both schema changes and migration files

## Architecture

### File Structure

```
packages/db/
├── src/
│   ├── schema/
│   │   ├── tables/           # Individual table definitions
│   │   ├── relations.ts      # Centralized relations
│   │   └── index.ts          # Schema exports
│   ├── client.ts             # Database client with lazy init
│   ├── env.ts                # Environment validation
│   ├── queries.ts            # Sample query functions
│   └── index.ts              # Package exports
├── migrations/               # Generated migration files
├── drizzle.config.ts         # Drizzle configuration
└── README.md                 # This file
```

### Key Design Decisions

1. **UUID Primary Keys**: All entities use UUIDs for distributed system compatibility
2. **Client Isolation**: Multi-tenant architecture with client_id foreign keys
3. **Lazy Database Initialization**: Database connection established on first use
4. **Centralized Relations**: All table relations defined in a single file
5. **Environment Validation**: Zod validation prevents runtime errors
6. **JSONB for Flexibility**: Complex data stored as JSONB for query flexibility

### Relations Overview

- **Users** → **Clients** (1:many) - User can own multiple clients
- **Clients** → **Companies, Contacts, Campaigns, Propositions, Communications, Payments** (1:many)
- **Companies** → **Contacts** (1:many) - Company has multiple contacts
- **Campaigns** → **Campaign Contacts** → **Contacts** (many:many) - Campaign targeting
- **Communications** can reference **Contacts** and **Campaigns** (optional)

## Best Practices

### Schema Modifications

1. Always use migrations for schema changes
2. Test migrations on development environment first
3. Back up production data before major migrations
4. Use nullable fields for new columns to avoid breaking changes

### Query Optimization

1. Use indexes on frequently queried columns
2. Leverage JSONB operators for complex queries
3. Use joins instead of multiple queries when possible
4. Consider pagination for large result sets

### Security

1. Never commit database credentials to version control
2. Use environment variables for sensitive configuration
3. Implement proper client isolation in queries
4. Validate all input data before database operations

## Development

### Adding New Tables

1. Create table definition in `src/schema/tables/`
2. Export from `src/schema/index.ts`
3. Add relations in `src/schema/relations.ts`
4. Generate and apply migration
5. Add sample queries if needed

### Testing

```bash
# Type checking
pnpm typecheck

# Linting
pnpm lint
```

## Support

For issues and questions:
- Check existing migrations in `migrations/` folder
- Review schema definitions in `src/schema/tables/`
- Consult Drizzle ORM documentation for advanced queries
- Validate environment variables match requirements in `src/env.ts`