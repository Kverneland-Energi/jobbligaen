import type { Metadata } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { Logo } from "@/components/logo";
import { SeasonHeader, Standings } from "@/components/leaderboard";
import { getCurrentSeason, loadPublicBoard } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "TV" };

export default async function TvPage() {
  const season = await getCurrentSeason();
  if (!season) return <p className="p-10 text-2xl">Ingen sesong er satt opp ennå.</p>;
  const board = await loadPublicBoard(season);
  return (
    <main className="min-h-[calc(100dvh-2rem)] px-6 py-6 lg:px-10">
      <AutoRefresh seconds={30} />
      <Logo height={56} className="mb-4" />
      <SeasonHeader board={board} compact />
      <Standings board={board} tv linkPlayers={false} />
    </main>
  );
}
