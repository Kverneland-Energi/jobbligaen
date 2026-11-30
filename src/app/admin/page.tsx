import Link from "next/link";
import { listSeasons } from "@/lib/data";
import { createSeason, setActiveSeason } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const seasons = await listSeasons();
  const nextYear = Math.max(new Date().getFullYear(), ...seasons.map((s) => s.year + 1));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
      <section>
        <h1 className="mb-4 font-display text-2xl font-extrabold">Sesonger</h1>
        <ul className="space-y-2">
          {seasons.map((s) => (
            <li key={s.id} className="card flex items-center justify-between gap-3 p-4">
              <Link href={`/admin/sesong/${s.id}`} className="hover:text-gold">
                <div className="text-sm text-gold">{s.year}</div>
                <div className="font-semibold">{s.title}</div>
              </Link>
              {s.isActive ? (
                <span className="rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-gold">Aktiv</span>
              ) : (
                <form action={setActiveSeason.bind(null, s.id)}><button className="btn-ghost">Gjør aktiv</button></form>
              )}
            </li>
          ))}
          {seasons.length === 0 && <li className="text-muted">Ingen sesonger ennå.</li>}
        </ul>
      </section>

      <section className="card p-5">
        <h2 className="mb-4 font-display text-xl font-extrabold">Ny sesong</h2>
        <form action={createSeason} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="year">År</label><input id="year" name="year" type="number" defaultValue={nextYear} required className="field" /></div>
            <div><label className="label" htmlFor="totalDays">Antall luker</label><input id="totalDays" name="totalDays" type="number" defaultValue={24} min={1} max={31} className="field" /></div>
          </div>
          <div><label className="label" htmlFor="title">Tittel (julekalender)</label><input id="title" name="title" required className="field" placeholder="Nissene i skjul" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="picksLockAt">Frist for å gjette (norsk tid)</label><input id="picksLockAt" name="picksLockAt" type="datetime-local" defaultValue={`${nextYear}-12-01T11:00`} className="field" /></div>
            <div><label className="label" htmlFor="sideBetPoints">Poeng per sideveddemål</label><input id="sideBetPoints" name="sideBetPoints" type="number" defaultValue={10} className="field" /></div>
          </div>
          <div><label className="label" htmlFor="contestants">Deltakere (én per linje)</label><textarea id="contestants" name="contestants" rows={6} className="field" /></div>
          <div><label className="label" htmlFor="sideBets">Sideveddemål (ett per linje)</label><textarea id="sideBets" name="sideBets" rows={4} className="field" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked className="accent-[var(--gold)]" /> Gjør til aktiv sesong</label>
          <button className="btn">Opprett sesong</button>
        </form>
      </section>
    </div>
  );
}
