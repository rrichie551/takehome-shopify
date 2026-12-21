// Small CSV reader and writer, plus importers for ad-spend and cost files.
import { isChannelId, type ChannelId } from "./channels";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(src);
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

function detectDelimiter(text: string): string {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const counts = [",", ";", "\t"].map((d) => [d, first.split(d).length] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 1 ? counts[0][0] : ",";
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows
    .map((r) =>
      r.map((v) => {
        const s = v == null ? "" : String(v);
        // Guard against spreadsheet formula injection.
        const safe = /^[=+\-@]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s;
        return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
      }).join(","),
    )
    .join("\r\n");
}

export function parseAmount(raw: string): number | null {
  if (raw == null) return null;
  let s = String(raw).trim().replace(/[^\d,.\-()]/g, "");
  if (!s) return null;
  const negative = /^\(.*\)$/.test(s) || s.startsWith("-");
  s = s.replace(/[()\-]/g, "");
  // "1.234,56" (European) vs "1,234.56"
  if (/,\d{1,2}$/.test(s) && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/,\d{1,2}$/.test(s) && !s.includes(".")) s = s.replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return negative ? -n : n;
}

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

export function parseDate(raw: string): string | null {
  const s = (raw || "").trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return fmt(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const a = +m[1], b = +m[2];
    // US exports use month/day; fall back to day/month when that can't be right.
    return a > 12 ? fmt(y, b, a) : fmt(y, a, b);
  }
  m = s.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/);
  if (m && MONTHS[m[1].toLowerCase()]) return fmt(+m[3], MONTHS[m[1].toLowerCase()], +m[2]);
  m = s.match(/^(\d{1,2}) ([A-Za-z]{3})[a-z]* (\d{4})/);
  if (m && MONTHS[m[2].toLowerCase()]) return fmt(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  return null;
}

function fmt(y: number, mo: number, d: number): string | null {
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export interface SpendImport {
  rows: { day: string; amount: number }[];
  dateColumn: string;
  spendColumn: string;
  skipped: number;
  guessedChannel: ChannelId | null;
}

const DATE_HEADERS = /^(day|date|reporting starts|reporting start|stat time day|by day|week|start date|time)$/i;
const SPEND_HEADERS = /^(amount spent.*|spend|cost|cost \(.*\)|total cost|amount|spend \(.*\)|amount spent)$/i;

/** Reads a daily ad-spend export from Meta, Google Ads, TikTok and similar tools. */
export function importSpendCsv(text: string): SpendImport {
  const all = parseCsv(text);
  // Google Ads exports start with a report title and date-range line.
  const headerIndex = all.findIndex((r) => r.some((c) => DATE_HEADERS.test(c.trim())) && r.some((c) => SPEND_HEADERS.test(c.trim())));
  if (headerIndex < 0) {
    throw new Error("We couldn't find a date column and a spend column. Export a daily report with columns like Day and Amount spent.");
  }
  const header = all[headerIndex].map((c) => c.trim());
  const di = header.findIndex((c) => DATE_HEADERS.test(c));
  const si = header.findIndex((c) => SPEND_HEADERS.test(c));
  const byDay = new Map<string, number>();
  let skipped = 0;
  for (const r of all.slice(headerIndex + 1)) {
    const day = parseDate(r[di] ?? "");
    const amount = parseAmount(r[si] ?? "");
    if (!day || amount == null) { skipped++; continue; }
    byDay.set(day, (byDay.get(day) ?? 0) + amount);
  }
  const joined = all.slice(0, headerIndex + 1).flat().join(" ").toLowerCase();
  let guessedChannel: ChannelId | null = null;
  if (/amount spent|reporting starts|ad set/.test(joined)) guessedChannel = "meta";
  else if (/stat time day|tiktok/.test(joined)) guessedChannel = "tiktok";
  else if (/google|campaign report|cost/.test(joined)) guessedChannel = "google";
  if (guessedChannel && !isChannelId(guessedChannel)) guessedChannel = null;
  return {
    rows: [...byDay.entries()].map(([day, amount]) => ({ day, amount: Math.round(amount * 100) / 100 })).sort((a, b) => a.day.localeCompare(b.day)),
    dateColumn: header[di],
    spendColumn: header[si],
    skipped,
    guessedChannel,
  };
}

/** Reads "sku,cost" style files. */
export function importCostCsv(text: string): { rows: { sku: string; cost: number }[]; skipped: number } {
  const all = parseCsv(text);
  if (all.length === 0) return { rows: [], skipped: 0 };
  const header = all[0].map((c) => c.trim().toLowerCase());
  let si = header.findIndex((c) => /^(sku|variant sku)$/.test(c));
  let ci = header.findIndex((c) => /^(cost|cost per item|unit cost|cogs|variant cost)$/.test(c));
  let body = all.slice(1);
  if (si < 0 || ci < 0) {
    si = 0; ci = 1; body = all;
  }
  const rows: { sku: string; cost: number }[] = [];
  let skipped = 0;
  for (const r of body) {
    const sku = (r[si] ?? "").trim();
    const cost = parseAmount(r[ci] ?? "");
    if (!sku || cost == null || cost < 0) { skipped++; continue; }
    rows.push({ sku, cost });
  }
  return { rows, skipped };
}
