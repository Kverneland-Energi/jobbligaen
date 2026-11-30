import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { leaderboard, type EntryInput, type SeasonInput } from "./scoring";

export type Season = typeof schema.seasons.$inferSelect;

export async function listSeasons() {
  return db.query.seasons.findMany({ orderBy: desc(schema.seasons.year) });
}

/** The active season, or the most recent one if none is marked active. */
export async function getCurrentSeason(): Promise<Season | undefined> {
  const active = await db.query.seasons.findFirst({ where: eq(schema.seasons.isActive, true) });
  return active ?? (await db.query.seasons.findFirst({ orderBy: desc(schema.seasons.year) }));
}

export async function getSeasonByYear(year: number) {
  return db.query.seasons.findFirst({ where: eq(schema.seasons.year, year) });
}

export async function getSeasonById(id: number) {
  return db.query.seasons.findFirst({ where: eq(schema.seasons.id, id) });
}

export function picksAreOpen(season: Season, now = new Date()) {
  return season.picksLockAt === null || now < season.picksLockAt;
}

/** Loads everything needed to score a season and returns the computed leaderboard. */
export async function loadSeasonBoard(season: Season) {
  const [contestants, sideBets, entries] = await Promise.all([
    db.query.contestants.findMany({
      where: eq(schema.contestants.seasonId, season.id),
      orderBy: asc(schema.contestants.name),
    }),
    db.query.sideBets.findMany({
      where: eq(schema.sideBets.seasonId, season.id),
      orderBy: [asc(schema.sideBets.sortOrder), asc(schema.sideBets.id)],
    }),
    db.query.entries.findMany({
      where: eq(schema.entries.seasonId, season.id),
      with: { picks: true, sideBetAnswers: true },
    }),
  ]);

  const input: SeasonInput = {
    currentDay: season.currentDay,
    totalDays: season.totalDays,
    multipliers: season.multipliers,
    sideBetPoints: season.sideBetPoints,
    contestants,
    sideBets,
  };

  const entryInputs: EntryInput[] = entries.map((e) => ({
    id: e.id,
    playerName: e.playerName,
    picks: [...e.picks].sort((a, b) => a.rank - b.rank).map((p) => p.contestantId),
    sideBetAnswers: Object.fromEntries(e.sideBetAnswers.map((a) => [a.sideBetId, a.answer])),
  }));

  return { season, contestants, sideBets, entries: entryInputs, rows: leaderboard(entryInputs, input) };
}

export type SeasonBoard = Awaited<ReturnType<typeof loadSeasonBoard>>;

/**
 * The board for public pages. While sign-up is open, every entry's picks and side-bet answers
 * are removed here, before anything is rendered, so they can never reach the browser.
 * Admin pages use loadSeasonBoard directly.
 */
export async function loadPublicBoard(season: Season): Promise<SeasonBoard> {
  const board = await loadSeasonBoard(season);
  if (!picksAreOpen(season)) return board;
  return {
    ...board,
    entries: board.entries.map((e) => ({ ...e, picks: [], sideBetAnswers: {} })),
    rows: board.rows.map((r) => ({ ...r, picks: [], sideBets: [], pickPoints: 0, sideBetPoints: 0, total: 0 })),
  };
}
