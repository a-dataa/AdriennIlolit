import {
  pgTable,
  text,
  real,
  integer,
  boolean,
  timestamp,
  pgEnum,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const beautyProvidersTable = pgTable("beauty_providers", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  profileImageUrl: text("profile_image_url"),
  region: text("region").notNull(),
  county: text("county"),
  address: text("address"),
  phone: text("phone"),
  instagramHandle: text("instagram_handle"),
  websiteUrl: text("website_url"),
  rating: real("rating").notNull().default(0),
  totalReviews: integer("total_reviews").notNull().default(0),
  completedBookings: integer("completed_bookings").notNull().default(0),
  isVerified: boolean("is_verified").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  templateId: integer("template_id").notNull().default(1),
  fontFamily: text("font_family").notNull().default("Inter"),
  slotIntervalMinutes: integer("slot_interval_minutes").notNull().default(30),
  cancellationPolicyHours: integer("cancellation_policy_hours").notNull().default(24),
  cancellationFeePercent: integer("cancellation_fee_percent").notNull().default(50),
  googleCalendarSyncEnabled: boolean("google_calendar_sync_enabled").notNull().default(false),
  icalFeedToken: text("ical_feed_token"),
  reminder24hEnabled: boolean("reminder_24h_enabled").notNull().default(true),
  reminder2hEnabled: boolean("reminder_2h_enabled").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  featuredUntil: timestamp("featured_until"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const beautyServiceOfferingsTable = pgTable(
  "beauty_service_offerings",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => beautyProvidersTable.id, { onDelete: "cascade" }),
    serviceType: text("service_type").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    price: real("price").notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(30),
    isAvailable: boolean("is_available").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
);

export const beautyPortfolioTable = pgTable("beauty_portfolio", {
  id: text("id").primaryKey(),
  providerId: text("provider_id")
    .notNull()
    .references(() => beautyProvidersTable.id, { onDelete: "cascade" }),
  imageUrl: text("image_url").notNull(),
  serviceType: text("service_type"),
  title: text("title"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const beautyTimeSlotsTable = pgTable("beauty_time_slots", {
  id: text("id").primaryKey(),
  providerId: text("provider_id")
    .notNull()
    .references(() => beautyProvidersTable.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week"),
  date: text("date"),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  isAvailable: boolean("is_available").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const beautyBookingStatusEnum = pgEnum("beauty_booking_status", [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "CANCELLED",
  "COMPLETED",
  "NO_SHOW",
]);

export const beautyBookingsTable = pgTable(
  "beauty_bookings",
  {
    id: text("id").primaryKey(),
    providerId: text("provider_id")
      .notNull()
      .references(() => beautyProvidersTable.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    serviceOfferingId: text("service_offering_id")
      .notNull()
      .references(() => beautyServiceOfferingsTable.id),
    bookingDate: text("booking_date").notNull(),
    bookingTime: text("booking_time").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    status: beautyBookingStatusEnum("status").notNull().default("PENDING"),
    customerNotes: text("customer_notes"),
    providerNotes: text("provider_notes"),
    totalPrice: real("total_price").notNull(),
    rescheduledCount: integer("rescheduled_count").notNull().default(0),
    rescheduledAt: timestamp("rescheduled_at"),
    originalBookingDate: text("original_booking_date"),
    originalBookingTime: text("original_booking_time"),
    cancellationPenaltyApplied: boolean("cancellation_penalty_applied").notNull().default(false),
    cancellationFeeAmount: real("cancellation_fee_amount"),
    isFirstVisitorDiscountApplied: boolean("is_first_visitor_discount_applied").notNull().default(false),
    discountAmount: real("discount_amount").notNull().default(0),
    loyaltyPointsUsed: integer("loyalty_points_used").notNull().default(0),
    loyaltyPointsEarned: integer("loyalty_points_earned").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    confirmedAt: timestamp("confirmed_at"),
    cancelledAt: timestamp("cancelled_at"),
    completedAt: timestamp("completed_at"),
    expiresAt: timestamp("expires_at"),
  },
  (table) => [
    unique().on(table.providerId, table.bookingDate, table.bookingTime),
  ],
);

export const beautyReviewsTable = pgTable("beauty_reviews", {
  id: text("id").primaryKey(),
  providerId: text("provider_id")
    .notNull()
    .references(() => beautyProvidersTable.id, { onDelete: "cascade" }),
  customerId: text("customer_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  bookingId: text("booking_id")
    .notNull()
    .unique()
    .references(() => beautyBookingsTable.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  reviewText: text("review_text"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const beautyFavoritesTable = pgTable(
  "beauty_favorites",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    providerId: text("provider_id")
      .notNull()
      .references(() => beautyProvidersTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [unique().on(table.userId, table.providerId)],
);

export const insertBeautyProviderSchema = createInsertSchema(
  beautyProvidersTable,
).omit({ createdAt: true, updatedAt: true });
export type InsertBeautyProvider = z.infer<typeof insertBeautyProviderSchema>;
export type BeautyProvider = typeof beautyProvidersTable.$inferSelect;

export const insertBeautyServiceOfferingSchema = createInsertSchema(
  beautyServiceOfferingsTable,
).omit({ createdAt: true });
export type InsertBeautyServiceOffering = z.infer<
  typeof insertBeautyServiceOfferingSchema
>;
export type BeautyServiceOffering =
  typeof beautyServiceOfferingsTable.$inferSelect;

export const insertBeautyPortfolioSchema = createInsertSchema(
  beautyPortfolioTable,
).omit({ createdAt: true });
export type InsertBeautyPortfolio = z.infer<
  typeof insertBeautyPortfolioSchema
>;
export type BeautyPortfolio = typeof beautyPortfolioTable.$inferSelect;

export const insertBeautyTimeSlotSchema = createInsertSchema(
  beautyTimeSlotsTable,
).omit({ createdAt: true });
export type InsertBeautyTimeSlot = z.infer<typeof insertBeautyTimeSlotSchema>;
export type BeautyTimeSlot = typeof beautyTimeSlotsTable.$inferSelect;

export const insertBeautyBookingSchema = createInsertSchema(
  beautyBookingsTable,
).omit({
  createdAt: true,
  confirmedAt: true,
  cancelledAt: true,
  completedAt: true,
});
export type InsertBeautyBooking = z.infer<typeof insertBeautyBookingSchema>;
export type BeautyBooking = typeof beautyBookingsTable.$inferSelect;

export const insertBeautyReviewSchema = createInsertSchema(
  beautyReviewsTable,
).omit({ createdAt: true });
export type InsertBeautyReview = z.infer<typeof insertBeautyReviewSchema>;
export type BeautyReview = typeof beautyReviewsTable.$inferSelect;

export const insertBeautyFavoriteSchema = createInsertSchema(
  beautyFavoritesTable,
).omit({ createdAt: true });
export type InsertBeautyFavorite = z.infer<typeof insertBeautyFavoriteSchema>;
export type BeautyFavorite = typeof beautyFavoritesTable.$inferSelect;
