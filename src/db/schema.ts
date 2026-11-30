import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  year: integer("year").notNull().unique(),
  title: text("title").notNull(),
  totalDays: integer("total_days").notNull().default(24),
  currentDay: integer("current_day").notNull().default(0),
  picksLockAt: timestamp("picks_lock_at", { withTimezone: true }),
  sideBetPoints: integer("side_bet_points").notNull().default(10),
  multipliers: jsonb("multipliers").$type<number[]>().notNull().default([5, 4, 3, 2, 1]),
  isActive: boolean("is_active").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contestants = pgTable(
  "contestants",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    foundOnDay: integer("found_on_day"),
    imageUrl: text("image_url"),
  },
  (t) => [unique().on(t.seasonId, t.name)],
);

export const sideBets = pgTable("side_bets", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id")
    .notNull()
    .references(() => seasons.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  /** null = unresolved, true = "Ja" happened, false = "Nei" */
  outcome: boolean("outcome"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const entries = pgTable(
  "entries",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    playerName: text("player_name").notNull(),
    editTokenHash: text("edit_token_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.seasonId, t.playerName)],
);

export const entryPicks = pgTable(
  "entry_picks",
  {
    entryId: integer("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    /** 1 = highest multiplier */
    rank: integer("rank").notNull(),
    contestantId: integer("contestant_id")
      .notNull()
      .references(() => contestants.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.rank] }), unique().on(t.entryId, t.contestantId)],
);

export const entrySideBets = pgTable(
  "entry_side_bets",
  {
    entryId: integer("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    sideBetId: integer("side_bet_id")
      .notNull()
      .references(() => sideBets.id, { onDelete: "cascade" }),
    answer: boolean("answer").notNull(),
  },
  (t) => [primaryKey({ columns: [t.entryId, t.sideBetId] })],
);

export const seasonsRelations = relations(seasons, ({ many }) => ({
  contestants: many(contestants),
  sideBets: many(sideBets),
  entries: many(entries),
}));

export const contestantsRelations = relations(contestants, ({ one }) => ({
  season: one(seasons, { fields: [contestants.seasonId], references: [seasons.id] }),
}));

export const sideBetsRelations = relations(sideBets, ({ one }) => ({
  season: one(seasons, { fields: [sideBets.seasonId], references: [seasons.id] }),
}));

export const entriesRelations = relations(entries, ({ one, many }) => ({
  season: one(seasons, { fields: [entries.seasonId], references: [seasons.id] }),
  picks: many(entryPicks),
  sideBetAnswers: many(entrySideBets),
}));

export const entryPicksRelations = relations(entryPicks, ({ one }) => ({
  entry: one(entries, { fields: [entryPicks.entryId], references: [entries.id] }),
  contestant: one(contestants, { fields: [entryPicks.contestantId], references: [contestants.id] }),
}));

export const entrySideBetsRelations = relations(entrySideBets, ({ one }) => ({
  entry: one(entries, { fields: [entrySideBets.entryId], references: [entries.id] }),
  sideBet: one(sideBets, { fields: [entrySideBets.sideBetId], references: [sideBets.id] }),
}));
