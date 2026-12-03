import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contestantScore, contestantStatus, leaderboard, scoreEntry, type SeasonInput } from "./scoring";
import { normalizeForSeason, parseWorkbook } from "./xlsx-import";

const baseSeason: SeasonInput = {
  currentDay: 10,
  totalDays: 24,
  multipliers: [5, 4, 3, 2, 1],
  sideBetPoints: 10,
  contestants: [
    { id: 1, name: "A", foundOnDay: 3 },
    { id: 2, name: "B", foundOnDay: null },
    { id: 3, name: "C", foundOnDay: 12 }, // found in the future (admin pre-entered)
    { id: 4, name: "D", foundOnDay: 1 },
    { id: 5, name: "E", foundOnDay: 7 },
  ],
  sideBets: [
    { id: 1, question: "Q1", outcome: true },
    { id: 2, question: "Q2", outcome: false },
    { id: 3, question: "Q3", outcome: null },
  ],
};

describe("contestantScore", () => {
  const day10 = { currentDay: 10, totalDays: 24 };
  const finished = { currentDay: 24, totalDays: 24 };

  it("uses the found day, or the next day while hiding", () => {
    expect(contestantScore({ foundOnDay: 3 }, day10)).toBe(3);
    expect(contestantScore({ foundOnDay: 10 }, day10)).toBe(10);
    expect(contestantScore({ foundOnDay: null }, day10)).toBe(11);
    expect(contestantScore({ foundOnDay: 12 }, day10)).toBe(11);
  });

  it("gives everyone 0 before the first day is recorded", () => {
    expect(contestantScore({ foundOnDay: null }, { currentDay: 0, totalDays: 24 })).toBe(0);
    expect(contestantScore({ foundOnDay: null }, { currentDay: 1, totalDays: 24 })).toBe(2);
  });

  it("gives winners one more day than those knocked out on the last day", () => {
    expect(contestantScore({ foundOnDay: 24 }, finished)).toBe(24);
    expect(contestantScore({ foundOnDay: null }, finished)).toBe(25);
    expect(contestantStatus({ foundOnDay: 24 }, finished)).toBe("out");
    expect(contestantStatus({ foundOnDay: null }, finished)).toBe("winner");
  });

  it("has no winners before the last door", () => {
    expect(contestantStatus({ foundOnDay: null }, { currentDay: 23, totalDays: 24 })).toBe("hiding");
    expect(contestantScore({ foundOnDay: null }, { currentDay: 23, totalDays: 24 })).toBe(24);
  });
});

describe("scoreEntry", () => {
  it("multiplies picks by rank multiplier", () => {
    const s = scoreEntry(
      { id: 1, playerName: "P", picks: [1, 2, 3, 4, 5], sideBetAnswers: {} },
      baseSeason,
    );
    // 5*3 + 4*11 + 3*11 + 2*1 + 1*7
    expect(s.pickPoints).toBe(15 + 44 + 33 + 2 + 7);
    expect(s.picks.map((p) => p.status)).toEqual(["out", "hiding", "hiding", "out", "out"]);
  });

  it("awards side bets only when resolved and correct, including Nei and the last bet", () => {
    const answers = (a: Record<number, boolean>) =>
      scoreEntry({ id: 1, playerName: "P", picks: [], sideBetAnswers: a }, baseSeason).sideBetPoints;
    expect(answers({ 1: true, 2: false, 3: true })).toBe(20); // Q3 unresolved -> 0
    expect(answers({ 1: false, 2: true, 3: false })).toBe(0);
    expect(answers({})).toBe(0);

    const allResolved = { ...baseSeason, sideBets: baseSeason.sideBets.map((b) => ({ ...b, outcome: false })) };
    const s = scoreEntry({ id: 1, playerName: "P", picks: [], sideBetAnswers: { 3: false } }, allResolved);
    expect(s.sideBetPoints).toBe(10); // last bet counts (spreadsheet bug fixed)
  });
});

describe("leaderboard", () => {
  it("sorts by total and shares positions on ties without skipping", () => {
    const rows = leaderboard(
      [
        { id: 1, playerName: "Low", picks: [4], sideBetAnswers: {} },
        { id: 2, playerName: "Tie B", picks: [2], sideBetAnswers: {} },
        { id: 3, playerName: "Tie A", picks: [2], sideBetAnswers: {} },
      ],
      baseSeason,
    );
    expect(rows.map((r) => [r.playerName, r.position, r.total])).toEqual([
      ["Tie A", 1, 55],
      ["Tie B", 1, 55],
      ["Low", 2, 5],
    ]);
  });

  it("gives the next total the next position however many share a spot", () => {
    const entries = [2, 2, 2, 2, 2, 1, 1, 1, 4].map((pick, i) => ({
      id: i + 1,
      playerName: `P${i + 1}`,
      picks: [pick],
      sideBetAnswers: {},
    }));
    expect(leaderboard(entries, baseSeason).map((r) => r.position)).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 3]);
  });
});

const workbookPath = path.join(process.cwd(), "jobbligaen_2025_nissene_i_skjul.xlsx");

describe.skipIf(!existsSync(workbookPath))("2025 spreadsheet", () => {
  it("reproduces the Display2 totals", () => {
    const wb = parseWorkbook(readFileSync(workbookPath));
    expect(wb.contestants).toHaveLength(25);
    expect(wb.entries).toHaveLength(22);
    expect(wb.sideBets).toHaveLength(6);
    expect(wb.currentDay).toBe(25);

    // The sheet stores the winner as "found on day 25"; the app models it as a 24-door season.
    const { currentDay, contestants } = normalizeForSeason(wb, 24);
    expect(contestants.filter((c) => c.foundOnDay === null).map((c) => c.name)).toEqual(["Cato"]);

    const ids = new Map(contestants.map((c, i) => [c.name, i + 1]));
    const season: SeasonInput = {
      currentDay,
      totalDays: 24,
      multipliers: [5, 4, 3, 2, 1],
      sideBetPoints: 10,
      contestants: contestants.map((c, i) => ({ id: i + 1, ...c })),
      sideBets: wb.sideBets.map((b, i) => ({ id: i + 1, ...b })),
    };
    const rows = leaderboard(
      wb.entries.map((e, i) => ({
        id: i + 1,
        playerName: e.playerName,
        picks: e.picks.map((n) => ids.get(n)!),
        sideBetAnswers: {},
      })),
      season,
    );

    expect(wb.displayTotals.size).toBe(22);
    for (const row of rows) expect([row.playerName, row.total]).toEqual([row.playerName, wb.displayTotals.get(row.playerName)]);
    expect(rows[0]).toMatchObject({ playerName: "Per Sigve", total: 267 });
    expect(rows.at(-1)).toMatchObject({ playerName: "Sigve", total: 106 });
  });
});
