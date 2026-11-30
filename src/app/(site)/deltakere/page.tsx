import type { Metadata } from "next";
import { Crown, StatusIcon, StatusLegend, statusFill } from "@/components/status";
import { getCurrentSeason, loadPublicBoard, picksAreOpen } from "@/lib/data";
import { contestantScore, contestantStatus, seasonFinished, type ContestantStatus } from "@/lib/scoring";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Deltakere" };

export default async function ContestantsPage() {
  const season = await getCurrentSeason();
  if (!season) return <p className="card p-6 text-muted">Ingen sesong er satt opp ennå.</p>;
  const { contestants, rows } = await loadPublicBoard(season);
  const finished = seasonFinished(season);

  // How many picked each contestant is hidden while sign-up is open (null = hidden).
  const pickedBy = new Map<number, number>();
  for (const r of rows) for (const p of r.picks) pickedBy.set(p.contestantId, (pickedBy.get(p.contestantId) ?? 0) + 1);
  const showPicks = !picksAreOpen(season);
  const picked = (id: number) => (showPicks ? (pickedBy.get(id) ?? 0) : null);

  const all = contestants.map((c) => ({ ...c, status: contestantStatus(c, season), score: contestantScore(c, season) }));
  const group = (s: ContestantStatus) => all.filter((c) => c.status === s);
  const out = group("out").sort((a, b) => b.score - a.score);

  return (
    <>
      <h1 className="mb-1 font-display text-3xl font-extrabold">Deltakere</h1>
      <p className="mb-3 text-muted">
        Luke {season.currentDay} av {season.totalDays}. Hver nisse gir like mange poeng som antall luker den er med. Vinneren får {season.totalDays + 1}.
      </p>
      <StatusLegend showWinner={finished} className="mb-6" />

      {finished && (
        <Section title={group("winner").length > 1 ? "Vinnere" : "Vinner"} icon={<Crown className="h-5 w-5 text-gold" />}>
          {group("winner").map((c) => (
            <Card key={c.id} c={c} detail={`${c.score} poeng`} pickedBy={picked(c.id)} />
          ))}
        </Section>
      )}

      {!finished && (
        <Section title={`Nisser igjen (${group("hiding").length})`}>
          {group("hiding").map((c) => (
            <Card key={c.id} c={c} detail={`${c.score} poeng så langt`} pickedBy={picked(c.id)} />
          ))}
        </Section>
      )}

      <Section title={`Ute (${out.length})`}>
        {out.map((c) => (
          <Card key={c.id} c={c} detail={`Ute luke ${c.score}`} pickedBy={picked(c.id)} />
        ))}
      </Section>
    </>
  );
}

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        {icon}
        {title}
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">{children}</ul>
    </section>
  );
}

function Card({ c, detail, pickedBy }: { c: { name: string; status: ContestantStatus }; detail: string; pickedBy: number | null }) {
  return (
    <li className={`rounded-2xl p-3 shadow-lg shadow-black/20 ${statusFill[c.status]}`}>
      <div className="flex items-center gap-1.5 font-semibold">
        <StatusIcon status={c.status} size="lg" />
        {c.name}
      </div>
      <div className="text-xs opacity-80">
        {detail}
        {pickedBy !== null && <> · valgt av {pickedBy}</>}
      </div>
    </li>
  );
}
