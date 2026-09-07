import {
  pgTable,
  text,
  boolean,
  real,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { listingsTable } from "./listings";

export const messageContentTypeEnum = pgEnum("message_content_type", [
  "text",
  "image",
  "offer",
]);

export const conversationsTable = pgTable("conversations", {
  id: text("id").primaryKey(),
  listingId: text("listing_id").references(() => listingsTable.id, {
    onDelete: "set null",
  }),
  buyerId: text("buyer_id")
    .notNull()
    .references(() => usersTable.id),
  sellerId: text("seller_id")
    .notNull()
    .references(() => usersTable.id),
  lastMessageAt: timestamp("last_message_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const messagesTable = pgTable("messages", {
  id: text("id").primaryKey(),
  content: text("content").notNull(),
  contentType: messageContentTypeEnum("content_type").notNull().default("text"),
  offerAmount: real("offer_amount"),
  isRead: boolean("is_read").notNull().default(false),
  conversationId: text("conversation_id")
    .notNull()
    .references(() => conversationsTable.id, { onDelete: "cascade" }),
  senderId: text("sender_id")
    .notNull()
    .references(() => usersTable.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertConversationSchema = createInsertSchema(
  conversationsTable,
).omit({ createdAt: true, updatedAt: true });
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversationsTable.$inferSelect;

export const insertMessageSchema = createInsertSchema(messagesTable).omit({
  createdAt: true,
});
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messagesTable.$inferSelect;
