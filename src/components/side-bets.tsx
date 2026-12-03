import type { SeasonBoard } from "@/lib/data";
import { seasonFinished } from "@/lib/scoring";

type SideBet = SeasonBoard["sideBets"][number];

/**
 * Status of each side bet, for the TV beside the podium. A bet stands as "Nei" until the admin
 * records that it happened. One with no outcome set at all is shown as "Uavklart", because it
 * scores nothing for anyone until it is set.
 */
export function SideBetsPanel({
  board,
  className = "",
}: {
  board: SeasonBoard;
  className?: string;
}) {
  const { season, sideBets } = board;
  const finished = seasonFinished(season);

  return (
    <section
      aria-label="Sideveddemål"
      className={`card px-4 py-3 ${className}`}
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold">Sideveddemål</h2>
        <span className="text-sm text-gold">
          +{season.sideBetPoints} p for riktig svar
        </span>
      </div>
      <ul className="space-y-1">
        {sideBets.map((bet) => (
          <li
            key={bet.id}
            className="flex items-center gap-3 text-base leading-snug"
          >
            <span className="min-w-0 flex-1">{bet.question}</span>
            <BetStatus outcome={bet.outcome} />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">
        {finished
          ? "Det som ikke ble bekreftet, endte som «nei»."
          : "Teller som «nei» til det motsatte er bevist."}
      </p>
    </section>
  );
}

function BetStatus({ outcome }: { outcome: SideBet["outcome"] }) {
  const [label, style] =
    outcome === true
      ? ["Ja", "bg-gold text-night"]
      : outcome === false
        ? ["Nei", "border border-line text-muted"]
        : ["Uavklart", "border border-dashed border-line text-muted"];
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 text-sm font-semibold ${style}`}
    >
      {label}
    </span>
  );
}
