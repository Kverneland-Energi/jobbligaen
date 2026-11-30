"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSeasonById, picksAreOpen } from "@/lib/data";
import { editCookieName, hashEditToken, newEditToken, safeEqual } from "@/lib/auth";
import { loadEntryForForm, parseEntryForm, saveEntry, type EntryFormState } from "@/lib/entries";

export async function submitEntry(
  seasonId: number,
  edit: { entryId: number; token: string } | null,
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const season = await getSeasonById(seasonId);
  if (!season) return { error: "Fant ikke sesongen." };
  if (!picksAreOpen(season)) return { error: "Fristen for å gjette har gått ut." };

  const parsed = await parseEntryForm(formData, season, { requireAllBets: true });
  if ("error" in parsed) return parsed;

  // Editing an existing entry: the token must match the stored hash.
  if (edit) {
    const hash = await hashEditToken(edit.token);
    const existing = await loadEntryForForm(edit.entryId);
    if (!existing || existing.seasonId !== season.id || !existing.editTokenHash || !safeEqual(existing.editTokenHash, hash)) {
      return { error: "Redigeringslenken er ugyldig." };
    }
    const result = await saveEntry(season, parsed, { entryId: existing.id });
    if ("error" in result) return result;
    revalidatePath("/", "layout");
    return { ok: true };
  }

  const token = newEditToken();
  const result = await saveEntry(season, parsed, { editTokenHash: await hashEditToken(token) });
  if ("error" in result) return result;

  (await cookies()).set(editCookieName(season.id), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  revalidatePath("/", "layout");
  redirect(`/bli-med?token=${token}&lagret=1`);
}
