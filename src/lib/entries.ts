import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { Season } from "./data";

export type EntryFormState = { error?: string; ok?: boolean } | null;

type ParsedEntry = {
  playerName: string;
  picks: number[];
  answers: Map<number, boolean>;
};

const nameSchema = z.string().trim().min(1, "Skriv inn navnet ditt.").max(60, "Navnet er for langt.");

/**
 * Reads the shared pick form: `playerName`, `pick_0..pick_n` (contestant ids) and
 * `bet_<sideBetId>` ("ja" | "nei" | "").
 */
export async function parseEntryForm(
  formData: FormData,
  season: Season,
  { requireAllBets }: { requireAllBets: boolean },
): Promise<ParsedEntry | { error: string }> {
  const name = nameSchema.safeParse(formData.get("playerName") ?? "");
  if (!name.success) return { error: name.error.issues[0].message };

  const [contestants, sideBets] = await Promise.all([
    db.query.contestants.findMany({ where: eq(schema.contestants.seasonId, season.id) }),
    db.query.sideBets.findMany({ where: eq(schema.sideBets.seasonId, season.id) }),
  ]);
  const validIds = new Set(contestants.map((c) => c.id));

  const picks = season.multipliers.map((_, i) => Number(formData.get(`pick_${i}`)));
  if (picks.some((id) => !validIds.has(id))) return { error: `Velg ${season.multipliers.length} deltakere.` };
  if (new Set(picks).size !== picks.length) return { error: "Du kan ikke velge samme deltaker flere ganger." };

  const answers = new Map<number, boolean>();
  for (const b of sideBets) {
    const v = formData.get(`bet_${b.id}`);
    if (v === "ja") answers.set(b.id, true);
    else if (v === "nei") answers.set(b.id, false);
    else if (requireAllBets) return { error: "Svar på alle sideveddemålene." };
  }

  return { playerName: name.data, picks, answers };
}

/** Creates or replaces an entry and its picks/answers in one transaction. */
export async function saveEntry(
  season: Season,
  data: ParsedEntry,
  opts: { entryId?: number; editTokenHash?: string } = {},
): Promise<{ entryId: number } | { error: string }> {
  const duplicate = await db.query.entries.findFirst({
    where: and(
      eq(schema.entries.seasonId, season.id),
      sql`lower(${schema.entries.playerName}) = lower(${data.playerName})`,
      opts.entryId ? ne(schema.entries.id, opts.entryId) : undefined,
    ),
  });
  if (duplicate) return { error: `«${duplicate.playerName}» har allerede gjettet.` };

  return db.transaction(async (tx) => {
    let entryId = opts.entryId;
    if (entryId) {
      await tx.update(schema.entries).set({ playerName: data.playerName }).where(eq(schema.entries.id, entryId));
      await tx.delete(schema.entryPicks).where(eq(schema.entryPicks.entryId, entryId));
      await tx.delete(schema.entrySideBets).where(eq(schema.entrySideBets.entryId, entryId));
    } else {
      const [created] = await tx
        .insert(schema.entries)
        .values({ seasonId: season.id, playerName: data.playerName, editTokenHash: opts.editTokenHash })
        .returning({ id: schema.entries.id });
      entryId = created.id;
    }

    await tx.insert(schema.entryPicks).values(data.picks.map((contestantId, i) => ({ entryId: entryId!, rank: i + 1, contestantId })));
    if (data.answers.size) {
      await tx
        .insert(schema.entrySideBets)
        .values([...data.answers].map(([sideBetId, answer]) => ({ entryId: entryId!, sideBetId, answer })));
    }
    return { entryId };
  });
}

/** Loads an entry in the shape the pick form expects. */
export async function loadEntryForForm(entryId: number) {
  const entry = await db.query.entries.findFirst({
    where: eq(schema.entries.id, entryId),
    with: { picks: true, sideBetAnswers: true },
  });
  if (!entry) return undefined;
  return {
    id: entry.id,
    seasonId: entry.seasonId,
    editTokenHash: entry.editTokenHash,
    playerName: entry.playerName,
    picks: [...entry.picks].sort((a, b) => a.rank - b.rank).map((p) => p.contestantId),
    answers: Object.fromEntries(entry.sideBetAnswers.map((a) => [a.sideBetId, a.answer])) as Record<number, boolean>,
  };
}

export type EntryFormValues = NonNullable<Awaited<ReturnType<typeof loadEntryForForm>>>;
