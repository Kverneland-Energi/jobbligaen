import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { EntryForm } from "@/components/entry-form";
import { SavedNotice } from "@/components/saved-notice";
import { editCookieName, hashEditToken } from "@/lib/auth";
import { getCurrentSeason, picksAreOpen } from "@/lib/data";
import { loadEntryForForm } from "@/lib/entries";
import { formatDateTime } from "@/lib/format";
import { submitEntry } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Bli med" };

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; lagret?: string }>;
}) {
  const season = await getCurrentSeason();
  if (!season)
    return (
      <p className="card p-6 text-muted">Ingen sesong er satt opp ennå.</p>
    );

  // An edit token can come from the link (?token=) or from the cookie set on first submit.
  const query = await searchParams;
  const token =
    query.token ??
    (await cookies()).get(editCookieName(season.id))?.value ??
    null;
  const own = token
    ? await db.query.entries.findFirst({
        where: and(
          eq(schema.entries.seasonId, season.id),
          eq(schema.entries.editTokenHash, await hashEditToken(token)),
        ),
      })
    : undefined;
  const initial = own ? await loadEntryForForm(own.id) : undefined;

  if (!picksAreOpen(season)) {
    return (
      <div className="card space-y-3 p-6">
        <h1 className="font-display text-2xl font-extrabold">
          Gjettingen er stengt
        </h1>
        <p className="text-muted">
          Fristen gikk ut{" "}
          {season.picksLockAt && formatDateTime(season.picksLockAt)}.
        </p>
        <div className="flex gap-2">
          <Link href="/" className="btn">
            Se tabellen
          </Link>
          {own && (
            <Link href={`/spiller/${own.id}`} className="btn-ghost">
              Mine gjett
            </Link>
          )}
        </div>
      </div>
    );
  }

  const [contestants, sideBets] = await Promise.all([
    db.query.contestants.findMany({
      where: eq(schema.contestants.seasonId, season.id),
      orderBy: asc(schema.contestants.name),
    }),
    db.query.sideBets.findMany({
      where: eq(schema.sideBets.seasonId, season.id),
      orderBy: [asc(schema.sideBets.sortOrder), asc(schema.sideBets.id)],
    }),
  ]);

  if (contestants.length < season.multipliers.length) {
    return (
      <p className="card p-6 text-muted">
        Deltakerlisten for {season.year} er ikke klar ennå. Kom tilbake snart.
      </p>
    );
  }

  const action = submitEntry.bind(
    null,
    season.id,
    initial && token ? { entryId: initial.id, token } : null,
  );

  return (
    <>
      <h1 className="font-display text-3xl font-extrabold">
        {initial ? "Endre gjettene dine" : "Gjett hvem som blir med lengst"}
      </h1>
      <p className="mb-6 mt-1 text-muted">
        {season.title} {season.year}
        {season.picksLockAt && (
          <> · frist {formatDateTime(season.picksLockAt)}</>
        )}
      </p>
      {initial && token && query.lagret && (
        <SavedNotice editPath={`/bli-med?token=${token}`} />
      )}
      <EntryForm
        action={action}
        multipliers={season.multipliers}
        contestants={contestants}
        sideBets={sideBets}
        initial={initial}
        submitLabel={initial ? "Lagre endringer" : "Send inn gjett"}
        key={initial?.id ?? "new"}
      />
    </>
  );
}
