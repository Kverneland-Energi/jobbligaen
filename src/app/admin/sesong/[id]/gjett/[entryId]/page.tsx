import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { EntryForm } from "@/components/entry-form";
import { getSeasonById } from "@/lib/data";
import { loadEntryForForm } from "@/lib/entries";
import { adminSaveEntry } from "../../../../actions";

export const dynamic = "force-dynamic";

export default async function AdminEntryPage({ params }: { params: Promise<{ id: string; entryId: string }> }) {
  const { id, entryId } = await params;
  const season = await getSeasonById(Number(id));
  if (!season) notFound();

  const isNew = entryId === "ny";
  const entry = isNew ? undefined : await loadEntryForForm(Number(entryId));
  if (!isNew && (!entry || entry.seasonId !== season.id)) notFound();

  const [contestants, sideBets] = await Promise.all([
    db.query.contestants.findMany({ where: eq(schema.contestants.seasonId, season.id), orderBy: asc(schema.contestants.name) }),
    db.query.sideBets.findMany({ where: eq(schema.sideBets.seasonId, season.id), orderBy: [asc(schema.sideBets.sortOrder), asc(schema.sideBets.id)] }),
  ]);

  return (
    <>
      <Link href={`/admin/sesong/${season.id}#gjett`} className="text-sm text-muted hover:text-snow">← {season.title} {season.year}</Link>
      <h1 className="mb-6 mt-1 font-display text-3xl font-extrabold">{isNew ? "Nytt gjett" : `Rediger ${entry!.playerName}`}</h1>
      <EntryForm
        action={adminSaveEntry.bind(null, season.id, entry?.id ?? null)}
        multipliers={season.multipliers}
        contestants={contestants}
        sideBets={sideBets}
        initial={entry}
        requireAllBets={false}
      />
    </>
  );
}
