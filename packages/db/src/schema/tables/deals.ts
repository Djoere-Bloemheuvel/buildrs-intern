import { pgTable, text, timestamp, uuid, numeric, index } from 'drizzle-orm/pg-core';
import { pipelines } from './pipelines';
import { pipelineStages } from './pipeline-stages';
import { contacts } from './contacts';
import { companies } from './companies';
import { clients } from './clients';

export const deals = pgTable('deals', {
  id: uuid('id').primaryKey().defaultRandom(),
  pipelineId: uuid('pipeline_id').references(() => pipelines.id).notNull(),
  stageId: uuid('stage_id').references(() => pipelineStages.id).notNull(),
  contactId: uuid('contact_id').references(() => contacts.id),
  companyId: uuid('company_id').references(() => companies.id),
  clientId: uuid('client_id').references(() => clients.id).notNull(),
  title: text('title').notNull(),
  value: numeric('value'),
  probability: numeric('probability'),
  expectedCloseDate: timestamp('expected_close_date', { withTimezone: true }),
  ownerUserId: text('owner_user_id'),
  labels: text('labels').array(),
  nextStep: text('next_step'),
  status: text('status').default('open').notNull(),
  lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).defaultNow().notNull(),
  stageEnteredAt: timestamp('stage_entered_at', { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Performance indexes for common queries
  clientPipelineIndex: index('idx_deals_client_pipeline').on(table.clientId, table.pipelineId),
  clientStageIndex: index('idx_deals_client_stage').on(table.clientId, table.stageId),
  clientStatusIndex: index('idx_deals_client_status').on(table.clientId, table.status),
  clientOwnerIndex: index('idx_deals_client_owner').on(table.clientId, table.ownerUserId),
  pipelineStageIndex: index('idx_deals_pipeline_stage').on(table.pipelineId, table.stageId),
  stageOrderIndex: index('idx_deals_stage_created').on(table.stageId, table.createdAt),
}));