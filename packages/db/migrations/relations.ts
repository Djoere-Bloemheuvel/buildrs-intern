import { relations } from "drizzle-orm/relations";
import { clients, contacts, campaigns, communications } from "./schema";

export const contactsRelations = relations(contacts, ({one, many}) => ({
	client: one(clients, {
		fields: [contacts.clientId],
		references: [clients.id]
	}),
	communications: many(communications),
}));

export const clientsRelations = relations(clients, ({many}) => ({
	contacts: many(contacts),
	campaigns: many(campaigns),
}));

export const campaignsRelations = relations(campaigns, ({one}) => ({
	client: one(clients, {
		fields: [campaigns.clientId],
		references: [clients.id]
	}),
}));

export const communicationsRelations = relations(communications, ({one}) => ({
	contact: one(contacts, {
		fields: [communications.contactId],
		references: [contacts.id]
	}),
}));