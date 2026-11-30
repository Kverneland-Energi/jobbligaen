import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { getSeasonById, loadSeasonBoard, picksAreOpen } from "@/lib/data";
import { formatDateTime, toOsloLocalInput } from "@/lib/format";
import { isFound } from "@/lib/scoring";
import {
  addContestants,
  addSideBet,
  deleteContestant,
  deleteEntry,
  deleteSideBet,
  recordDay,
  setActiveSeason,
  updateContestant,
  updateSeasonSettings,
  updateSideBet,
} from "../../actions";

export const dynamic = "force-dynamic";

export default async function AdminSeasonPage({ params }: { params: Promise<{ id: string }> }) {
  const season = await getSeasonById(Number((await params).id));
  if (!season) notFound();
  const { contestants, sideBets, rows } = await loadSeasonBoard(season);
  const hiding = contestants.filter((c) => !isFound(c, season.currentDay));
  const nextDay = Math.min(season.currentDay + 1, season.totalDays);
  const open = picksAreOpen(season);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-muted hover:text-snow">← Sesonger</Link>
          <h1 className="font-display text-3xl font-extrabold">{season.title} {season.year}</h1>
          <p className="text-sm text-muted">
            Luke {season.currentDay}/{season.totalDays} · {rows.length} spillere · gjetting {open ? "åpen" : "stengt"}
            {season.picksLockAt && ` (frist ${formatDateTime(season.picksLockAt)})`}
          </p>
        </div>
        {season.isActive && (
          <Link href="/qr" className="btn-ghost">Vis QR-kode</Link>
        )}
        {!season.isActive && (
          <form action={setActiveSeason.bind(null, season.id)}><button className="btn-ghost">Gjør aktiv</button></form>
        )}
      </div>

      {/* Daily update */}
      <section className="card border-gold/50 p-5">
        <h2 className="mb-1 font-display text-xl font-extrabold">Dagens luke</h2>
        <p className="mb-4 text-sm text-muted">
          Velg luke og hvem som røk ut, og lagre. Tabellen oppdateres med en gang. Når luke {season.totalDays} er lagret, blir de som er igjen
          vinnere og får {season.totalDays + 1} poeng.
        </p>
        <form key={season.currentDay} action={recordDay.bind(null, season.id)} className="space-y-4">
          <div className="flex items-center gap-3">
            <label htmlFor="day" className="font-semibold">Luke</label>
            <input id="day" name="day" type="number" min={0} max={season.totalDays} defaultValue={nextDay} className="field w-24" />
          </div>
          <fieldset>
            <legend className="label">Røk ut i denne luken</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {hiding.map((c) => (
                <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 has-[:checked]:border-berry has-[:checked]:bg-berry/20">
                  <input type="checkbox" name="found" value={c.id} className="accent-[var(--berry)]" />
                  {c.name}
                </label>
              ))}
              {hiding.length === 0 && <p className="text-muted">Ingen nisser igjen.</p>}
            </div>
          </fieldset>
          <button className="btn">Lagre luke</button>
        </form>
      </section>

      {/* Side bets */}
      <section className="card p-5">
        <h2 className="mb-4 font-display text-xl font-extrabold">Sideveddemål</h2>
        <ul className="space-y-2">
          {sideBets.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-2">
              <form key={`${b.question}|${b.outcome}`} action={updateSideBet.bind(null, b.id)} className="flex flex-1 flex-wrap items-center gap-2">
                <input name="question" defaultValue={b.question} className="field min-w-48 flex-1" aria-label="Spørsmål" />
                <select name="outcome" defaultValue={b.outcome === null ? "" : b.outcome ? "ja" : "nei"} className="field w-40" aria-label="Fasit">
                  <option value="">Ikke avgjort</option>
                  <option value="ja">Ja</option>
                  <option value="nei">Nei</option>
                </select>
                <button className="btn-ghost">Lagre</button>
              </form>
              <form action={deleteSideBet.bind(null, b.id)}>
                <ConfirmButton message={`Slette «${b.question}»? Svarene på dette sideveddemålet slettes også.`}>Slett</ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
        <form action={addSideBet.bind(null, season.id)} className="mt-4 flex gap-2">
          <input name="question" placeholder="Nytt sideveddemål…" className="field" required />
          <button className="btn-ghost shrink-0">Legg til</button>
        </form>
      </section>

      {/* Contestants */}
      <section className="card p-5">
        <h2 className="mb-1 font-display text-xl font-extrabold">Deltakere</h2>
        <p className="mb-4 text-sm text-muted">Tom «ute luke» betyr at nissen fortsatt er med. Tøm feltet hvis en nisse kommer tilbake, og bruk det for å rette feil.</p>
        <ul className="grid gap-2 md:grid-cols-2">
          {contestants.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <form key={`${c.name}|${c.foundOnDay}`} action={updateContestant.bind(null, c.id)} className="flex flex-1 items-center gap-2">
                <input name="name" defaultValue={c.name} className="field" aria-label="Navn" />
                <input name="foundOnDay" type="number" min={1} max={season.totalDays} defaultValue={c.foundOnDay ?? ""} placeholder="–" className="field w-20" aria-label={`Ute luke for ${c.name}`} />
                <button className="btn-ghost">Lagre</button>
              </form>
              <form action={deleteContestant.bind(null, c.id)}>
                <ConfirmButton message={`Slette ${c.name}? Gjett som inneholder nissen mister dette valget.`}>✕</ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
        <form action={addContestants.bind(null, season.id)} className="mt-4 space-y-2">
          <label htmlFor="names" className="label">Legg til deltakere (én per linje)</label>
          <textarea id="names" name="names" rows={3} className="field" />
          <button className="btn-ghost">Legg til</button>
        </form>
      </section>

      {/* Entries */}
      <section id="gjett" className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold">Gjett ({rows.length})</h2>
          <Link href={`/admin/sesong/${season.id}/gjett/ny`} className="btn-ghost">+ Nytt gjett</Link>
        </div>
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.entryId} className="flex flex-wrap items-center gap-3 py-2">
              <span className="w-8 text-muted tabular-nums">{r.position}.</span>
              <span className="flex-1 font-medium">{r.playerName}</span>
              <span className="text-sm text-muted">{r.picks.map((p) => p.contestantName).join(", ")}</span>
              <span className="w-12 text-right font-semibold tabular-nums text-gold">{r.total}</span>
              <Link href={`/admin/sesong/${season.id}/gjett/${r.entryId}`} className="btn-ghost">Rediger</Link>
              <form action={deleteEntry.bind(null, r.entryId)}>
                <ConfirmButton message={`Slette gjettene til ${r.playerName}?`}>Slett</ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </section>

      {/* Settings */}
      <section className="card p-5">
        <h2 className="mb-4 font-display text-xl font-extrabold">Innstillinger</h2>
        <form
          key={[season.title, season.currentDay, season.totalDays, season.sideBetPoints, season.picksLockAt?.toISOString()].join("|")}
          action={updateSeasonSettings.bind(null, season.id)}
          className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label" htmlFor="title">Tittel</label><input id="title" name="title" defaultValue={season.title} className="field" /></div>
          <div><label className="label" htmlFor="currentDay">Nåværende luke</label><input id="currentDay" name="currentDay" type="number" min={0} max={31} defaultValue={season.currentDay} className="field" /></div>
          <div><label className="label" htmlFor="totalDays">Antall luker</label><input id="totalDays" name="totalDays" type="number" min={1} max={31} defaultValue={season.totalDays} className="field" /></div>
          <div><label className="label" htmlFor="picksLockAt">Frist for å gjette (norsk tid)</label><input id="picksLockAt" name="picksLockAt" type="datetime-local" defaultValue={toOsloLocalInput(season.picksLockAt)} className="field" /></div>
          <div><label className="label" htmlFor="sideBetPoints">Poeng per sideveddemål</label><input id="sideBetPoints" name="sideBetPoints" type="number" min={0} defaultValue={season.sideBetPoints} className="field" /></div>
          <div className="text-sm text-muted sm:col-span-2">Faktorer: {season.multipliers.map((m) => `${m}×`).join(", ")}</div>
          <div><button className="btn">Lagre innstillinger</button></div>
        </form>
      </section>
    </div>
  );
}
