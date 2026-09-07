import {
  pgTable,
  text,
  real,
  integer,
  boolean,
  timestamp,
  pgEnum,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { categoriesTable, subcategoriesTable } from "./categories";

export const conditionEnum = pgEnum("condition", [
  "NEW_WITH_TAG",
  "NEW_WITHOUT_TAG",
  "VERY_GOOD",
  "GOOD",
  "ACCEPTABLE",
]);

export const listingStatusEnum = pgEnum("listing_status", [
  "ACTIVE",
  "PENDING",
  "SOLD",
  "HIDDEN",
  "ARCHIVED",
]);

export const listingTypeEnum = pgEnum("listing_type", [
  "DIRECT",
  "AUCTION",
  "NEGOTIABLE",
]);

export const listingsTable = pgTable("listings", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  price: real("price").notNull(),
  originalPrice: real("original_price"),
  currency: text("currency").notNull().default("HUF"),
  condition: conditionEnum("condition").notNull(),
  brand: text("brand"),
  size: text("size"),
  color: text("color"),
  shippingModes: jsonb("shipping_modes").$type<string[]>().default([]),
  bundleDiscountPercent: integer("bundle_discount_percent"),
  listingType: listingTypeEnum("listing_type").notNull().default("DIRECT"),
  status: listingStatusEnum("status").notNull().default("ACTIVE"),
  isSold: boolean("is_sold").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  favoriteCount: integer("favorite_count").notNull().default(0),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  categoryId: text("category_id")
    .notNull()
    .references(() => categoriesTable.id),
  subcategoryId: text("subcategory_id").references(
    () => subcategoriesTable.id,
  ),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const listingImagesTable = pgTable("listing_images", {
  id: text("id").primaryKey(),
  url: text("url").notNull(),
  thumbnail: text("thumbnail"),
  alt: text("alt"),
  order: integer("order").notNull().default(0),
  listingId: text("listing_id")
    .notNull()
    .references(() => listingsTable.id, { onDelete: "cascade" }),
});

export const insertListingSchema = createInsertSchema(listingsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;

export const insertListingImageSchema = createInsertSchema(listingImagesTable);
export type InsertListingImage = z.infer<typeof insertListingImageSchema>;
export type ListingImage = typeof listingImagesTable.$inferSelect;
