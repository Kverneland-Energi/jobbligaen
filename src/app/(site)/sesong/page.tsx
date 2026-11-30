import Link from "next/link";
import type { Metadata } from "next";
import { listSeasons } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tidligere år" };

export default async function SeasonsPage() {
  const seasons = await listSeasons();
  return (
    <>
      <h1 className="mb-6 font-display text-3xl font-extrabold">Sesonger</h1>
      <ul className="grid gap-2 sm:grid-cols-2">
        {seasons.map((s) => (
          <li key={s.id}>
            <Link href={`/sesong/${s.year}`} className="card block p-4 hover:border-gold/60">
              <div className="text-sm text-gold">{s.year}{s.isActive && " · pågår"}</div>
              <div className="font-display text-xl font-extrabold">{s.title}</div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
