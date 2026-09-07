import {
  pgTable,
  text,
  real,
  boolean,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { listingsTable } from "./listings";

export const transactionStatusEnum = pgEnum("transaction_status", [
  "PENDING",
  "PAYMENT_PENDING",
  "PAID_PENDING_CONFIRMATION",
  "AWAITING_SHIPMENT",
  "SHIPPED",
  "DELIVERED",
  "CONFIRMED",
  "COMPLETED",
  "DISPUTED",
  "REFUNDED",
  "CANCELLED",
]);

export const transactionsTable = pgTable("transactions", {
  id: text("id").primaryKey(),
  amount: real("amount").notNull(),
  listingPrice: real("listing_price").notNull(),
  ilolitFee: real("ilolit_fee").notNull().default(0),
  shippingFee: real("shipping_fee"),
  totalAmount: real("total_amount").notNull(),
  currency: text("currency").notNull().default("HUF"),
  status: transactionStatusEnum("status").notNull().default("PENDING"),
  paymentMethod: text("payment_method"),
  paymentIntentId: text("payment_intent_id"),
  isIlolitActive: boolean("is_ilolit_active").notNull().default(true),
  shippingAddress: text("shipping_address"),
  shippingMethod: text("shipping_method"),
  trackingNumber: text("tracking_number"),
  listingId: text("listing_id")
    .notNull()
    .references(() => listingsTable.id)
    .unique(),
  buyerId: text("buyer_id")
    .notNull()
    .references(() => usersTable.id),
  sellerId: text("seller_id")
    .notNull()
    .references(() => usersTable.id),
  stripeTransferId: text("stripe_transfer_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  paidAt: timestamp("paid_at"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ilolitClaimsTable = pgTable("ilolit_claims", {
  id: text("id").primaryKey(),
  reason: text("reason").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("PENDING"),
  evidenceImages: text("evidence_images").array().notNull().default([]),
  resolution: text("resolution"),
  resolvedAt: timestamp("resolved_at"),
  transactionId: text("transaction_id")
    .notNull()
    .references(() => transactionsTable.id, { onDelete: "cascade" })
    .unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertTransactionSchema = createInsertSchema(
  transactionsTable,
).omit({ createdAt: true, updatedAt: true });
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;

export const insertIlolitClaimSchema = createInsertSchema(
  ilolitClaimsTable,
).omit({ createdAt: true, updatedAt: true });
export type InsertIlolitClaim = z.infer<typeof insertIlolitClaimSchema>;
export type IlolitClaim = typeof ilolitClaimsTable.$inferSelect;
