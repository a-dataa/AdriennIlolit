import {
  pgTable,
  text,
  real,
  integer,
  boolean,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { listingsTable } from "./listings";

export const auctionStatusEnum = pgEnum("auction_status", [
  "ACTIVE",
  "ENDED",
  "CANCELLED",
  "NO_WINNER",
]);

export const auctionsTable = pgTable("auctions", {
  id: text("id").primaryKey(),
  listingId: text("listing_id")
    .notNull()
    .unique()
    .references(() => listingsTable.id, { onDelete: "cascade" }),
  startingPrice: real("starting_price").notNull(),
  currentPrice: real("current_price").notNull(),
  minBidIncrement: real("min_bid_increment").notNull().default(100),
  bidCount: integer("bid_count").notNull().default(0),
  status: auctionStatusEnum("status").notNull().default("ACTIVE"),
  autoExtend: boolean("auto_extend").notNull().default(true),
  winnerId: text("winner_id").references(() => usersTable.id),
  endsAt: timestamp("ends_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const bidsTable = pgTable("bids", {
  id: text("id").primaryKey(),
  auctionId: text("auction_id")
    .notNull()
    .references(() => auctionsTable.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  amount: real("amount").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAuctionSchema = createInsertSchema(auctionsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertAuction = z.infer<typeof insertAuctionSchema>;
export type Auction = typeof auctionsTable.$inferSelect;

export const insertBidSchema = createInsertSchema(bidsTable).omit({
  createdAt: true,
});
export type InsertBid = z.infer<typeof insertBidSchema>;
export type Bid = typeof bidsTable.$inferSelect;
