# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Development
pnpm dev                                   # Start frontend (Vite dev server on port 5173)
pnpm --filter @newbuildrs/frontend dev    # Frontend only
pnpm --filter @newbuildrs/backend dev     # Backend only (if needed)

# Building & Testing
pnpm build                                 # Build all packages
pnpm lint                                  # Lint all packages
pnpm typecheck                            # Type checking
pnpm fmt                                   # Check formatting
pnpm fmt:write                            # Fix formatting

# Database Operations (Drizzle ORM)
pnpm db:generate                          # Generate migrations from schema changes
pnpm db:migrate                           # Apply migrations to database

# Supabase Edge Functions
supabase functions deploy [function-name] # Deploy edge function
supabase functions serve                  # Local development
```

## Architecture Overview

### Tech Stack
- **Frontend**: React 19 + Vite + TypeScript
- **UI Library**: @newbuildrs/ui (shadcn/ui components + TailwindCSS)
- **State Management**: TanStack Query for server state
- **Authentication**: Supabase Auth with multi-tenant support
- **Database**: Supabase PostgreSQL + Drizzle ORM
- **Backend**: Supabase Edge Functions + N8N workflows
- **Monorepo**: pnpm workspaces

### Module Architecture (AI-Optimized)

```
apps/frontend/src/modules/
├── _shared/              # Shared utilities (underscore = special)
│   └── supabase/        # Database client configuration
├── lead-engine/         # Email campaigns & lead generation
│   ├── README.md        # START HERE for module docs
│   ├── index.ts         # Public API exports only
│   ├── api/             # Database queries (.api.ts files)
│   ├── services/        # Business logic (.service.ts files)
│   ├── hooks/           # React hooks
│   ├── components/      # UI components
│   ├── pages/           # Route components (.page.tsx files)
│   └── types/           # TypeScript definitions
├── marketing-engine/    # Placeholder for future features
├── sales-engine/        # CRM & pipeline management
├── database/            # Lead database & filtering
├── automations/         # N8N workflow integrations
└── propositions/        # Business proposals
```

**AI Navigation Rules:**
1. Each module is self-contained - work only within module boundaries
2. Import from module root: `import { X } from '@/modules/lead-engine'`
3. Never import internals: `import { X } from '@/modules/lead-engine/api/...'` ❌
4. Start with module README.md for context

### Database Schema

Tables in `packages/db/src/schema/tables/`:
- **Multi-tenant**: All tables have `client_id` for isolation
- **Core tables**: campaigns, contacts, companies, campaign_contacts
- **Relations**: Defined in `packages/db/src/schema/relations.ts`

### Authentication & Multi-tenancy

```typescript
// Multi-tenant pattern - always filter by client_id
const { data } = await supabase
  .from('campaigns')
  .select('*')
  .eq('client_id', clientId);  // Required for all queries
```

## Module-Specific Patterns

### Working with Lead Engine

```typescript
// API Layer - Database queries
// File: modules/lead-engine/api/campaigns.api.ts
export const campaignsAPI = {
  async list(clientId: string) {
    return supabase.from('campaigns').select('*').eq('client_id', clientId);
  }
};

// Service Layer - Business logic
// File: modules/lead-engine/services/campaign.service.ts
import { campaignsAPI } from '../api';
export class CampaignService {
  async getCampaigns(clientId: string) {
    const campaigns = await campaignsAPI.list(clientId);
    // Business logic here
    return campaigns;
  }
}
```

### UI Components

```typescript
// Always use design system components
import { Button, Card } from '@newbuildrs/ui';
import '@newbuildrs/ui/globals.css';  // Required

// Use semantic color tokens
<div className="bg-background text-foreground">  // ✅
<div className="bg-white text-black">           // ❌
```

## Critical Patterns

### N8N Webhook Integration
- Webhook URL in `.env`: `VITE_N8N_WEBHOOK_URL`
- Use webhook-proxy Edge Function for CORS
- Campaign activation triggers webhook to N8N

### File Naming Conventions
- `*.api.ts` - Database query layer
- `*.service.ts` - Business logic
- `*.page.tsx` - Route components  
- `*.types.ts` - TypeScript definitions
- `use-*.ts` - React hooks

### Environment Variables
```bash
# Required for development
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_N8N_WEBHOOK_URL=https://buildrs.app.n8n.cloud/webhook/...
```

## Performance Optimization

### For AI Assistants
- **Module scope**: Work within single module directory
- **Use READMEs**: Each module has comprehensive docs
- **Follow patterns**: Copy existing code patterns
- **Small commits**: Make incremental changes
- **Test locally**: Run `pnpm dev` to verify changes

### Database Queries
- Use indexes: Check `packages/db/src/schema/tables/contacts.ts` for examples
- Batch operations when possible
- Use Supabase RLS policies for security

## Review Protocol

Na elke wijziging schrijf een kort verslag van wat je hebt veranderd voor review.

## Common Tasks

### Add new field to campaign
1. Update schema: `packages/db/src/schema/tables/campaigns.ts`
2. Generate migration: `pnpm db:generate`
3. Apply migration: `pnpm db:migrate`
4. Update types: `modules/lead-engine/types/campaign.types.ts`
5. Update API: `modules/lead-engine/api/campaigns.api.ts`

### Create new module
1. Copy structure from lead-engine
2. Create README.md with module docs
3. Define public API in index.ts
4. Follow naming conventions

### Deploy Edge Function
```bash
cd supabase/functions
supabase functions deploy webhook-proxy
```

## Constraints
- No raw SQL - use Drizzle ORM or Supabase client
- No hardcoded colors - use Tailwind tokens
- No direct module internals imports
- Always filter by client_id for multi-tenancy
- Keep modules self-contained