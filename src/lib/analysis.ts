import type { Observation } from "./types";

const SEASONS = [
  { name: "Jilaal", months: [0, 1, 2], label: "Jan-Mar" },
  { name: "Gu", months: [3, 4, 5], label: "Apr-Jun" },
  { name: "Xagaa", months: [6, 7, 8], label: "Jul-Sep" },
  { name: "Deyr", months: [9, 10, 11], label: "Oct-Dec" },
];

/** Somali season containing the date, with its start date. */
export function currentSeason(asOf: string) {
  const d = new Date(asOf + "T00:00:00Z");
  const s = SEASONS[Math.floor(d.getUTCMonth() / 3)];
  const start = new Date(Date.UTC(d.getUTCFullYear(), s.months[0], 1)).toISOString().slice(0, 10);
  return { ...s, year: d.getUTCFullYear(), start, title: `${s.name} ${d.getUTCFullYear()} (${s.label})` };
}

/** Sum value and baseline per area. */
export function cumulative(rows: Observation[]) {
  const m = new Map<string, { value: number; baseline: number; n: number; last: string }>();
  for (const r of rows) {
    const e = m.get(r.areaCode) ?? { value: 0, baseline: 0, n: 0, last: "" };
    e.value += r.value;
    e.baseline += r.baseline ?? 0;
    e.n++;
    if (r.periodEnd > e.last) e.last = r.periodEnd;
    m.set(r.areaCode, e);
  }
  return m;
}

export function ensoState(oni: number) {
  if (oni >= 0.5) return { label: "El Niño conditions", tone: "warn" as const };
  if (oni <= -0.5) return { label: "La Niña conditions", tone: "warn" as const };
  return { label: "ENSO-neutral", tone: "neutral" as const };
}
