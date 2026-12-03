import type { Metadata, Viewport } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { Logo } from "@/components/logo";
import { SeasonHeader, Standings } from "@/components/leaderboard";
import { getCurrentSeason, loadPublicBoard } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "TV" };

/**
 * Lay the TV page out at a fixed 1920 px (full HD) width on every device, so a phone in landscape
 * scales the whole page down to fit instead of reflowing it. Mirrored to a big screen, it then
 * looks like the TV itself. initialScale 0 drops Next's default "initial-scale=1", which would
 * show the page at full size and make the phone scroll sideways. Desktop and TV browsers ignore
 * the viewport tag, so they are unchanged.
 */
export const viewport: Viewport = { width: 1920, initialScale: 0 };

export default async function TvPage() {
  const season = await getCurrentSeason();
  if (!season) return <p className="p-10 text-2xl">Ingen sesong er satt opp ennå.</p>;
  const board = await loadPublicBoard(season);
  return (
    // One screen tall (less the fairy lights), so the table can be fitted below the podium. lvh is
    // the height with a phone's address bar hidden: the page is a little taller than the screen
    // while the bar shows, so a swipe scrolls the bar away and the page then fills the screen.
    // Desktop and TV browsers have no such bar, so lvh is the same as the window height there.
    <main className="flex h-[calc(100lvh-2rem)] flex-col overflow-hidden px-6 py-4 lg:px-10">
      <AutoRefresh seconds={30} />
      <SeasonHeader board={board} compact leading={<Logo height={56} />} />
      <Standings board={board} tv linkPlayers={false} />
    </main>
  );
}
