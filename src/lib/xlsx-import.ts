import * as XLSX from "xlsx";

/**
 * Parses the legacy "Jobbligaen" workbook layout:
 * - Data!A2:A..  contestant names, Data!D found-on-day, Data!F2 current day
 * - Data!A28:B.. side bet questions and outcomes (1/0, blank = unresolved)
 * - Input!A2:F.. player name + 5 ranked picks; Input!G:L side bet answers ("Ja"/"Nei")
 */
export type ParsedWorkbook = {
  currentDay: number;
  contestants: { name: string; foundOnDay: number | null }[];
  sideBets: { question: string; outcome: boolean | null }[];
  entries: { playerName: string; picks: string[]; sideBetAnswers: (boolean | null)[] }[];
  /** Totals from the Display2 sheet, if present (for verification). */
  displayTotals: Map<string, number>;
};

const SIDE_BET_FIRST_ROW = 28;
const PICK_COLUMNS = ["B", "C", "D", "E", "F"];
const ANSWER_COLUMNS = ["G", "H", "I", "J", "K", "L"];

function cell(ws: XLSX.WorkSheet | undefined, addr: string): string | number | boolean | undefined {
  const v = ws?.[addr]?.v;
  if (typeof v === "string") {
    const t = v.trim();
    return t === "" ? undefined : t;
  }
  return v;
}

function num(v: unknown): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function yesNo(v: unknown): boolean | null {
  if (typeof v !== "string") return null;
  const t = v.toLowerCase();
  if (t === "ja") return true;
  if (t === "nei") return false;
  return null;
}

export function parseWorkbook(buf: Buffer | ArrayBuffer): ParsedWorkbook {
  const wb = XLSX.read(buf, { type: buf instanceof ArrayBuffer ? "array" : "buffer" });
  const data = wb.Sheets["Data"];
  const input = wb.Sheets["Input"];
  if (!data || !input) throw new Error("Workbook must contain 'Data' and 'Input' sheets");

  const contestants: ParsedWorkbook["contestants"] = [];
  for (let r = 2; cell(data, `A${r}`) !== undefined; r++) {
    contestants.push({ name: String(cell(data, `A${r}`)), foundOnDay: num(cell(data, `D${r}`)) });
  }

  const sideBets: ParsedWorkbook["sideBets"] = [];
  for (let r = SIDE_BET_FIRST_ROW; cell(data, `A${r}`) !== undefined; r++) {
    const raw = cell(data, `B${r}`);
    sideBets.push({
      question: String(cell(data, `A${r}`)),
      outcome: raw === undefined ? null : Boolean(Number(raw)),
    });
  }

  const entries: ParsedWorkbook["entries"] = [];
  for (let r = 2; cell(input, `A${r}`) !== undefined; r++) {
    entries.push({
      playerName: String(cell(input, `A${r}`)),
      picks: PICK_COLUMNS.map((c) => cell(input, `${c}${r}`))
        .filter((v) => v !== undefined)
        .map(String),
      sideBetAnswers: ANSWER_COLUMNS.slice(0, sideBets.length).map((c) => yesNo(cell(input, `${c}${r}`))),
    });
  }

  const displayTotals = new Map<string, number>();
  const display = wb.Sheets["Display2"];
  for (let r = 2; display && cell(display, `A${r}`) !== undefined; r++) {
    const total = Number(cell(display, `G${r}`));
    if (Number.isFinite(total)) displayTotals.set(String(cell(display, `A${r}`)), total);
  }

  return {
    currentDay: num(cell(data, "F2")) ?? 0,
    contestants,
    sideBets,
    entries,
    displayTotals,
  };
}

/**
 * The spreadsheet records winners as "found" on the day after the last door (e.g. 25 of 24).
 * In the app a winner is anyone still hiding after the last door, so clear those days.
 */
export function normalizeForSeason(wb: ParsedWorkbook, totalDays: number) {
  return {
    currentDay: Math.min(wb.currentDay, totalDays),
    contestants: wb.contestants.map((c) => ({
      ...c,
      foundOnDay: c.foundOnDay !== null && c.foundOnDay > totalDays ? null : c.foundOnDay,
    })),
  };
}
