import Link from "next/link";
import { Fragment } from "react";
import { picksAreOpen, type SeasonBoard } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { contestantStatus, seasonFinished, type LeaderboardRow } from "@/lib/scoring";
import { FitToHeight } from "./fit-to-height";
import { SideBetsPanel } from "./side-bets";
import { Crown, StatusIcon, StatusLegend, statusFill, statusLabel } from "./status";

const medalStyles = [
  "bg-gold text-night", // gold
  "bg-[#c9d1d6] text-night", // silver
  "bg-[#c47f45] text-night", // bronze
];

/**
 * Season title with the door count and nisser left (or the winners) on the right.
 * `leading` (e.g. the logo on the TV) goes before the title on the same row.
 */
export function SeasonHeader({
  board,
  compact = false,
  leading,
}: {
  board: SeasonBoard;
  compact?: boolean;
  leading?: React.ReactNode;
}) {
  const { season, contestants } = board;
  const finished = seasonFinished(season);
  const statuses = contestants.map((c) => ({ c, status: contestantStatus(c, season) }));
  const hiding = statuses.filter((s) => s.status === "hiding").length;
  const winners = statuses.filter((s) => s.status === "winner").map((s) => s.c.name);

  return (
    <div className={`flex flex-wrap justify-between gap-4 ${leading ? "items-center" : "items-end"} ${compact ? "mb-3" : "mb-6"}`}>
      <div className="flex items-center gap-6">
        {leading}
        <div>
          <p className="text-sm uppercase tracking-widest text-gold">Jobbligaen {season.year}</p>
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{season.title}</h1>
        </div>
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
    const list = <SignupList names={rows.map((r) => r.playerName)} lockAt={season.picksLockAt} tv={tv} />;
    return tv ? <FitToHeight className="min-h-0 flex-1">{list}</FitToHeight> : list;
  }
  // Before the first door everyone has 0 and shares first place, so a podium says nothing yet.
  const showPodium = season.currentDay > 0 && rows.length > 0;
  const finished = seasonFinished(season);
  // On the site everyone stays in the table so their picks stay visible.
  const tableRows = showPodium && tv ? rows.filter((r) => r.position > PODIUM_PLACES) : rows;
  const table = (
    <Leaderboard
      rows={tableRows}
      tv={tv}
      linkPlayers={linkPlayers}
      finished={finished}
      hideEmpty={showPodium}
      // On the TV the legend sits outside the shrink-to-fit area so it keeps its size.
      showLegend={!tv}
    />
  );
  return (
    <>
      {showPodium &&
        (tv ? (
          // Podium in the middle, side bets in the free space to its left, only as wide as they need.
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_minmax(0,56rem)_minmax(0,1fr)] items-end gap-6">
            {board.sideBets.length > 0 ? <SideBetsPanel board={board} className="w-fit max-w-full justify-self-start" /> : <div />}
            <Podium rows={rows} tv linkPlayers={linkPlayers} className="" />
          </div>
        ) : (
          <Podium rows={rows} linkPlayers={linkPlayers} />
        ))}
      {tv ? (
        // The TV has no room to repeat the podium, and the rest of the table is shrunk to fit the screen.
        <>
          {tableRows.length > 0 && (
            <StatusLegend showWinner={finished} showSideBets={board.sideBets.length > 0} large className="mb-3" />
          )}
          <FitToHeight className="min-h-0 flex-1">{table}</FitToHeight>
        </>
      ) : (
        table
      )}
    </>
  );
}

const PODIUM_PLACES = 3;
/** Names shown per step before the rest are cut off. */
const PODIUM_NAMES = 3;
/** Step heights for 1st, 2nd and 3rd place. */
// Minimum heights, so a step grows rather than clipping its place and points. The shortest step
// still fits both (site: ~74 px of content, TV: ~100 px).
const podiumStepHeight = { site: ["min-h-36", "min-h-28", "min-h-20"], tv: ["min-h-36", "min-h-30", "min-h-26"] };

/**
 * The top three places as a podium (2nd, 1st, 3rd). Positions are dense, so several players
 * can share a step. Up to PODIUM_NAMES of them are listed above it on one wrapping line, with
 * "Delt (N)" when the place is shared. Everyone on a step has the same total.
 */
