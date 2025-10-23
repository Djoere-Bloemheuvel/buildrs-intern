# Missing Canonical RPC Functions

**⚠️ CRITICAL: Required RPC functions are missing from canonical migrations**

## Frontend Dependencies

The frontend (`apps/frontend/src/modules/database/hooks/use-database-filters.ts`) calls these RPC functions:

1. **`get_available_leads`** - Retrieves filtered lead data
2. **`count_available_leads`** - Counts total filtered leads

## Current State

- ❌ These functions are NOT in canonical migrations
- ⚠️ Legacy implementations exist in `sql/legacy/` but are non-canonical
- 🚨 **This causes data fetching errors in the frontend**

## Required Action

A new migration must be created that includes:

1. **`available_leads` view** - Canonical view definition based on current schema
2. **RPC functions** - Both `get_available_leads` and `count_available_leads`
3. **RLS policies** - Proper Row Level Security for multi-tenant access

## Legacy Reference Files

For implementation reference (but NOT to be used directly):
- `sql/legacy/available_leads_production_ready.sql`
- `sql/legacy/available_leads_current_schema.sql`
- `sql/legacy/available_leads_multi_tenant_upgrade.sql`

## Next Steps

1. Create new migration: `pnpm db:generate`
2. Implement canonical RPC functions in migration file
3. Test with frontend functionality
4. Apply migration: `pnpm db:migrate`

**Until this is fixed, the database page in the frontend will not work correctly.**