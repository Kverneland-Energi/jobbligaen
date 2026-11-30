import Link from "next/link";
import { SeasonHeader, Standings } from "@/components/leaderboard";
import { getCurrentSeason, loadPublicBoard, picksAreOpen } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const season = await getCurrentSeason();
  if (!season) {
    return <p className="card p-6 text-muted">Ingen sesong er satt opp ennå. Opprett en i adminpanelet.</p>;
  }
  const board = await loadPublicBoard(season);
  const open = picksAreOpen(season);

  return (
    <>
      <SeasonHeader board={board} />
      {open && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 border-gold/40 p-4">
          <p>
            Du kan gjette
            {season.picksLockAt && (
              <> fram til <strong>{formatDateTime(season.picksLockAt)}</strong></>
            )}
            .
          </p>
          <Link href="/bli-med" className="btn">Gjett nå</Link>
        </div>
      )}
      <Standings board={board} />
    </>
  );
}
