/**
 * Pure scoring logic, independent of the database.
 *
 * Rules (carried over from the 2025 spreadsheet, with its bugs fixed):
 * - A contestant scores the day they were found. Once a day has been recorded, those still
 *   hiding score the next day (currentDay + 1): they made it through the day, so they are
 *   always one ahead of anyone knocked out on it. Before day 1 is recorded, everyone scores 0.
 * - Contestants still hiding once the last door (totalDays) is recorded are winners and
 *   score totalDays + 1, one more than anyone knocked out on the final day.
 * - Each player ranks contestants; pick #1 gets multipliers[0], pick #2 multipliers[1], ...
 * - Each side bet answered correctly gives `sideBetPoints`. Unresolved bets give nothing.
 */

export type ContestantInput = { id: number; name: string; foundOnDay: number | null };
export type SideBetInput = { id: number; question: string; outcome: boolean | null };
export type EntryInput = {
  id: number;
  playerName: string;
  /** contestant ids ordered by rank (index 0 = highest multiplier) */
  picks: number[];
  /** side bet id -> answer */
  sideBetAnswers: Record<number, boolean>;
};
export type SeasonInput = {
  currentDay: number;
  totalDays: number;
  multipliers: number[];
  sideBetPoints: number;
  contestants: ContestantInput[];
  sideBets: SideBetInput[];
};

export type PickScore = {
  rank: number;
  multiplier: number;
  contestantId: number;
  contestantName: string;
  contestantScore: number;
  status: ContestantStatus;
  points: number;
};

export type SideBetScore = {
  sideBetId: number;
  question: string;
  answer: boolean | null;
  outcome: boolean | null;
  points: number;
};

export type EntryScore = {
  entryId: number;
  playerName: string;
  picks: PickScore[];
  sideBets: SideBetScore[];
  pickPoints: number;
  sideBetPoints: number;
  total: number;
};

export type LeaderboardRow = EntryScore & { position: number };

export type ContestantStatus = "hiding" | "out" | "winner";
type SeasonClock = Pick<SeasonInput, "currentDay" | "totalDays">;

/** A contestant counts as out only once their found day has been reached. */
export function isFound(c: Pick<ContestantInput, "foundOnDay">, currentDay: number): boolean {
  return c.foundOnDay != null && c.foundOnDay <= currentDay;
}

export function seasonFinished(season: SeasonClock): boolean {
  return season.currentDay >= season.totalDays;
}

export function contestantStatus(c: Pick<ContestantInput, "foundOnDay">, season: SeasonClock): ContestantStatus {
  if (isFound(c, season.currentDay)) return "out";
  return seasonFinished(season) ? "winner" : "hiding";
}

export function contestantScore(c: Pick<ContestantInput, "foundOnDay">, season: SeasonClock): number {
  switch (contestantStatus(c, season)) {
    case "out":
      return c.foundOnDay!;
    case "winner":
      return season.totalDays + 1;
    case "hiding":
      return season.currentDay > 0 ? season.currentDay + 1 : 0;
  }
}

export function scoreEntry(entry: EntryInput, season: SeasonInput): EntryScore {
  const byId = new Map(season.contestants.map((c) => [c.id, c]));

  const picks: PickScore[] = entry.picks.map((contestantId, i) => {
    const c = byId.get(contestantId);
    const multiplier = season.multipliers[i] ?? 0;
    const score = c ? contestantScore(c, season) : 0;
    return {
      rank: i + 1,
      multiplier,
      contestantId,
      contestantName: c?.name ?? "?",
      contestantScore: score,
      status: c ? contestantStatus(c, season) : "out",
      points: multiplier * score,
    };
  });

  const sideBets: SideBetScore[] = season.sideBets.map((b) => {
    const answer = entry.sideBetAnswers[b.id] ?? null;
    const correct = b.outcome !== null && answer !== null && answer === b.outcome;
    return {
      sideBetId: b.id,
      question: b.question,
      answer,
      outcome: b.outcome,
      points: correct ? season.sideBetPoints : 0,
    };
  });

  const pickPoints = picks.reduce((s, p) => s + p.points, 0);
  const sideBetPoints = sideBets.reduce((s, b) => s + b.points, 0);

  return {
    entryId: entry.id,
    playerName: entry.playerName,
    picks,
    sideBets,
    pickPoints,
    sideBetPoints,
    total: pickPoints + sideBetPoints,
  };
}

/**
 * Sorted by total (desc), then name. Tied totals share a position and no positions are
 * skipped (dense ranking: 1, 1, 1, 2, 3, 3, 4).
 */
export function leaderboard(entries: EntryInput[], season: SeasonInput): LeaderboardRow[] {
  const scored = entries
    .map((e) => scoreEntry(e, season))
    .sort((a, b) => b.total - a.total || a.playerName.localeCompare(b.playerName, "nb"));

  let position = 0;
  return scored.map((row, i) => {
    if (i === 0 || row.total !== scored[i - 1].total) position++;
    return { ...row, position };
  });
}
