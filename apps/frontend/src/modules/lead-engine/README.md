# 🚀 Lead Engine Module

## Quick Start for AI Assistants

This module handles all email campaign functionality. When working on Lead Engine features, you only need to work within this directory.

### Module Structure
```
lead-engine/
├── api/            # Database queries (Supabase)
├── services/       # Business logic orchestration  
├── hooks/          # React hooks for UI state
├── components/     # Reusable UI components
├── pages/          # Route components
├── types/          # TypeScript definitions
└── utils/          # Helper functions
```

## 🎯 Public API

**Import from module root only:**
```typescript
import { 
  LeadEnginePage,      // Main page component
  CampaignEditor,      // Campaign editor page
  useCampaigns,        // Campaigns hook
  type Campaign        // Campaign type
} from '@/modules/lead-engine';
```

**Never import internals directly:**
```typescript
// ❌ WRONG - Don't do this
import { campaignsAPI } from '@/modules/lead-engine/api/campaigns.api';

// ✅ CORRECT - Use public exports
import { useCampaigns } from '@/modules/lead-engine';
```

## 📋 Common Tasks

### 1. Add a new campaign field

**Step 1:** Update types
```typescript
// types/index.ts
export interface Campaign {
  // ... existing fields
  myNewField?: string; // Add your field
}
```

**Step 2:** Update API layer
```typescript
// api/campaigns.api.ts
async list(clientId: string) {
  return supabase
    .from('campaigns')
    .select('*, my_new_field') // Include field
}
```

**Step 3:** Update UI component
```typescript
// components/campaigns-table/campaigns-table.tsx
<td>{campaign.myNewField}</td>
```

### 2. Add a new API endpoint

**Step 1:** Add to API layer
```typescript
// api/campaigns.api.ts
export const campaignsAPI = {
  // ... existing methods
  
  async myNewMethod(id: string) {
    return supabase
      .from('campaigns')
      .select('*')
      .eq('id', id);
  }
};
```

**Step 2:** Use in service
```typescript
// services/campaign.service.ts
import { campaignsAPI } from '../api';

export class CampaignService {
  async doSomething(id: string) {
    const result = await campaignsAPI.myNewMethod(id);
    // Business logic here
    return result;
  }
}
```

### 3. Create a new component

**Step 1:** Create component file
```typescript
// components/my-component/my-component.tsx
export function MyComponent({ data }: Props) {
  return <div>{data}</div>;
}
```

**Step 2:** Add types
```typescript
// components/my-component/my-component.types.ts
export interface MyComponentProps {
  data: string;
}
```

**Step 3:** Export from index
```typescript
// components/my-component/index.ts
export { MyComponent } from './my-component';
export type { MyComponentProps } from './my-component.types';
```

## 🔌 Integration Points

### With N8N/Instantly
- **Webhook URL:** Set in `.env` as `VITE_N8N_WEBHOOK_URL`
- **Accept & Start:** Triggers webhook to N8N
- **Status Updates:** Campaign status → N8N workflow

### With Database
- **Tables Used:**
  - `campaigns` - Campaign definitions
  - `campaign_contacts` - Campaign-contact relationships
  - `contacts` - Lead/contact data
  - `companies` - Company information

### With Auth
- **Client ID:** From TenantContext
- **User Session:** From AuthContext

## 🧪 Testing

### Unit Tests
```bash
# Run tests for this module
npm test -- lead-engine
```

### Mock Data
```typescript
// Use mock service for testing
import { MockCampaignService } from './services/campaign.service.mock';
```

## 📁 File Naming Conventions

- `*.api.ts` - API layer (database queries)
- `*.service.ts` - Business logic services
- `*.page.tsx` - Route components
- `*.types.ts` - TypeScript definitions
- `use-*.ts` - React hooks
- `*.test.ts` - Test files

## 🔒 Security Notes

1. **Always filter by client_id** - Multi-tenant isolation
2. **Validate inputs** - Use validators in utils/
3. **Check permissions** - Verify user can access campaign
4. **Sanitize webhook data** - Never trust external input

## 🚨 Common Issues

### "Cannot find module '@/modules/lead-engine'"
**Solution:** Check tsconfig paths configuration

### "Unauthorized" errors  
**Solution:** Ensure client_id is passed to all API calls

### Webhook not triggering
**Solution:** Check VITE_N8N_WEBHOOK_URL in .env

## 📚 Related Documentation

- [Main README](/README.md)
- [Database Schema](/packages/db/README.md)
- [API Documentation](/docs/api.md)

## 👥 Module Owner

**Lead Engine Team**
- Primary: Lead Generation Squad
- Backup: Platform Team

---

**AI Tip:** When adding features to Lead Engine, start by reading this README and the `types/index.ts` file to understand the data model. Then follow the patterns shown in existing files.