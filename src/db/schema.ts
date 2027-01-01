import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 16 }).notNull().default("user"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const authLoginAttempts = pgTable("auth_login_attempts", {
  key: varchar("key", { length: 64 }).primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  windowStartedAt: timestamp("window_started_at").notNull().defaultNow(),
});

export const adminBooks = pgTable("admin_books", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  author: text("author").notNull().default("Unknown author"),
  coverUrl: text("cover_url"),
  sourceUrl: text("source_url").notNull(),
  readingUrl: text("reading_url").notNull(),
  rights: text("rights").notNull(),
  createdBy: integer("created_by").notNull().references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const entries = pgTable("entries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull().default(""),
  content: text("content").notNull().default(""),
  plainText: text("plain_text").notNull().default(""),
  entryDate: date("entry_date", { mode: "string" }).notNull(),
  mood: varchar("mood", { length: 24 }),
  tags: text("tags").array().notNull().default(sql`ARRAY[]::text[]`),
  location: text("location"),
  isFavorite: boolean("is_favorite").notNull().default(false),
  wordCount: integer("word_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  code: varchar("code", { length: 32 }).notNull().default(""),
  dayOfWeek: integer("day_of_week").notNull(),
  startTime: varchar("start_time", { length: 5 }).notNull(),
  endTime: varchar("end_time", { length: 5 }).notNull(),
  room: text("room").notNull().default(""),
  teacher: text("teacher").notNull().default(""),
  color: varchar("color", { length: 24 }).notNull().default("sage"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  eventDate: date("event_date", { mode: "string" }).notNull(),
  startTime: varchar("start_time", { length: 5 }).notNull().default(""),
  endTime: varchar("end_time", { length: 5 }).notNull().default(""),
  type: varchar("type", { length: 24 }).notNull().default("personal"),
  color: varchar("color", { length: 24 }).notNull().default("coral"),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const savedBooks = pgTable("saved_books", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  gutenbergId: integer("gutenberg_id").notNull(),
  sourceUrl: text("source_url"),
  provider: varchar("provider", { length: 32 }).notNull().default("gutenberg"),
  title: text("title").notNull(),
  author: text("author").notNull().default("Unknown author"),
  coverUrl: text("cover_url"),
  readUrl: text("read_url"),
  subjects: text("subjects").array().notNull().default(sql`ARRAY[]::text[]`),
  formats: jsonb("formats").notNull().default({}),
  progress: integer("progress").notNull().default(0),
  status: varchar("status", { length: 24 }).notNull().default("saved"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [uniqueIndex("saved_books_user_book_idx").on(table.userId, table.gutenbergId)]);

export const places = pgTable("places", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  address: text("address").notNull().default(""),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  note: text("note").notNull().default(""),
  category: varchar("category", { length: 32 }).notNull().default("memory"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const aiMessages = pgTable("ai_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 16 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const appSettings = pgTable("app_settings", {
  key: varchar("key", { length: 128 }).primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Entry = typeof entries.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type CalendarEvent = typeof events.$inferSelect;
export type SavedBook = typeof savedBooks.$inferSelect;
export type Place = typeof places.$inferSelect;
export type AiMessage = typeof aiMessages.$inferSelect;