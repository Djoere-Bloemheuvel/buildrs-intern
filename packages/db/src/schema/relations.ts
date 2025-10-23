import { relations } from 'drizzle-orm';
import { 
  users, 
  clients,
  companies, 
  contacts,
  contactActivities,
  payments, 
  campaigns, 
  campaignContacts, 
  propositions, 
  communications,
  pipelines,
  pipelineStages,
  deals,
  subscriptionPlans,
  planFeatures,
  clientSubscriptions,
  subscriptionHistory,
  billingEvents,
  creditAllocations,
  usageMetrics,
  usageLimits,
  overageCharges,
  smartConversion,
  smartConversionDailyClaims,
  creditLedger,
  clientCreditBalances,
  userClients,
  taxonomy,
  segments
} from './index';

// Users relations
export const usersRelations = relations(users, ({ many, one }) => ({
  clients: many(clients),
  userClients: many(userClients),
  activeClient: one(clients, {
    fields: [users.activeClientId],
    references: [clients.id],
  }),
}));

// Clients relations
export const clientsRelations = relations(clients, ({ one, many }) => ({
  ownerUser: one(users, {
    fields: [clients.ownerUserId],
    references: [users.id],
  }),
  companies: many(companies),
  contacts: many(contacts),
  payments: many(payments),
  campaigns: many(campaigns),
  propositions: many(propositions),
  communications: many(communications),
  pipelines: many(pipelines),
  subscriptions: many(clientSubscriptions),
  subscriptionHistory: many(subscriptionHistory),
  billingEvents: many(billingEvents),
  creditAllocations: many(creditAllocations),
  usageMetrics: many(usageMetrics),
  usageLimits: many(usageLimits),
  overageCharges: many(overageCharges),
  smartConversions: many(smartConversion),
  creditLedger: many(creditLedger),
  creditBalances: one(clientCreditBalances),
  userClients: many(userClients),
  segments: many(segments),
}));

// Companies relations
export const companiesRelations = relations(companies, ({ one, many }) => ({
  client: one(clients, {
    fields: [companies.clientId],
    references: [clients.id],
  }),
  contacts: many(contacts),
  deals: many(deals),
}));

// Contacts relations
export const contactsRelations = relations(contacts, ({ one, many }) => ({
  company: one(companies, {
    fields: [contacts.companyId],
    references: [companies.id],
  }),
  client: one(clients, {
    fields: [contacts.clientId],
    references: [clients.id],
  }),
  campaignContacts: many(campaignContacts),
  communications: many(communications),
  deals: many(deals),
  activities: many(contactActivities),
}));

// Contact Activities relations
export const contactActivitiesRelations = relations(contactActivities, ({ one }) => ({
  contact: one(contacts, {
    fields: [contactActivities.contactId],
    references: [contacts.id],
  }),
  client: one(clients, {
    fields: [contactActivities.clientId],
    references: [clients.id],
  }),
  user: one(users, {
    fields: [contactActivities.userId],
    references: [users.id],
  }),
}));

// Payments relations
export const paymentsRelations = relations(payments, ({ one }) => ({
  client: one(clients, {
    fields: [payments.clientId],
    references: [clients.id],
  }),
}));

// Campaigns relations
export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  client: one(clients, {
    fields: [campaigns.clientId],
    references: [clients.id],
  }),
  campaignContacts: many(campaignContacts),
  communications: many(communications),
}));

// Campaign Contacts relations
export const campaignContactsRelations = relations(campaignContacts, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [campaignContacts.campaignId],
    references: [campaigns.id],
  }),
  contact: one(contacts, {
    fields: [campaignContacts.contactId],
    references: [contacts.id],
  }),
}));

// Propositions relations
export const propositionsRelations = relations(propositions, ({ one }) => ({
  client: one(clients, {
    fields: [propositions.clientId],
    references: [clients.id],
  }),
}));

// Communications relations
export const communicationsRelations = relations(communications, ({ one }) => ({
  client: one(clients, {
    fields: [communications.clientId],
    references: [clients.id],
  }),
  contact: one(contacts, {
    fields: [communications.contactId],
    references: [contacts.id],
  }),
  campaign: one(campaigns, {
    fields: [communications.campaignId],
    references: [campaigns.id],
  }),
}));

// Pipelines relations
export const pipelinesRelations = relations(pipelines, ({ one, many }) => ({
  client: one(clients, {
    fields: [pipelines.clientId],
    references: [clients.id],
  }),
  stages: many(pipelineStages),
  deals: many(deals),
}));

// Pipeline Stages relations
export const pipelineStagesRelations = relations(pipelineStages, ({ one, many }) => ({
  pipeline: one(pipelines, {
    fields: [pipelineStages.pipelineId],
    references: [pipelines.id],
  }),
  deals: many(deals),
}));

// Deals relations
export const dealsRelations = relations(deals, ({ one }) => ({
  pipeline: one(pipelines, {
    fields: [deals.pipelineId],
    references: [pipelines.id],
  }),
  stage: one(pipelineStages, {
    fields: [deals.stageId],
    references: [pipelineStages.id],
  }),
  contact: one(contacts, {
    fields: [deals.contactId],
    references: [contacts.id],
  }),
  company: one(companies, {
    fields: [deals.companyId],
    references: [companies.id],
  }),
}));

