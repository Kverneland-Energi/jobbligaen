# Jobbligaen

Lunsjkonkurransen til julekalenderen: gjett, tabell og TV-visning.

**Regler:** Hver spiller rangerer 5 deltakere med faktor 5×, 4×, 3×, 2× og 1×. En nisse gir like mange poeng som antall luker den er med (luken den ryker ut, eller dagens luke). Nissene som er igjen etter siste luke er vinnere og får én luke ekstra (25 av 24). Hvert riktige sideveddemål (ja/nei) gir 10 poeng når fasiten er satt.

## Sider

| Side | Innhold |
|---|---|
| `/` | Tabell for aktiv sesong |
| `/tv` | Fullskjerm-tabell for lunsjrommet (oppdateres hvert 30. sekund) |
| `/deltakere` | Hvilke nisser som er igjen, og hvem som har røket ut |
| `/bli-med` | Spillerne gjetter og kan endre gjettene sine fram til fristen |
| `/spiller/[id]` | Poeng for én spiller, linje for linje |
| `/sesong` | Tidligere år |
| `/admin` | Dagens luke, sideveddemål, deltakere, gjett og innstillinger (passord) |

## Utvikling

```bash
cp .env.example .env.local    # sett ADMIN_PASSWORD og SESSION_SECRET
docker compose up -d          # lokal Postgres på port 5433
npm install
npm run db:migrate
npm run import -- jobbligaen_2025_nissene_i_skjul.xlsx --year 2025   # valgfritt: 2025-arkivet
npm run dev
```

- `npm test` kjører testene for poengberegningen. Når 2025-regnearket ligger i mappen, sjekkes det også at appen gir samme totaler som regnearket.
- `npm run db:generate` lager en ny migrering etter endringer i `src/db/schema.ts`.

## Deploy (Vercel + Neon)

1. Lag en Postgres-database (Vercel → Storage → Neon) og kopier tilkoblingsstrengen.
2. Importer repoet i Vercel og sett miljøvariablene `DATABASE_URL`, `ADMIN_PASSWORD` og `SESSION_SECRET` (`openssl rand -hex 32`).
3. Kjør migreringer mot produksjonsdatabasen fra din egen maskin: `DATABASE_URL=… npm run db:migrate`.
   Importer 2025 på samme måte om ønskelig.

## Hvert år

1. **Før 1. desember:** Admin → *Ny sesong*: tittel, frist, deltakere og sideveddemål. Huk av for «aktiv sesong».
2. Del lenken til `/bli-med`. Spillerne får en egen lenke til å endre gjettene sine fram til fristen.
3. **Hver dag:** Admin → *Dagens luke*: velg luken og hvem som røk ut, og lagre.
4. **Underveis eller til slutt:** sett fasit på sideveddemålene.

## Teknisk

Next.js 15 (App Router, server actions), Drizzle ORM + Postgres, Tailwind CSS v4, Vitest.
Poenglogikken ligger i `src/lib/scoring.ts` som rene funksjoner. Poeng lagres aldri, de beregnes ved hver visning.
