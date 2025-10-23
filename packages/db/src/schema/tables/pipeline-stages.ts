import { pgTable, text, timestamp, uuid, integer, unique, index, numeric } from 'drizzle-orm/pg-core';
import { pipelines } from './pipelines';

export const pipelineStages = pgTable('pipeline_stages', {
  id: uuid('id').primaryKey().defaultRandom(),
  pipelineId: uuid('pipeline_id').references(() => pipelines.id, { onDelete: 'cascade' }).notNull(),
  name: text('name').notNull(),
  orderIndex: integer('order_index').notNull(),
  color: text('color'),
  closePercentage: numeric('close_percentage').default('0'),
  stageType: text('stage_type').default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Unique constraint - één orderIndex per pipeline (geen duplicate volgorde)
  uniquePipelineOrderIndex: unique('unique_pipeline_order_index').on(table.pipelineId, table.orderIndex),
  // Index voor performance op pipeline queries (stages ophalen voor pipeline)
  pipelineIdIndex: index('pipeline_stages_pipeline_id_idx').on(table.pipelineId),
  // Index voor ordering queries
  pipelineOrderIndex: index('pipeline_stages_pipeline_order_idx').on(table.pipelineId, table.orderIndex),
}));