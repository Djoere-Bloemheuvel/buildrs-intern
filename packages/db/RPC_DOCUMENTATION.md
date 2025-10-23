# Database RPC Documentation

## Single RPC: available_leads_list

This is the **ONLY** RPC function for fetching available leads. It replaces all previous variants (`get_available_leads`, `count_available_leads`, etc.).

### Fixed Sort Order

The RPC has a **fixed priority ordering** that cannot be changed:

1. **conversions ASC** - Leads with lowest conversions first (most valuable)
2. **verified DESC** - Verified leads get priority
3. **created_at DESC** - Newest leads when other factors are equal

This ensures consistent ordering across all interfaces (frontend, Smart Conversion, n8n).

### Function Signature

```sql
available_leads_list(
  target_client_id UUID,
  q TEXT DEFAULT NULL,                    -- Free search query
  function_groups TEXT[] DEFAULT NULL,    -- Exact match filters
  industries TEXT[] DEFAULT NULL,
  sub_industries TEXT[] DEFAULT NULL,
  locations TEXT[] DEFAULT NULL,
  market_segments TEXT[] DEFAULT NULL,
  business_models TEXT[] DEFAULT NULL,
  company_size_min INTEGER DEFAULT NULL,  -- Range filters
  company_size_max INTEGER DEFAULT NULL,
  page INTEGER DEFAULT 1,                 -- Pagination
  page_size INTEGER DEFAULT 25
)
```

### Return Format

Returns both data and metadata in one call:

```sql
RETURNS TABLE(
  -- Lead data
  lead_id UUID,
  company_id UUID,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  job_title TEXT,
  function_group TEXT,
  verified BOOLEAN,
  conversions INTEGER,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  -- Company data  
  company_name TEXT,
  company_domain TEXT,
  company_size INTEGER,
  industry TEXT,
  sub_industry TEXT,
  location TEXT,
  market_segment TEXT,
  business_model TEXT,
  -- Metadata
  total_count BIGINT  -- Same value in all rows
)
```

### Usage Examples

#### Frontend (TypeScript)
```typescript
import { buildAvailableLeadsListParams } from '../utils/rpc-helpers';

const params = buildAvailableLeadsListParams(filters, clientId, searchQuery, page, pageSize);
const { data, error } = await supabase.rpc('available_leads_list', params);

// Get total from first row
const total = data.length > 0 ? data[0].total_count : 0;
```

#### n8n (HTTP Request Node)
```json
{
  "method": "POST",
  "url": "{SUPABASE_URL}/rest/v1/rpc/available_leads_list",
  "headers": {
    "apikey": "{SUPABASE_SERVICE_ROLE_KEY}",
    "Authorization": "Bearer {SUPABASE_SERVICE_ROLE_KEY}",
    "Content-Type": "application/json"
  },
  "body": {
    "target_client_id": "uuid-here",
    "function_groups": ["CEO", "CTO"],
    "industries": ["Technology"],
    "page": 1,
    "page_size": 100
  }
}
```

### Filter Behavior

- **Free search (`q`)**: Fuzzy search on first_name, last_name, company_name using ILIKE
- **Named filters**: Exact matches using `= ANY(array)` 
- **Company size**: Range filters using `>=` and `<=`
- **NULL arrays**: Treated as "no filter" (all values allowed)

### Important Rules

1. **DO NOT** create alternative RPC functions for leads
2. **DO NOT** add sort parameters - order is fixed
3. **Always** use the helper function `buildAvailableLeadsListParams()` 
4. **Single call** replaces separate data + count queries

### Legacy Files

Old RPC definitions have been moved to `packages/db/sql/legacy/`. These should not be used:

- `get_available_leads` ❌
- `count_available_leads` ❌  
- Various SQL files in root directory ❌

### Migration History

- `0018_single_rpc_available_leads_list.sql` - **Current canonical version** ✅
- `0016_available_leads_rpc_functions.sql.disabled` - Old version
- `0017_fix_available_leads_rpc_final.sql.disabled` - Old version

Only use the 0018 migration for the current RPC definition.