// Subscription Plans relations
export const subscriptionPlansRelations = relations(subscriptionPlans, ({ many }) => ({
  features: many(planFeatures),
  subscriptions: many(clientSubscriptions),
}));

// Plan Features relations
export const planFeaturesRelations = relations(planFeatures, ({ one }) => ({
  plan: one(subscriptionPlans, {
    fields: [planFeatures.planId],
    references: [subscriptionPlans.id],
  }),
}));

// Client Subscriptions relations
export const clientSubscriptionsRelations = relations(clientSubscriptions, ({ one, many }) => ({
  client: one(clients, {
    fields: [clientSubscriptions.clientId],
    references: [clients.id],
  }),
  plan: one(subscriptionPlans, {
    fields: [clientSubscriptions.planId],
    references: [subscriptionPlans.id],
  }),
  history: many(subscriptionHistory),
  billingEvents: many(billingEvents),
  creditAllocations: many(creditAllocations),
  usageLimits: many(usageLimits),
  overageCharges: many(overageCharges),
}));

// Subscription History relations
export const subscriptionHistoryRelations = relations(subscriptionHistory, ({ one }) => ({
  client: one(clients, {
    fields: [subscriptionHistory.clientId],
    references: [clients.id],
  }),
  subscription: one(clientSubscriptions, {
    fields: [subscriptionHistory.subscriptionId],
    references: [clientSubscriptions.id],
  }),
  previousPlan: one(subscriptionPlans, {
    fields: [subscriptionHistory.previousPlanId],
    references: [subscriptionPlans.id],
  }),
  newPlan: one(subscriptionPlans, {
    fields: [subscriptionHistory.newPlanId],
    references: [subscriptionPlans.id],
  }),
}));

// Billing Events relations
export const billingEventsRelations = relations(billingEvents, ({ one }) => ({
  client: one(clients, {
    fields: [billingEvents.clientId],
    references: [clients.id],
  }),
  subscription: one(clientSubscriptions, {
    fields: [billingEvents.subscriptionId],
    references: [clientSubscriptions.id],
  }),
}));

// Credit Allocations relations
export const creditAllocationsRelations = relations(creditAllocations, ({ one }) => ({
  client: one(clients, {
    fields: [creditAllocations.clientId],
    references: [clients.id],
  }),
  subscription: one(clientSubscriptions, {
    fields: [creditAllocations.subscriptionId],
    references: [clientSubscriptions.id],
  }),
}));

// Usage Metrics relations
export const usageMetricsRelations = relations(usageMetrics, ({ one }) => ({
  client: one(clients, {
    fields: [usageMetrics.clientId],
    references: [clients.id],
  }),
}));

// Usage Limits relations
export const usageLimitsRelations = relations(usageLimits, ({ one }) => ({
  client: one(clients, {
    fields: [usageLimits.clientId],
    references: [clients.id],
  }),
  subscription: one(clientSubscriptions, {
    fields: [usageLimits.subscriptionId],
    references: [clientSubscriptions.id],
  }),
}));

// Overage Charges relations
export const overageChargesRelations = relations(overageCharges, ({ one }) => ({
  client: one(clients, {
    fields: [overageCharges.clientId],
    references: [clients.id],
  }),
  subscription: one(clientSubscriptions, {
    fields: [overageCharges.subscriptionId],
    references: [clientSubscriptions.id],
  }),
}));

// Smart Conversion relations
export const smartConversionRelations = relations(smartConversion, ({ one, many }) => ({
  client: one(clients, {
    fields: [smartConversion.clientId],
    references: [clients.id],
  }),
  dailyClaims: many(smartConversionDailyClaims),
}));

// Smart Conversion Daily Claims relations
export const smartConversionDailyClaimsRelations = relations(smartConversionDailyClaims, ({ one }) => ({
  smartConversion: one(smartConversion, {
    fields: [smartConversionDailyClaims.smartConversionId],
    references: [smartConversion.id],
  }),
}));

// Credit Ledger relations
export const creditLedgerRelations = relations(creditLedger, ({ one }) => ({
  client: one(clients, {
    fields: [creditLedger.clientId],
    references: [clients.id],
  }),
}));

// Client Credit Balances relations
export const clientCreditBalancesRelations = relations(clientCreditBalances, ({ one }) => ({
  client: one(clients, {
    fields: [clientCreditBalances.clientId],
    references: [clients.id],
  }),
}));

// User Clients relations
export const userClientsRelations = relations(userClients, ({ one }) => ({
  user: one(users, {
    fields: [userClients.userId],
    references: [users.id],
  }),
  client: one(clients, {
    fields: [userClients.clientId],
    references: [clients.id],
  }),
}));

// Taxonomy relations
export const taxonomyRelations = relations(taxonomy, ({ one, many }) => ({
  parent: one(taxonomy, {
    fields: [taxonomy.parentId],
    references: [taxonomy.id],
  }),
  children: many(taxonomy),
}));

// Segments relations
export const segmentsRelations = relations(segments, ({ one }) => ({
  client: one(clients, {
    fields: [segments.clientId],
    references: [clients.id],
  }),
}));