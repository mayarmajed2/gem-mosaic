import { pgTable, text, integer, real, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";

export const dnaProfilesTable = pgTable("dna_profiles", {
  id: text("id").primaryKey(),
  visitorName: text("visitor_name").notNull(),
  title: text("title").notNull(),
  arabicTitle: text("arabic_title").notNull(),
  description: text("description").notNull(),
  topDimensions: jsonb("top_dimensions").$type<string[]>().notNull(),
  vector: jsonb("vector").$type<Record<string, number>>().notNull(),
  isInitialEstimate: boolean("is_initial_estimate").notNull().default(true),
  skipped: boolean("skipped").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const journeysTable = pgTable("journeys", {
  id: text("id").primaryKey(),
  mode: text("mode").notNull(),
  visitMode: text("visit_mode").notNull().default("first_time_highlights"),
  visitorContext: jsonb("visitor_context").$type<Record<string, unknown>>().notNull().default({}),
  preferredContentDepth: text("preferred_content_depth").notNull().default("explore"),
  effectiveConstraints: jsonb("effective_constraints").$type<Record<string, unknown>>().notNull().default({}),
  completedHistoryStopIds: jsonb("completed_history_stop_ids").$type<string[]>().notNull().default([]),
  feasibilityNotices: jsonb("feasibility_notices").$type<unknown[]>().notNull().default([]),
  entryGate: text("entry_gate").notNull(),
  availableMinutes: integer("available_minutes").notNull(),
  totalPlannedMinutes: integer("total_planned_minutes").notNull(),
  previousVisits: integer("previous_visits").notNull().default(0),
  accessibility: jsonb("accessibility").$type<Record<string, unknown>>().notNull(),
  narrativeThread: jsonb("narrative_thread").$type<{ title: string; centralQuestion: string; summary: string }>().notNull(),
  members: jsonb("members").$type<unknown[]>().notNull(),
  initialVector: jsonb("initial_vector").$type<Record<string, number>>().notNull(),
  evolvedVector: jsonb("evolved_vector").$type<Record<string, number>>().notNull(),
  stops: jsonb("stops").$type<unknown[]>().notNull(),
  discoveryBalance: jsonb("discovery_balance").$type<{
    matchCount: number;
    signatureCount: number;
    hiddenGemCount: number;
    breakCount: number;
  }>().notNull(),
  fairnessScores: jsonb("fairness_scores").$type<unknown[]>().notNull(),
  fairnessHarmonyIndex: real("fairness_harmony_index").notNull().default(100),
  replanCount: integer("replan_count").notNull().default(0),
  lastReplanReason: text("last_replan_reason"),
  replanTriggers: jsonb("replan_triggers").$type<string[]>().notNull().default([]),
  chapterTwoCode: text("chapter_two_code").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type DnaProfileRow = typeof dnaProfilesTable.$inferSelect;
export type JourneyRow = typeof journeysTable.$inferSelect;
