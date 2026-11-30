"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { getSeasonById } from "@/lib/data";
import { parseEntryForm, saveEntry, type EntryFormState } from "@/lib/entries";
import { fromOsloLocalInput } from "@/lib/format";

function int(
  v: FormDataEntryValue | null,
  { min = 0, max = 10_000 } = {},
): number | null {
  if (v === null || String(v).trim() === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function lines(v: FormDataEntryValue | null) {
  return [
    ...new Set(
      String(v ?? "")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    ),
  ];
}

function outcome(v: FormDataEntryValue | null): boolean | null {
  return v === "ja" ? true : v === "nei" ? false : null;
}

function refresh() {
  revalidatePath("/", "layout");
}

// --- Seasons -------------------------------------------------------------

export async function createSeason(formData: FormData) {
  await requireAdmin();
  const year = int(formData.get("year"), { min: 2000, max: 2100 });
  const title = String(formData.get("title") ?? "").trim();
  if (!year || !title) throw new Error("År og tittel må fylles ut.");
  if (
    await db.query.seasons.findFirst({ where: eq(schema.seasons.year, year) })
  ) {
    throw new Error(`Det finnes allerede en sesong for ${year}.`);
  }
  const makeActive = formData.get("isActive") === "on";

  const id = await db.transaction(async (tx) => {
    if (makeActive) await tx.update(schema.seasons).set({ isActive: false });
    const [season] = await tx
      .insert(schema.seasons)
      .values({
        year,
        title,
        totalDays: int(formData.get("totalDays"), { min: 1, max: 31 }) ?? 24,
        sideBetPoints: int(formData.get("sideBetPoints")) ?? 10,
        picksLockAt: fromOsloLocalInput(
          String(formData.get("picksLockAt") ?? ""),
        ),
        isActive: makeActive,
      })
      .returning({ id: schema.seasons.id });

    const names = lines(formData.get("contestants"));
    if (names.length)
      await tx
        .insert(schema.contestants)
        .values(names.map((name) => ({ seasonId: season.id, name })));
    const bets = lines(formData.get("sideBets"));
    if (bets.length) {
      await tx
        .insert(schema.sideBets)
        .values(
          bets.map((question, i) => ({
            seasonId: season.id,
            question,
            sortOrder: i,
          })),
        );
    }
    return season.id;
  });

  refresh();
  redirect(`/admin/sesong/${id}`);
}

export async function updateSeasonSettings(
  seasonId: number,
  formData: FormData,
) {
  await requireAdmin();
  const season = await getSeasonById(seasonId);
  if (!season) throw new Error("Fant ikke sesongen.");
  const totalDays =
    int(formData.get("totalDays"), { min: 1, max: 31 }) ?? season.totalDays;
  await db
    .update(schema.seasons)
    .set({
      title: String(formData.get("title") ?? "").trim() || season.title,
      totalDays,
      currentDay: Math.min(
        int(formData.get("currentDay"), { max: 31 }) ?? season.currentDay,
        totalDays,
      ),
      sideBetPoints: int(formData.get("sideBetPoints")) ?? season.sideBetPoints,
      picksLockAt: fromOsloLocalInput(
        String(formData.get("picksLockAt") ?? ""),
      ),
    })
    .where(eq(schema.seasons.id, seasonId));
  refresh();
}

export async function setActiveSeason(seasonId: number) {
  await requireAdmin();
  await db.transaction(async (tx) => {
    await tx.update(schema.seasons).set({ isActive: false });
    await tx
      .update(schema.seasons)
      .set({ isActive: true })
      .where(eq(schema.seasons.id, seasonId));
  });
  refresh();
}

// --- Daily update ----------------------------------------------------------

/** "Luke N: who was found?" Sets the current day and marks the selected contestants as found that day. */
export async function recordDay(seasonId: number, formData: FormData) {
  await requireAdmin();
  const season = await getSeasonById(seasonId);
  if (!season) throw new Error("Fant ikke sesongen.");
  const day = int(formData.get("day"), { min: 0, max: season.totalDays });
  if (day === null) throw new Error("Ugyldig luke.");
  const found = formData.getAll("found").map(Number).filter(Number.isInteger);

  await db.transaction(async (tx) => {
    await tx
      .update(schema.seasons)
      .set({ currentDay: day })
      .where(eq(schema.seasons.id, seasonId));
    if (found.length) {
      await tx
        .update(schema.contestants)
        .set({ foundOnDay: day })
        .where(
          and(
            eq(schema.contestants.seasonId, seasonId),
            inArray(schema.contestants.id, found),
          ),
        );
    }
  });
  refresh();
}

// --- Contestants -------------------------------------------------------------

export async function addContestants(seasonId: number, formData: FormData) {
  await requireAdmin();
  const names = lines(formData.get("names"));
  if (names.length) {
    await db
      .insert(schema.contestants)
      .values(names.map((name) => ({ seasonId, name })))
      .onConflictDoNothing();
  }
  refresh();
}

export async function updateContestant(
  contestantId: number,
  formData: FormData,
) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  await db
    .update(schema.contestants)
    .set({
      ...(name ? { name } : {}),
      foundOnDay: int(formData.get("foundOnDay"), { min: 1, max: 31 }),
    })
    .where(eq(schema.contestants.id, contestantId));
  refresh();
}

export async function deleteContestant(contestantId: number) {
  await requireAdmin();
  await db
    .delete(schema.contestants)
    .where(eq(schema.contestants.id, contestantId));
  refresh();
}

// --- Side bets -----------------------------------------------------------------

export async function addSideBet(seasonId: number, formData: FormData) {
  await requireAdmin();
  const question = String(formData.get("question") ?? "").trim();
  if (question) {
    const count = await db.$count(
      schema.sideBets,
      eq(schema.sideBets.seasonId, seasonId),
    );
    await db
      .insert(schema.sideBets)
      .values({ seasonId, question, sortOrder: count });
  }
  refresh();
}

export async function updateSideBet(sideBetId: number, formData: FormData) {
  await requireAdmin();
  const question = String(formData.get("question") ?? "").trim();
  await db
    .update(schema.sideBets)
    .set({
      ...(question ? { question } : {}),
      outcome: outcome(formData.get("outcome")),
    })
    .where(eq(schema.sideBets.id, sideBetId));
  refresh();
}

export async function deleteSideBet(sideBetId: number) {
  await requireAdmin();
  await db.delete(schema.sideBets).where(eq(schema.sideBets.id, sideBetId));
  refresh();
}

// --- Entries -------------------------------------------------------------------

export async function adminSaveEntry(
  seasonId: number,
  entryId: number | null,
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  await requireAdmin();
  const season = await getSeasonById(seasonId);
  if (!season) return { error: "Fant ikke sesongen." };
  const parsed = await parseEntryForm(formData, season, {
    requireAllBets: false,
  });
  if ("error" in parsed) return parsed;
  const result = await saveEntry(season, parsed, entryId ? { entryId } : {});
  if ("error" in result) return result;
  refresh();
  redirect(`/admin/sesong/${seasonId}#gjett`);
}

export async function deleteEntry(entryId: number) {
  await requireAdmin();
  await db.delete(schema.entries).where(eq(schema.entries.id, entryId));
  refresh();
}
