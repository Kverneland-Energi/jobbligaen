import type { Metadata } from "next";
import Link from "next/link";
import { AutoRefresh } from "@/components/auto-refresh";
import { Logo } from "@/components/logo";
import { QrCode } from "@/components/qr-code";
import { getCurrentSeason, loadPublicBoard, picksAreOpen } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Bli med" };

/** Full-screen page for the lunchroom screen: scan to join and submit your guesses. */
export default async function QrPage() {
  const season = await getCurrentSeason();
  const base = await getSiteUrl();
  const open = season ? picksAreOpen(season) : false;
  const board = season ? await loadPublicBoard(season) : null;

  // While guessing is open the code goes to the form; afterwards it goes to the leaderboard.
  const target = open ? `${base}/bli-med` : `${base}/`;
  const shownUrl = target.replace(/^https?:\/\//, "");

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-2rem)] max-w-6xl flex-col px-6 py-6">
      <AutoRefresh seconds={30} />
      <Link href="/" aria-label="Til forsiden">
        <Logo height={56} />
      </Link>

      <div className="grid flex-1 items-center gap-10 py-8 md:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6 text-center md:text-left">
          {season && <p className="text-sm uppercase tracking-widest text-gold sm:text-base">Jobbligaen {season.year} · {season.title}</p>}
          <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-6xl">
            {open ? "Skann og gjett!" : "Skann og følg tabellen"}
          </h1>
          {open ? (
            <ol className="mx-auto max-w-md space-y-3 text-left text-lg sm:text-xl md:mx-0">
              <Step n={1}>Skann koden med kameraet på mobilen.</Step>
              <Step n={2}>Velg de fem nissene du tror blir med lengst.</Step>
              <Step n={3}>Svar på sideveddemålene og send inn.</Step>
            </ol>
          ) : (
            <p className="text-lg text-muted sm:text-xl">Gjettingen er stengt. Se hvem som leder, og hvilke nisser som er igjen.</p>
          )}
          {open && season?.picksLockAt && (
            <p className="text-lg sm:text-xl">
              Frist: <strong className="text-gold">{formatDateTime(season.picksLockAt)}</strong>
            </p>
          )}
          {open && board && (
            <p className="text-muted sm:text-lg">
              {board.rows.length === 0 ? "Ingen har gjettet ennå. Bli den første!" : `${board.rows.length} har allerede gjettet.`}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center gap-4">
          <QrCode
            value={target}
            label={open ? "QR-kode til siden for å gjette" : "QR-kode til tabellen"}
            className="w-full max-w-[min(80vw,28rem)] overflow-hidden rounded-3xl bg-white p-3 shadow-2xl shadow-black/40 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
          />
          <p className="break-all text-center font-mono text-sm text-muted sm:text-base">{shownUrl}</p>
        </div>
      </div>
    </main>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-berry font-display font-extrabold text-white">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  );
}