export function Podium({
  rows,
  tv = false,
  linkPlayers = true,
  className = tv ? "mb-4" : "mb-8",
}: {
  rows: LeaderboardRow[];
  tv?: boolean;
  linkPlayers?: boolean;
  className?: string;
}) {
  const places = [2, 1, 3]
    .map((position) => ({ position, players: rows.filter((r) => r.position === position) }))
    .filter((p) => p.players.length > 0);

  return (
    <section aria-label="Pallen" className={className}>
      <ol className={`mx-auto grid max-w-4xl items-end ${tv ? "gap-4" : "gap-2 sm:gap-3"}`} style={{ gridTemplateColumns: `repeat(${places.length}, minmax(0, 1fr))` }}>
        {places.map(({ position, players }) => (
          <li key={position} className="flex flex-col items-stretch" aria-label={`Plass ${position}`}>
            {position === 1 && <Crown className={`mx-auto mb-1 text-gold ${tv ? "h-10 w-10" : "h-7 w-7"}`} />}
            <p
              className={`mb-2 text-center font-semibold leading-snug ${position === 1 ? (tv ? "text-3xl" : "text-lg sm:text-xl") : tv ? "text-2xl" : "text-base sm:text-lg"}`}
              title={players.length > PODIUM_NAMES ? players.map((r) => r.playerName).join(", ") : undefined}
            >
              {players.slice(0, PODIUM_NAMES).map((row, i) => (
                <Fragment key={row.entryId}>
                  {i > 0 && ", "}
                  {linkPlayers ? (
                    <Link href={`/spiller/${row.entryId}`} className="hover:text-gold">{row.playerName}</Link>
                  ) : (
                    row.playerName
                  )}
                </Fragment>
              ))}
              {players.length > PODIUM_NAMES && <span className="text-muted"> …</span>}
              {players.length > 1 && (
                <span className={`ml-2 inline-block whitespace-nowrap rounded-full border border-line px-2 align-middle font-medium text-muted ${tv ? "text-lg" : "text-xs"}`}>
                  Delt ({players.length})
                </span>
              )}
            </p>
            <div
              className={`flex flex-col items-center justify-start rounded-t-2xl py-2 ${medalStyles[position - 1]} ${podiumStepHeight[tv ? "tv" : "site"][position - 1]}`}
            >
              <span className={`font-display font-extrabold leading-none tabular-nums ${tv ? "text-5xl" : "text-3xl"}`}>{position}</span>
              <span className={`mt-1 font-display font-bold tabular-nums opacity-80 ${tv ? "text-2xl" : "text-base"}`}>
                {players[0].total} p
              </span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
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
  hideEmpty = false,
  showLegend = true,
}: {
  rows: LeaderboardRow[];
  tv?: boolean;
  linkPlayers?: boolean;
  finished?: boolean;
  /** Render nothing (instead of the "no entries" note) when there are no rows. */
  hideEmpty?: boolean;
  showLegend?: boolean;
}) {
  if (rows.length === 0) {
    return hideEmpty ? null : <p className="card p-6 text-muted">Ingen har gjettet ennå.</p>;
  }
  const totals = rows.map((r) => r.total);
  const med = median(totals);
  const min = Math.min(...totals);
  const max = Math.max(...totals);

  return (
    <>
      {showLegend && (
        <StatusLegend showWinner={finished} showSideBets={rows[0].sideBets.length > 0} large={tv} className="mb-3" />
      )}
      {/* On wide TVs: two columns filled top-to-bottom, left column first, then the right. */}
      <ol
        className={tv ? "grid gap-2 xl:grid-flow-col xl:grid-cols-2 xl:grid-rows-(--tv-rows)" : "space-y-2"}
        style={tv ? ({ "--tv-rows": `repeat(${Math.ceil(rows.length / 2)}, auto)` } as React.CSSProperties) : undefined}
      >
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
                {row.sideBets.length > 0 && <SideBetAnswers row={row} tv={tv} />}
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

/** Fill for an answer letter: correct, wrong, or not decided yet. */
const answerFill = {
  correct: "bg-in text-night",
  wrong: "bg-out text-snow",
  open: "border border-line text-muted",
};

/** The player's side-bet answers as J/N letters, coloured by whether they were right, and the points. */
function SideBetAnswers({ row, tv }: { row: LeaderboardRow; tv: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border border-gold/60 font-medium ${tv ? "py-0.5 pl-1 pr-2.5 text-base" : "py-0.5 pl-0.5 pr-2 text-xs"}`}
      aria-label={`Sideveddemål: ${row.sideBetPoints} poeng`}
    >
      {row.sideBets.map((b) => {
        const result = b.outcome === null || b.answer === null ? "open" : b.answer === b.outcome ? "correct" : "wrong";
        const answer = b.answer === null ? "Ikke svart" : b.answer ? "Ja" : "Nei";
        const outcome = b.outcome === null ? "ikke avgjort" : b.outcome ? "ja" : "nei";
        return (
          <span
            key={b.sideBetId}
            title={`${b.question}: ${answer} (fasit: ${outcome})`}
            className={`inline-flex items-center justify-center rounded-full font-bold leading-none ${tv ? "h-5 w-5 text-sm" : "h-4 w-4 text-[10px]"} ${answerFill[result]}`}
          >
            {b.answer === null ? "–" : b.answer ? "J" : "N"}
          </span>
        );
      })}
      <span className={`ml-1 font-bold tabular-nums ${row.sideBetPoints > 0 ? "text-gold" : "text-muted"}`}>+{row.sideBetPoints}</span>
    </span>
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
