import Link from "next/link";
import { picksAreOpen, type SeasonBoard } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { contestantStatus, seasonFinished, type LeaderboardRow } from "@/lib/scoring";
import { Crown, StatusIcon, StatusLegend, statusFill, statusLabel } from "./status";

const medalStyles = [
  "bg-gold text-night", // gold
  "bg-[#c9d1d6] text-night", // silver
  "bg-[#c47f45] text-night", // bronze
];

export function SeasonHeader({ board, compact = false }: { board: SeasonBoard; compact?: boolean }) {
  const { season, contestants } = board;
  const finished = seasonFinished(season);
  const statuses = contestants.map((c) => ({ c, status: contestantStatus(c, season) }));
  const hiding = statuses.filter((s) => s.status === "hiding").length;
  const winners = statuses.filter((s) => s.status === "winner").map((s) => s.c.name);

  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 ${compact ? "mb-4" : "mb-6"}`}>
      <div>
        <p className="text-sm uppercase tracking-widest text-gold">Jobbligaen {season.year}</p>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{season.title}</h1>
      </div>
      <div className="flex flex-wrap gap-3">
        <Stat label="Luke" value={`${season.currentDay}/${season.totalDays}`} />
        {finished ? (
          <div className="card flex items-center gap-2 border-gold/60 px-4 py-2">
            <Crown className="h-7 w-7 text-gold" />
            <div>
              <div className="font-display text-lg font-extrabold leading-tight">{winners.join(" & ") || "Ingen"}</div>
              <div className="text-xs uppercase tracking-wide text-muted">{winners.length > 1 ? "Vinnere" : "Vinner"}</div>
            </div>
          </div>
        ) : (
          <Stat label="Nisser igjen" value={String(hiding)} />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-4 py-2 text-center">
      <div className="font-display text-2xl font-extrabold text-gold tabular-nums">{value}</div>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
    </div>
  );
}

/**
 * The public standings. While sign-up is open, only the names of those who have signed up
 * are shown, so nobody can copy anyone else's picks. Only names reach the HTML.
 */
export function Standings({ board, tv = false, linkPlayers = true }: { board: SeasonBoard; tv?: boolean; linkPlayers?: boolean }) {
  const { season, rows } = board;
  if (picksAreOpen(season)) {
    return <SignupList names={rows.map((r) => r.playerName)} lockAt={season.picksLockAt} tv={tv} />;
  }
  return <Leaderboard rows={rows} tv={tv} linkPlayers={linkPlayers} finished={seasonFinished(season)} />;
}

function SignupList({ names, lockAt, tv }: { names: string[]; lockAt: Date | null; tv: boolean }) {
  const sorted = [...names].sort((a, b) => a.localeCompare(b, "nb"));
  return (
    <section>
      <h2 className={`mb-1 font-display font-extrabold ${tv ? "text-3xl" : "text-xl"}`}>Påmeldte ({sorted.length})</h2>
      <p className={`mb-4 text-muted ${tv ? "text-lg" : "text-sm"}`}>
        Gjettene holdes hemmelige til fristen går ut{lockAt && <> ({formatDateTime(lockAt)})</>}. Da vises tabellen.
      </p>
      {sorted.length === 0 ? (
        <p className="card p-6 text-muted">Ingen har gjettet ennå.</p>
      ) : (
        <ul className={`grid gap-2 ${tv ? "grid-cols-3 xl:grid-cols-4" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"}`}>
          {sorted.map((name) => (
            <li key={name} className={`card flex items-center gap-2 ${tv ? "px-4 py-3 text-xl" : "px-3 py-2"}`}>
              <span className="text-in" aria-hidden>✓</span>
              <span className="truncate font-medium">{name}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Diverging colour for a total: green above the median, red below, neutral at the median.
 * Returned as a tinted background (text stays in the light ink for contrast).
 */
function totalTint(total: number, median: number, min: number, max: number) {
  const t = total >= median ? (max > median ? (total - median) / (max - median) : 0) : -(median - total) / (median - min);
  const strength = Math.round(Math.abs(t) * 55);
  if (strength === 0) return "var(--pine-2)";
  return `color-mix(in oklab, var(${t > 0 ? "--in" : "--out"}) ${strength}%, var(--pine-2))`;
}

function median(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function Leaderboard({
  rows,
  tv = false,
  linkPlayers = true,
  finished = false,
}: {
  rows: LeaderboardRow[];
  tv?: boolean;
  linkPlayers?: boolean;
  finished?: boolean;
}) {
  if (rows.length === 0) {
    return <p className="card p-6 text-muted">Ingen har gjettet ennå.</p>;
  }
  const totals = rows.map((r) => r.total);
  const med = median(totals);
  const min = Math.min(...totals);
  const max = Math.max(...totals);

  return (
    <>
      <StatusLegend showWinner={finished} className={tv ? "mb-3 text-sm" : "mb-3"} />
      <ol className={tv ? "grid gap-2 xl:grid-cols-2" : "space-y-2"}>
        {rows.map((row) => (
          <li key={row.entryId} className={`card flex items-center gap-3 sm:gap-4 ${tv ? "px-5 py-3" : "px-3 py-3 sm:px-4"}`}>
            <Position position={row.position} tv={tv} />
            <div className="min-w-0 flex-1">
              {linkPlayers ? (
                <Link href={`/spiller/${row.entryId}`} className={`font-semibold hover:text-gold ${tv ? "text-2xl" : "text-lg"}`}>
                  {row.playerName}
                </Link>
              ) : (
                <span className={`font-semibold ${tv ? "text-2xl" : "text-lg"}`}>{row.playerName}</span>
              )}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {row.picks.map((p) => (
                  <PickChip key={p.rank} pick={p} tv={tv} />
                ))}
                {row.sideBetPoints > 0 && (
                  <span className={`rounded-full border border-gold/60 px-2 py-0.5 font-medium text-gold ${tv ? "text-base" : "text-xs"}`}>
                    Sideveddemål +{row.sideBetPoints}
                  </span>
                )}
              </div>
            </div>
            <div
              className={`ml-auto shrink-0 rounded-xl text-center font-display font-extrabold tabular-nums text-snow ${
                tv ? "min-w-24 px-3 py-1 text-4xl" : "min-w-16 px-2 py-1 text-2xl"
              }`}
              style={{ background: totalTint(row.total, med, min, max) }}
              title={`Median: ${med}`}
            >
              {row.total}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function Position({ position, tv }: { position: number; tv: boolean }) {
  const medal = medalStyles[position - 1];
  return (
    <div
      aria-label={`Plass ${position}`}
      className={`flex shrink-0 items-center justify-center rounded-full font-display font-extrabold tabular-nums ${
        tv ? "h-12 w-12 text-2xl" : "h-9 w-9 text-lg"
      } ${medal ?? "text-muted"}`}
    >
      {position}
    </div>
  );
}

function PickChip({ pick, tv }: { pick: LeaderboardRow["picks"][number]; tv: boolean }) {
  const detail =
    pick.status === "out" ? `Ute luke ${pick.contestantScore}` : pick.status === "winner" ? "Vinner" : "Fortsatt med";
  return (
    <span
      title={`${pick.contestantName}: ${detail} · ${pick.multiplier} × ${pick.contestantScore} = ${pick.points}`}
      className={`inline-flex items-center gap-1 rounded-full font-medium ${tv ? "px-2.5 py-0.5 text-base" : "px-2 py-0.5 text-xs"} ${statusFill[pick.status]}`}
    >
      <StatusIcon status={pick.status} size={tv ? "lg" : "sm"} />
      <span className="opacity-75">{pick.multiplier}×</span>
      <span>{pick.contestantName}</span>
      <span className="font-bold tabular-nums">{pick.points}</span>
      <span className="sr-only">({statusLabel[pick.status]})</span>
    </span>
  );
}
