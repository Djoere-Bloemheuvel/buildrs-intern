# Database Migrations

Deze directory bevat **automatisch gegenereerde** database migraties via Drizzle Kit.

## ⚠️ BELANGRIJK: Niet handmatig bewerken

- **Alle `.sql` bestanden** in deze directory zijn gegenereerd door `pnpm db:generate`
- **De `meta/` directory** bevat migratiehistorie en snapshots
- **Handmatige wijzigingen worden overschreven** bij de volgende generatie

## 🔄 Workflow voor Schema Wijzigingen

### 1. Schema Bewerken
Bewerk de schema bestanden in de **bron** locaties:
```
packages/db/src/schema/tables/    ← Edit hier
packages/db/src/schema/relations.ts
```

### 2. Migratie Genereren
```bash
pnpm db:generate
```
Dit creëert automatisch:
- `00XX_description.sql` - De SQL migratie
- `meta/00XX_snapshot.json` - Schema snapshot
- Updates `meta/_journal.json` - Migratiehistorie

### 3. Migratie Toepassen
```bash
pnpm db:migrate
```

## 📁 Directory Structuur

```
migrations/
├── 0001_initial_schema.sql         ← Gegenereerde migratie
├── 0002_add_companies.sql          ← Gegenereerde migratie
├── 0012_location_normalization.sql ← Gegenereerde migratie
├── meta/
│   ├── _journal.json               ← Migratiehistorie
│   ├── 0001_snapshot.json          ← Schema snapshot
│   └── 0002_snapshot.json          ← Schema snapshot
└── README.md                       ← Deze documentatie
```

## 🎯 Schema Bronbestanden

Voor wijzigingen aan de database schema, bewerk deze **canonieke** bestanden:

### Tabellen
```
packages/db/src/schema/tables/
├── clients.ts              ← Client/tenant tabel
├── users.ts                ← User profielen
├── companies.ts            ← Company/bedrijven data
├── contacts.ts             ← Contact personen
├── campaigns.ts            ← Marketing campagnes
├── campaign_contacts.ts    ← Campagne-contact koppelingen
├── communications.ts       ← Communicatie logs
└── propositions.ts         ← Business proposities
```

### Relaties (Centralized)
```
packages/db/src/schema/relations.ts ← Alle foreign key relaties
```

### Database Client & Queries
```
packages/db/src/client.ts    ← Supabase client setup
packages/db/src/queries.ts   ← Typed query functies
packages/db/src/env.ts       ← Environment validatie
```

## 🚨 Troubleshooting

### Migratie Conflicten
Als je migratie conflicten hebt:
1. **Stop**: Bewerk nooit handmatig de `.sql` bestanden
2. **Revert**: Maak je schema wijzigingen ongedaan
3. **Regenerate**: Run `pnpm db:generate` opnieuw
4. **Apply**: Run `pnpm db:migrate`

### Schema Rollbacks
Voor rollbacks, gebruik Drizzle's ingebouwde tools:
```bash
# Bekijk migratiehistorie
pnpm db:studio

# Voor productie rollbacks, consulteer de Supabase dashboard
```

## 📋 Multi-tenant Setup

Alle business tabellen hebben:
- `client_id UUID NOT NULL` - Voor tenant isolatie
- Foreign key naar `clients(id)`
- RLS (Row Level Security) policies in Supabase

### Voorbeeld Schema Pattern
```sql
-- Gegenereerd patroon voor alle business tabellen
CREATE TABLE "campaigns" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP DEFAULT NOW(),
    FOREIGN KEY ("client_id") REFERENCES "clients"("id")
);

-- RLS policy (handmatig toegevoegd in Supabase)
ALTER TABLE "campaigns" ENABLE ROW LEVEL SECURITY;
```

---

**Voor ontwikkelaars**: Gebruik altijd de schema bronbestanden voor wijzigingen. Deze migraties zijn readonly outputs van het schema ontwerp proces.