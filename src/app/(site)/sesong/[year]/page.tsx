import { notFound } from "next/navigation";
import { SeasonHeader, Standings } from "@/components/leaderboard";
import { getSeasonByYear, loadPublicBoard } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SeasonPage({ params }: { params: Promise<{ year: string }> }) {
  const season = await getSeasonByYear(Number((await params).year));
  if (!season) notFound();
  const board = await loadPublicBoard(season);
  return (
    <>
      <SeasonHeader board={board} />
      <Standings board={board} />
    </>
  );
}
