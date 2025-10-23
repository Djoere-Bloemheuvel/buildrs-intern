import { pgTable, serial, text, timestamp, index, uuid, varchar, bigint, foreignKey, unique } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const drizzleMigrations = pgTable("drizzle_migrations", {
	id: serial().primaryKey().notNull(),
	hash: text().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const inboundLeads = pgTable("inbound_leads", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	email: varchar({ length: 255 }).notNull(),
	company: varchar({ length: 255 }),
	message: text(),
	source: varchar({ length: 255 }).notNull(),
	utmSource: varchar("utm_source", { length: 255 }),
	utmMedium: varchar("utm_medium", { length: 255 }),
	utmCampaign: varchar("utm_campaign", { length: 255 }),
	utmTerm: varchar("utm_term", { length: 255 }),
	utmContent: varchar("utm_content", { length: 255 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
}, (table) => [
	index("idx_leads_created_at").using("btree", table.createdAt.asc().nullsLast().op("timestamptz_ops")),
	index("idx_leads_email").using("btree", table.email.asc().nullsLast().op("text_ops")),
	index("idx_leads_source").using("btree", table.source.asc().nullsLast().op("text_ops")),
	index("idx_leads_utm_campaign").using("btree", table.utmCampaign.asc().nullsLast().op("text_ops")),
	index("idx_leads_utm_source").using("btree", table.utmSource.asc().nullsLast().op("text_ops")),
]);

export const linkedinContent = pgTable("linkedin_content", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	name: text(),
	idea: text(),
	content: text(),
	image: text(),
	status: text().default('draft'),
});

export const contacts = pgTable("contacts", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	firstName: varchar("first_name", { length: 255 }).notNull(),
	lastName: varchar("last_name", { length: 255 }).notNull(),
	email: varchar({ length: 255 }).notNull(),
	phone: varchar({ length: 50 }),
	position: varchar({ length: 255 }),
	clientId: uuid("client_id").notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.clientId],
			foreignColumns: [clients.id],
			name: "crm_contacts_client_id_crm_clients_id_fk"
		}).onDelete("cascade"),
	unique("crm_contacts_email_unique").on(table.email),
]);

export const campaigns = pgTable("campaigns", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	description: text(),
	status: varchar({ length: 50 }).default('draft').notNull(),
	clientId: uuid("client_id").notNull(),
	startDate: timestamp("start_date", { mode: 'string' }),
	endDate: timestamp("end_date", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.clientId],
			foreignColumns: [clients.id],
			name: "crm_campaigns_client_id_crm_clients_id_fk"
		}).onDelete("cascade"),
]);

export const communications = pgTable("communications", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	contactId: uuid("contact_id").notNull(),
	type: varchar({ length: 50 }).notNull(),
	channel: varchar({ length: 50 }),
	subject: varchar({ length: 500 }),
	content: text().notNull(),
	direction: varchar({ length: 20 }).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contacts.id],
			name: "crm_communications_contact_id_crm_contacts_id_fk"
		}).onDelete("cascade"),
]);

export const clients = pgTable("clients", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 255 }).notNull(),
	email: varchar({ length: 255 }),
	domain: varchar({ length: 255 }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("crm_clients_email_unique").on(table.email),
]);
