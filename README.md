# NewBuildrs Monorepo

A modern full-stack monorepo built with TypeScript, featuring a modular architecture designed for scalable business applications.

## 🏗️ Architecture

### Monorepo Structure

```
newbuildrs/
├── apps/
│   ├── frontend/          # React + Vite frontend app
│   └── backend/           # Express.js API server (planned)
├── packages/
│   ├── db/               # Drizzle ORM + Neon database
│   ├── types/            # Shared TypeScript interfaces
│   ├── ui/               # Design system with Tailwind + shadcn/ui
│   └── utils/            # Shared utilities (auth, validation, logging)
└── package.json          # Root workspace configuration
```

### Tech Stack

- **Frontend**: React 19 + Vite + TypeScript
- **Styling**: TailwindCSS with custom design system
- **UI Components**: shadcn/ui with Radix primitives
- **Authentication**: Clerk (configured, keys needed)
- **Payments**: Polar (planned)
- **Database**: Neon + Drizzle ORM (planned)
- **Backend**: Express.js
- **Package Manager**: pnpm workspaces
- **Deployment**: Ready for modern hosting platforms

## 🎨 Design System

### Custom Color Palette

The design system features custom dark mode backgrounds:
- **Dark Background**: `#101012` (--background)
- **Dark Foreground**: `#0A0A0B` (--foreground)
- **Light Mode**: Standard neutral colors (gray, zinc, slate)

### Theme Features

- ✅ **Class-based dark mode** (`darkMode: "class"`)
- ✅ **CSS variables** for consistent theming
- ✅ **ThemeToggle component** with localStorage persistence
- ✅ **System theme detection** support
- ✅ **Responsive design** (mobile-first approach)

### Available Components

All components are fully typed and accessibility-focused:

- `Button` - Multiple variants (default, outline, ghost, etc.)
- `Card` - Content containers with header/footer
- `Input` - Form inputs with focus states
- `Navbar` - Top navigation with menu toggle
- `Sidebar` - Collapsible side navigation
- `ThemeToggle` - Light/dark/system theme switcher
- `DropdownMenu` - Context menus and dropdowns

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ (recommended: use `.nvmrc`)
- pnpm 9+ (`npm install -g pnpm`)

### Installation

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd NewBuildrs
   pnpm install
   ```

2. **Environment setup:**
   ```bash
   cp .env.example .env
   # Add your Clerk publishable key:
   # VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
   ```

3. **Development:**
   ```bash
   # Start both frontend and backend (when backend is ready)
   pnpm dev
   
   # Or start frontend only
   pnpm --filter @newbuildrs/frontend dev
   ```

### Available Scripts

```bash
# Development
pnpm dev                    # Start all apps concurrently
pnpm --filter frontend dev  # Frontend only

# Building
pnpm build                  # Build all packages
pnpm -r build              # Recursive build

# Code Quality
pnpm lint                   # Lint all packages
pnpm typecheck             # Type checking
pnpm fmt                   # Check formatting
pnpm fmt:write             # Fix formatting
```

## 📱 Module Architecture

### Business Modules

The frontend is organized into business modules for scalability:

```
src/modules/
├── lead-engine/           # Lead management system
│   ├── pages/            # Page components
│   ├── components/       # Module-specific UI
│   ├── services/         # API calls & data
│   └── hooks/            # React hooks
└── marketing-engine/      # Marketing automation (placeholder)
    ├── pages/
    ├── components/
    ├── services/
    └── hooks/
```

### Adding New Modules

1. Create module directory: `src/modules/your-module/`
2. Add the standard subfolders: `pages/`, `components/`, `services/`, `hooks/`
3. Export your main page component
4. Add route to `App.tsx`

## 🔧 Package Development

### UI Package (`@newbuildrs/ui`)

The design system package exports reusable components:

```typescript
import { Button, Card, ThemeProvider } from '@newbuildrs/ui';
import '@newbuildrs/ui/globals.css';
```

### Adding New Components

1. Create component in `packages/ui/src/components/`
2. Follow existing patterns (forwardRef, variants, etc.)
3. Export from `packages/ui/src/index.ts`
4. Update TypeScript paths if needed

### Tailwind Configuration

The UI package includes a shared Tailwind config:

```javascript
// Import in your app's tailwind.config.js
module.exports = {
  presets: [require('@newbuildrs/ui/tailwind.config')],
  // ... your overrides
}
```

## 🚀 Deployment

### Frontend (Vite)

Ready for deployment on:
- **Vercel**: Zero-config deployment
- **Netlify**: Add build command `pnpm build`
- **Cloudflare Pages**: Works out of the box

### Environment Variables

Required for production:
```bash
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
```

## 🔜 Roadmap

### Backend API
- [x] Express.js server setup
- [x] Clerk JWT authentication middleware (basic)
- [x] Polar webhook endpoint (signature placeholder)
- [ ] API routes for Lead Engine

### Database
- [x] Drizzle ORM schema definition (users, clients, contacts, companies, payments)
- [x] Drizzle config + migrations folder
- [ ] Neon DATABASE_URL + running migrations
- [ ] Seed data scripts

### Lead Engine Features
- [ ] Contact management CRUD
- [ ] Company profiles
- [ ] Lead scoring system
- [ ] Activity timeline

### Marketing Engine
- [ ] Email campaign builder
- [ ] Audience segmentation
- [ ] Analytics dashboard
- [ ] A/B testing framework

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

This is a private monorepo. For questions or suggestions, please contact the development team.

---

**Built with ❤️ using modern web technologies**
