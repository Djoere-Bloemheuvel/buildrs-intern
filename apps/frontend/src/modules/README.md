# 🎯 Modules Architecture

## AI Navigation Guide

This directory contains all business modules. Each module is **completely self-contained** and has its own README.

## 📁 Module Structure

```
modules/
├── _shared/              # Shared utilities (underscore = special)
│   ├── supabase/        # Database client configuration
│   ├── types/           # Shared TypeScript types  
│   └── utils/           # Shared utility functions
│
├── lead-engine/         # ✅ ACTIVE - Email campaigns & lead generation
├── marketing-engine/    # 🚧 PLACEHOLDER - Advanced marketing features
├── sales-engine/        # Existing CRM & deals management
├── database/            # Existing lead database & filtering
├── automations/         # Existing N8N automations
└── propositions/        # Existing business proposals
```

## 🤖 AI Best Practices

### 1. **Start with the module README**
Each module has a README.md that explains:
- What the module does
- How to use it
- Common tasks with examples
- File naming conventions

### 2. **Use module boundaries**
```typescript
// ✅ CORRECT - Import from module root
import { LeadEnginePage } from '@/modules/lead-engine';

// ❌ WRONG - Never reach into module internals
import { campaignsAPI } from '@/modules/lead-engine/api/campaigns.api';
```

### 3. **Follow the pattern**
All modules follow the same structure:
- `api/` - Database operations
- `services/` - Business logic
- `hooks/` - React hooks
- `components/` - UI components
- `pages/` - Route components
- `types/` - TypeScript types
- `utils/` - Helper functions

### 4. **Check module.config.ts**
Each module has a config file that shows:
- Dependencies
- Database tables used
- API endpoints
- Feature flags

## 🚀 Active Modules

### Lead Engine
**Status**: ✅ Production Ready  
**Path**: `/modules/lead-engine`  
**Purpose**: Email campaign management and lead generation  
[📖 Documentation](./lead-engine/README.md)

### Marketing Engine  
**Status**: 🚧 Placeholder  
**Path**: `/modules/marketing-engine`  
**Purpose**: Advanced marketing automation (coming soon)  
[📖 Documentation](./marketing-engine/README.md)

### Sales Engine
**Status**: ✅ Active  
**Path**: `/modules/sales-engine`  
**Purpose**: CRM, deals, and pipeline management

### Database Module
**Status**: ✅ Active  
**Path**: `/modules/database`  
**Purpose**: Lead database and advanced filtering

### Automations
**Status**: ✅ Active  
**Path**: `/modules/automations`  
**Purpose**: N8N workflow integrations

### Propositions
**Status**: ✅ Active  
**Path**: `/modules/propositions`  
**Purpose**: Business proposal management

## 📋 Module Development Checklist

When creating a new module:

- [ ] Create directory structure (api, services, hooks, etc.)
- [ ] Add comprehensive README.md
- [ ] Create module.config.ts with metadata
- [ ] Define public API in index.ts
- [ ] Add types in types/ folder
- [ ] Create at least one page component
- [ ] Document common tasks in README
- [ ] Add to this main README

## 🔧 Shared Resources

The `_shared` folder contains resources used by multiple modules:

- **supabase/client.ts** - Configured Supabase client
- **types/common.ts** - Common types used everywhere
- **utils/validators.ts** - Shared validation functions

## 💡 Tips for AI Assistants

1. **Always start by reading the module's README**
2. **Use the module's public API (index.ts exports)**
3. **Follow existing patterns in the module**
4. **Keep changes within module boundaries**
5. **Update README when adding new features**
6. **Use descriptive file names (.api.ts, .service.ts, .page.tsx)**
7. **Add JSDoc comments for complex functions**

---

**Remember**: Each module is a mini-application. Keep it self-contained, well-documented, and follow the established patterns!