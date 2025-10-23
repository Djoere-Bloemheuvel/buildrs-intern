# Legacy SQL Files - ARCHIVED

**⚠️ WARNING: These files are ARCHIVED and should NOT be used.**

This directory contains SQL files that were moved from the project root during architectural cleanup. These files represent historical implementations and debugging scripts that are no longer canonical.

## File Categories

### Available Leads Implementations (Multiple Sources - Non-Canonical)
- `available_leads_production_ready.sql`
- `available_leads_current_schema.sql` 
- `available_leads_multi_tenant_upgrade.sql`

### Contact System RPC Functions (Superseded)
- `contacts_system_rpc_functions.sql`

### User/Auth Management Scripts (Historical)
- `supabase_setup.sql`
- `supabase_fix.sql`
- `supabase_reset.sql`
- Various user/profile fix scripts

### Development/Debug Scripts
- Various debugging and testing files

## ⚠️ DO NOT USE THESE FILES

**Use instead:**
- ✅ `packages/db/migrations/` for all canonical schema changes
- ✅ `packages/db/src/schema/` for table definitions
- ✅ Proper migration workflow via `pnpm db:generate` and `pnpm db:migrate`

## Why These Files Were Archived

1. **Multiple Sources of Truth**: Multiple implementations of the same functionality
2. **Schema Drift**: SQL files not synchronized with Drizzle schema
3. **Manual Execution Risk**: Direct SQL execution bypasses migration tracking
4. **Development Noise**: Ad-hoc debugging scripts mixed with production logic

## Historical Reference Only

These files are kept for historical reference and to understand past implementation decisions. For any new database changes, use the proper migration system.