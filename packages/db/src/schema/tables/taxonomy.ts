import { pgTable, text, uuid, timestamp, index } from 'drizzle-orm/pg-core';

export const taxonomy = pgTable('taxonomy', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  parentId: uuid('parent_id').references(() => taxonomy.id),
  type: text('type', { enum: ['industry', 'sub_industry'] }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => {
  return {
    // Performance indexes
    slugIndex: index('idx_taxonomy_slug').on(table.slug),
    parentIdIndex: index('idx_taxonomy_parent_id').on(table.parentId),
    typeIndex: index('idx_taxonomy_type').on(table.type),
    // Composite index for parent-child queries
    parentTypeIndex: index('idx_taxonomy_parent_type').on(table.parentId, table.type),
  };
});