import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { StatusIcon, statusFill, statusLabel } from "@/components/status";
import { getSeasonById, loadSeasonBoard, picksAreOpen } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const entry = await db.query.entries.findFirst({
    where: eq(schema.entries.id, id),
  });
  const season = entry && (await getSeasonById(entry.seasonId));
  if (!entry || !season) notFound();

  // Picks stay secret until sign-up closes. Players see their own picks at /bli-med.
  if (picksAreOpen(season)) {
    return (
      <div className="card space-y-3 p-6">
        <h1 className="font-display text-2xl font-extrabold">
          {entry.playerName}
        </h1>
        <p className="text-muted">
          Gjettene er hemmelige til fristen går ut
          {season.picksLockAt && <> ({formatDateTime(season.picksLockAt)})</>}.
        </p>
        <Link href="/bli-med" className="btn-ghost">
          Er dette deg? Se og endre gjettene dine
        </Link>
      </div>
    );
  }

  const board = await loadSeasonBoard(season);
  const row = board.rows.find((r) => r.entryId === id);
  if (!row) notFound();

  return (
    <>
      <Link
        href={season.isActive ? "/" : `/sesong/${season.year}`}
        className="text-sm text-muted hover:text-snow"
      >
        ← {season.title} {season.year}
      </Link>
      <div className="mb-6 mt-2 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold">
            {row.playerName}
          </h1>
          <p className="text-muted">
            Plass {row.position} av {board.rows.length}
          </p>
        </div>
        <div className="font-display text-5xl font-extrabold text-gold tabular-nums">
          {row.total}
        </div>
      </div>

      <section className="card mb-6 overflow-hidden">
        <h2 className="border-b border-line px-4 py-3 font-semibold">
          Gjett
        </h2>
        <table className="w-full text-left">
          <thead className="text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-2">Faktor</th>
              <th className="px-4 py-2">Deltaker</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2 text-right">Poeng</th>
            </tr>
          </thead>
          <tbody>
            {row.picks.map((p) => (
              <tr key={p.rank} className="border-t border-line">
                <td className="px-4 py-2 tabular-nums">{p.multiplier}×</td>
                <td className="px-4 py-2 font-medium">{p.contestantName}</td>
                <td className="px-4 py-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium ${statusFill[p.status]}`}
                  >
                    <StatusIcon status={p.status} />
                    {p.status === "out"
                      ? `Ute luke ${p.contestantScore}`
                      : statusLabel[p.status]}
                  </span>
                </td>
                <td className="px-4 py-2 text-right tabular-nums">
                  <span className="text-muted">
                    {p.multiplier} × {p.contestantScore} =
                  </span>{" "}
                  <strong
                    className={
                      p.status === "out"
                        ? "text-[#f08a85]"
                        : p.status === "winner"
                          ? "text-gold"
                          : "text-in"
                    }
                  >
                    {p.points}
                  </strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {row.sideBets.length > 0 && (
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-4 py-3 font-semibold">
            Sideveddemål ({board.season.sideBetPoints} poeng per riktig svar)
          </h2>
          <ul>
            {row.sideBets.map((b) => (
              <li
                key={b.sideBetId}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 first:border-t-0"
              >
                <span>{b.question}</span>
                <span className="text-sm text-muted">
                  Svar:{" "}
                  <strong className="text-snow">{answerLabel(b.answer)}</strong>{" "}
                  · Fasit: {answerLabel(b.outcome, "Ikke avgjort")}
                  <span
                    className={`ml-3 font-semibold tabular-nums ${b.points ? "text-gold" : ""}`}
                  >
                    +{b.points}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function answerLabel(v: boolean | null, empty = "—") {
  return v === null ? empty : v ? "Ja" : "Nei";
}
