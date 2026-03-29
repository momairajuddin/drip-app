import { pgTable, text, serial, real, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const scansTable = pgTable("scans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  imageHash: text("image_hash"),
  imagePath: text("image_path").notNull(),
  overallScore: real("overall_score").notNull(),
  fitScore: real("fit_score"),
  colorScore: real("color_score"),
  coherenceScore: real("coherence_score"),
  trendScore: real("trend_score"),
  signatureScore: real("signature_score"),
  styleArchetype: text("style_archetype"),
  archetypeDescription: text("archetype_description"),
  vibeTags: jsonb("vibe_tags").$type<string[]>(),
  bestElement: text("best_element"),
  weakestElement: text("weakest_element"),
  occasionMatch: jsonb("occasion_match").$type<Record<string, number>>(),
  upgrades: jsonb("upgrades").$type<Array<{
    swap: string;
    with: string;
    score_increase: number;
    search_query: string;
    price_range: string;
  }>>(),
  similarQueries: jsonb("similar_queries").$type<string[]>(),
  colorPalette: jsonb("color_palette").$type<string[]>(),
  season: text("season"),
  celebrityMatch: jsonb("celebrity_match").$type<{
    name: string;
    match_percent: number;
    why: string;
  }>(),
  celebrityImageUrl: text("celebrity_image_url"),
  gender: text("gender"),
  fullAnalysis: jsonb("full_analysis"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertScanSchema = createInsertSchema(scansTable).omit({
  id: true,
  createdAt: true,
});
export type InsertScan = z.infer<typeof insertScanSchema>;
export type Scan = typeof scansTable.$inferSelect;
