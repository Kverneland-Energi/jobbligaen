/**
 * Import a legacy Jobbligaen workbook as a season.
 *
 *   npm run import -- <file.xlsx> --year 2025 [--days 24] [--title "Nissene i skjul"] [--active] [--replace]
 *
 * Contestants marked as found after the last door (e.g. day 25 of 24) are imported as winners.
 */
import { config } from "dotenv";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

config({ path: ".env.local" });
config();

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      year: { type: "string" },
      days: { type: "string", default: "24" },
      title: { type: "string" },
      active: { type: "boolean", default: false },
      replace: { type: "boolean", default: false },
    },
  });
  const file = positionals[0];
  const year = Number(values.year);
  const totalDays = Number(values.days);
  if (!file || !Number.isInteger(year) || !Number.isInteger(totalDays) || totalDays < 1) {
    console.error('Usage: npm run import -- <file.xlsx> --year 2025 [--title "..."] [--active] [--replace]');
    process.exit(1);
  }

  // Imported lazily so dotenv has populated DATABASE_URL first.
  const { db, schema } = await import("../src/db");
  const { normalizeForSeason, parseWorkbook } = await import("../src/lib/xlsx-import");
  const { eq } = await import("drizzle-orm");

  const wb = parseWorkbook(readFileSync(file));
  const { currentDay, contestants: normalized } = normalizeForSeason(wb, totalDays);
  const title = values.title ?? "Nissene i skjul";

  await db.transaction(async (tx) => {
    const existing = await tx.query.seasons.findFirst({ where: eq(schema.seasons.year, year) });
    if (existing) {
      if (!values.replace) throw new Error(`Season ${year} already exists. Use --replace to overwrite it.`);
      await tx.delete(schema.seasons).where(eq(schema.seasons.id, existing.id));
    }
    if (values.active) await tx.update(schema.seasons).set({ isActive: false });

    const [season] = await tx
      .insert(schema.seasons)
      .values({
        year,
        title,
        totalDays,
        currentDay,
        isActive: values.active,
        picksLockAt: new Date(Date.UTC(year, 11, 1, 0, 0)),
      })
      .returning();

    const contestants = await tx
      .insert(schema.contestants)
      .values(normalized.map((c) => ({ seasonId: season.id, name: c.name, foundOnDay: c.foundOnDay })))
      .returning();
    const contestantId = new Map(contestants.map((c) => [c.name, c.id]));

    const sideBets = wb.sideBets.length
      ? await tx
          .insert(schema.sideBets)
          .values(wb.sideBets.map((b, i) => ({ seasonId: season.id, question: b.question, outcome: b.outcome, sortOrder: i })))
          .returning()
      : [];

    for (const e of wb.entries) {
      const [entry] = await tx.insert(schema.entries).values({ seasonId: season.id, playerName: e.playerName }).returning();
      const picks = e.picks.map((name, i) => {
        const id = contestantId.get(name);
        if (!id) throw new Error(`Unknown contestant "${name}" picked by ${e.playerName}`);
        return { entryId: entry.id, rank: i + 1, contestantId: id };
      });
      if (picks.length) await tx.insert(schema.entryPicks).values(picks);

      const answers = e.sideBetAnswers.flatMap((answer, i) =>
        answer === null ? [] : [{ entryId: entry.id, sideBetId: sideBets[i].id, answer }],
      );
      if (answers.length) await tx.insert(schema.entrySideBets).values(answers);
    }

    console.log(
      `Imported season ${year}: ${contestants.length} contestants, ${sideBets.length} side bets, ${wb.entries.length} entries (day ${currentDay} of ${totalDays}).`,
    );
  });

  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
