import { pgTable, text, serial, boolean, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").unique().notNull(),
  username: text("username").unique().notNull(),
  passwordHash: text("password_hash"),
  authProvider: text("auth_provider").notNull().default("email"),
  isPremium: boolean("is_premium").notNull().default(false),
  totalScans: integer("total_scans").notNull().default(0),
  highestScore: real("highest_score").notNull().default(0),
  avgScore: real("avg_score").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  id: true,
  isPremium: true,
  totalScans: true,
  highestScore: true,
  avgScore: true,
  createdAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
