import type { ContestantStatus } from "@/lib/scoring";

export function Crown({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M3 7.5l4.5 4L12 4l4.5 7.5 4.5-4-1.8 10.5H4.8L3 7.5z" />
      <rect x="4.8" y="19" width="14.4" height="2" rx="1" />
    </svg>
  );
}

function OutIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export const statusLabel: Record<ContestantStatus, string> = {
  hiding: "Med videre",
  out: "Ute",
  winner: "Vinner",
};

/** Fill + text colour per status. Text stays dark/light ink for contrast, never the status hue. */
export const statusFill: Record<ContestantStatus, string> = {
  hiding: "bg-in text-night",
  out: "bg-out text-snow",
  winner: "bg-gold text-night ring-2 ring-gold/40",
};

export function StatusIcon({ status, size = "sm" }: { status: ContestantStatus; size?: "sm" | "lg" }) {
  if (status === "winner") return <Crown className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />;
  if (status === "out") return <OutIcon className={size === "lg" ? "h-4 w-4" : "h-3 w-3"} />;
  return null;
}

/** Small key explaining the pill colours, so the colours are never the only cue. */
export function StatusLegend({
  showWinner,
  showSideBets = false,
  large = false,
  className = "",
}: {
  showWinner: boolean;
  /** Explain the J/N side-bet letters too. */
  showSideBets?: boolean;
  /** TV size: bigger text and swatches. */
  large?: boolean;
  className?: string;
}) {
  const items: ContestantStatus[] = showWinner ? ["winner", "out"] : ["hiding", "out"];
  return (
    <ul className={`flex flex-wrap items-center gap-y-1 text-muted ${large ? "gap-x-6 text-lg" : "gap-x-4 text-xs"} ${className}`}>
      {items.map((s) => (
        <li key={s} className={`flex items-center ${large ? "gap-2" : "gap-1.5"}`}>
          <span className={`inline-flex items-center justify-center rounded-full px-1 ${large ? "h-6 min-w-9" : "h-4 min-w-6"} ${statusFill[s]}`}>
            <StatusIcon status={s} size={large ? "lg" : "sm"} />
          </span>
          {statusLabel[s]}
        </li>
      ))}
      <li className={`flex items-center ${large ? "gap-2" : "gap-1.5"}`}>
        <span className={`rounded-full bg-gradient-to-r from-out via-pine-2 to-in ${large ? "h-4 w-9" : "h-3 w-6"}`} aria-hidden />
        Totalpoeng: under / over medianen
      </li>
      {showSideBets && (
        <li className={`flex items-center ${large ? "gap-2" : "gap-1.5"}`}>
          <span className="inline-flex gap-0.5" aria-hidden>
            <span className={`inline-flex items-center justify-center rounded-full bg-in font-bold leading-none text-night ${large ? "h-5 w-5 text-sm" : "h-4 w-4 text-[10px]"}`}>J</span>
            <span className={`inline-flex items-center justify-center rounded-full bg-out font-bold leading-none text-snow ${large ? "h-5 w-5 text-sm" : "h-4 w-4 text-[10px]"}`}>N</span>
          </span>
          Sideveddemål (Ja/Nei): riktig / feil
        </li>
      )}
    </ul>
  );
}
