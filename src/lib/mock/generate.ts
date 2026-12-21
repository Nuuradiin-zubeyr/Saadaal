// Deterministic synthetic data for the prototype.
// Every number produced here is FAKE. It only exists so the UI can be built
// and reviewed before real adapters (CHIRPS, NOAA, Open-Meteo, SWALIM ...)
// write into PostgreSQL. The same generator feeds prisma/seed.ts.

import type {
  IngestionRun, Observation, RiverReading, SeasonalOutlook, Warning,
} from "../types";
import { DISTRICTS, REGION_META, RIVER_STATIONS } from "./reference";

// ---------- helpers ----------
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rand(seed: string): number {
  let t = hash(seed) + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function gauss(seed: string): number {
  const u = Math.max(rand(seed + "a"), 1e-9);
  const v = rand(seed + "b");
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d));
const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

// Monthly share of annual rainfall by climate zone.
const MONTH_SHAPE: Record<string, number[]> = {
  south: [0.01, 0.01, 0.03, 0.17, 0.2, 0.07, 0.04, 0.02, 0.03, 0.16, 0.18, 0.08],
  central: [0.005, 0.005, 0.02, 0.2, 0.22, 0.03, 0.01, 0.01, 0.02, 0.22, 0.2, 0.06],
  northwest: [0.01, 0.02, 0.06, 0.15, 0.16, 0.05, 0.1, 0.17, 0.13, 0.09, 0.04, 0.02],
  northeast: [0.01, 0.01, 0.03, 0.2, 0.22, 0.03, 0.01, 0.02, 0.05, 0.2, 0.17, 0.05],
};

export interface Dekad { start: string; end: string; year: number; month: number; idx: number }

export function dekadsBetween(from: Date, asOf: Date): Dekad[] {
  const out: Dekad[] = [];
  for (let y = from.getUTCFullYear(), m = from.getUTCMonth(); ; m++) {
    if (m > 11) { m = 0; y++; }
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    for (let i = 0; i < 3; i++) {
      const s = utc(y, m, i * 10 + 1);
      const e = utc(y, m, i === 2 ? last : i * 10 + 10);
      if (e >= asOf) return out;
      out.push({ start: iso(s), end: iso(e), year: y, month: m, idx: i });
    }
  }
}

function seasonKey(year: number, month: number) {
  return `${year}-Q${Math.floor(month / 3)}`;
}

export interface MockDataset {
  asOf: string;
  observations: Observation[];
  riverReadings: RiverReading[];
  warnings: Warning[];
  outlooks: SeasonalOutlook[];
  runs: IngestionRun[];
}

export function generateMockData(asOfDate = new Date()): MockDataset {
  const asOf = utc(asOfDate.getUTCFullYear(), asOfDate.getUTCMonth(), asOfDate.getUTCDate());
  const start = utc(asOf.getUTCFullYear() - 2, 0, 1);
  const currentSeason = seasonKey(asOf.getUTCFullYear(), asOf.getUTCMonth());
  const obs: Observation[] = [];

  // Season performance factor per region (1 = normal). The current season is
  // made drier than normal in the south/centre so the UI has a story to show.
  const seasonFactor = (pcode: string, zone: string, key: string) => {
    if (key === currentSeason) {
      if (zone === "south") return 0.55 + rand(pcode + key) * 0.2;
      if (zone === "central") return 0.65 + rand(pcode + key) * 0.2;
      return 0.85 + rand(pcode + key) * 0.3;
    }
    return 0.65 + rand(pcode + key) * 0.75;
  };

  // ---------- rainfall (region + district + national) ----------
  const dekads = dekadsBetween(start, asOf);
  const regionRatio: Record<string, { start: string; ratio: number }[]> = {};
  const national: Record<string, { v: number; b: number; end: string }> = {};
  for (const r of REGION_META) {
    regionRatio[r.pcode] = [];
    for (const d of dekads) {
      const baseline = (r.annualMm * MONTH_SHAPE[r.zone][d.month]) / 3;
      const sf = seasonFactor(r.pcode, r.zone, seasonKey(d.year, d.month));
      let v = baseline * sf * Math.exp(0.45 * gauss(`${r.pcode}${d.start}`) - 0.1);
      if (baseline < 4 && rand(`${r.pcode}${d.start}z`) < 0.5) v = 0;
      v = r1(v);
      obs.push({ indicatorKey: "rainfall_dekad", level: "REGION", areaCode: r.pcode, periodStart: d.start, periodEnd: d.end, value: v, baseline: r1(baseline) });
      regionRatio[r.pcode].push({ start: d.start, ratio: baseline > 0 ? (v + 1) / (baseline + 1) : 1 });
      const n = (national[d.start] ??= { v: 0, b: 0, end: d.end });
      n.v += v / REGION_META.length;
      n.b += baseline / REGION_META.length;
      for (const dist of DISTRICTS.filter((x) => x.regionPcode === r.pcode)) {
        const df = 0.75 + rand(dist.pcode) * 0.5;
        const dv = r1(Math.max(0, v * df * (1 + 0.15 * gauss(dist.pcode + d.start))));
        obs.push({ indicatorKey: "rainfall_dekad", level: "DISTRICT", areaCode: dist.pcode, periodStart: d.start, periodEnd: d.end, value: dv, baseline: r1(baseline * df) });
      }
    }
  }
  for (const [s, n] of Object.entries(national)) {
    obs.push({ indicatorKey: "rainfall_dekad", level: "NATIONAL", areaCode: "SO", periodStart: s, periodEnd: n.end, value: r1(n.v), baseline: r1(n.b) });
  }

  // ---------- vegetation + agricultural stress (monthly, region) ----------
  const months: { start: string; end: string; m: number }[] = [];
  for (let y = start.getUTCFullYear(), m = 0; ; m++) {
    if (m > 11) { m = 0; y++; }
    const s = utc(y, m, 1), e = utc(y, m + 1, 0);
    if (e >= asOf) break;
    months.push({ start: iso(s), end: iso(e), m });
  }
  for (const r of REGION_META) {
    const ratios = regionRatio[r.pcode];
    for (const mo of months) {
      const window = ratios.filter((x) => x.start <= mo.end).slice(-6);
      const ratio = window.reduce((a, b) => a + b.ratio, 0) / Math.max(window.length, 1);
      const ndvi = Math.max(-0.3, Math.min(0.3, (ratio - 1) * 0.14 + 0.02 * gauss(r.pcode + mo.start + "n")));
      obs.push({ indicatorKey: "ndvi_anomaly", level: "REGION", areaCode: r.pcode, periodStart: mo.start, periodEnd: mo.end, value: r2(ndvi), baseline: 0 });
      const inSeason = [3, 4, 5, 6, 9, 10, 11, 0].includes(mo.m);
      if (inSeason) {
        const asi = Math.max(0, Math.min(95, (1.05 - ratio) * 85 + 8 * gauss(r.pcode + mo.start + "a")));
        obs.push({ indicatorKey: "asi", level: "REGION", areaCode: r.pcode, periodStart: mo.start, periodEnd: mo.end, value: Math.round(asi), baseline: null });
      }
    }
  }

  // ---------- ENSO (ONI) ----------
  const ONI = [
    1.8, 1.5, 1.1, 0.7, 0.4, 0.2, 0.0, -0.1, -0.2, -0.3, -0.4, -0.5,
    -0.6, -0.4, -0.2, -0.1, -0.1, -0.1, -0.1, -0.2, -0.3, -0.5, -0.5, -0.5,
    -0.3, -0.2, -0.1, 0.0, -0.1, -0.2, -0.4, -0.5, -0.6, -0.7, -0.8, -0.8,
  ];
  months.forEach((mo, i) => {
    obs.push({ indicatorKey: "enso_oni", level: "GLOBAL", areaCode: "GLOBAL", periodStart: mo.start, periodEnd: mo.end, value: ONI[i % ONI.length], baseline: 0 });
  });

  // ---------- 7-day rainfall forecast (daily, region) ----------
  for (const r of REGION_META) {
    for (let i = 1; i <= 7; i++) {
      const d = new Date(asOf.getTime() + i * 86400000);
      const clim = (r.annualMm * MONTH_SHAPE[r.zone][d.getUTCMonth()]) / 30;
      const v = rand(r.pcode + iso(d) + "f") < 0.55 ? 0 : clim * (0.5 + rand(r.pcode + iso(d)) * 2);
      obs.push({ indicatorKey: "precip_forecast_daily", level: "REGION", areaCode: r.pcode, periodStart: iso(d), periodEnd: iso(d), value: r1(v), baseline: r1(clim) });
    }
  }

  // ---------- food insecurity (sample) ----------
  const y = asOf.getUTCFullYear();
  const ipcPeriods = [
    { start: iso(utc(y - 1, 6, 1)), end: iso(utc(y - 1, 8, 30)), shift: 0 },
    { start: iso(utc(y, 0, 1)), end: iso(utc(y, 2, 31)), shift: 0 },
    { start: iso(utc(y, 6, 1)), end: iso(utc(y, 8, 30)), shift: 0 },
    { start: iso(utc(y, 9, 1)), end: iso(utc(y, 11, 31)), shift: 1 },
  ];
  for (const r of REGION_META) {
    for (const p of ipcPeriods) {
      const base = r.zone === "south" || r.zone === "central" ? 3 : 2;
      const phase = Math.min(4, base + (rand(r.pcode + p.start) > 0.8 ? 1 : 0) + (p.shift && (r.zone === "south" || r.zone === "central") && rand(r.pcode + "s") > 0.6 ? 1 : 0));
      const share = { 1: 0.03, 2: 0.15, 3: 0.3, 4: 0.45, 5: 0.6 }[phase]! * (0.85 + rand(r.pcode + p.start + "p") * 0.3);
      obs.push({ indicatorKey: "ipc_phase", level: "REGION", areaCode: r.pcode, periodStart: p.start, periodEnd: p.end, value: phase, baseline: null });
      obs.push({ indicatorKey: "ipc_pop_p3plus", level: "REGION", areaCode: r.pcode, periodStart: p.start, periodEnd: p.end, value: Math.round((r.population * share) / 1000) * 1000, baseline: null });
    }
  }

  // ---------- river levels (daily, last 150 days + 7-day forecast) ----------
  const riverReadings: RiverReading[] = [];
  const peak = utc(asOf.getUTCFullYear(), 10, 8).getTime();
  for (const st of RIVER_STATIONS) {
    const base = st.moderateLevel * 0.45;
    const amp = (st.moderateLevel - base) * (st.code === "SHB-BLW" ? 1.12 : st.river === "Shabelle" ? 0.85 : 0.75);
    let prev = 0;
    for (let i = -150; i <= 7; i++) {
      const t = asOf.getTime() + i * 86400000;
      const days = (t - peak) / 86400000;
      const wave = amp * Math.exp(-((days / 22) ** 2)) + amp * 0.35 * Math.exp(-(((days + 40) / 12) ** 2));
      prev = 0.7 * prev + 0.3 * gauss(st.code + i) * 0.12;
      riverReadings.push({ stationCode: st.code, observedAt: iso(new Date(t)), levelM: r2(base + wave + prev), isForecast: i > 0 });
    }
  }

  // ---------- warnings (SAMPLE ONLY) ----------
  const day = (n: number) => new Date(asOf.getTime() + n * 86400000).toISOString();
  const warnings: Warning[] = [
    { reference: "SAMPLE-2026-014", title: "Below-normal Deyr rainfall advisory", issuer: "Sample issuer: national meteorological service", category: "Drought", severity: "Advisory", issuedAt: day(-12), validFrom: day(-12), validTo: day(40), status: "ACTIVE", summary: "Sample text. Cumulative Deyr rainfall is below average across parts of the south and centre. Water and pasture conditions should be monitored.", areaCodes: ["SO24", "SO25", "SO26", "SO23", "SO19"], isSample: true },
    { reference: "SAMPLE-2026-013", title: "Moderate flood watch, middle Shabelle", issuer: "Sample issuer: water and land information service", category: "Riverine flood", severity: "Watch", issuedAt: day(-46), validFrom: day(-46), validTo: day(-30), status: "EXPIRED", summary: "Sample text. River levels at Beledweyne exceeded the moderate threshold. Riverine communities were advised to follow local authority guidance.", areaCodes: ["SO20", "SO21"], isSample: true },
    { reference: "SAMPLE-2026-015", title: "Extreme heat advisory", issuer: "Sample issuer: national meteorological service", category: "Extreme heat", severity: "Advisory", issuedAt: day(-3), validFrom: day(-3), validTo: day(5), status: "ACTIVE", summary: "Sample text. Daytime temperatures expected to be well above seasonal averages in coastal areas.", areaCodes: ["SO16", "SO12"], isSample: true },
    { reference: "SAMPLE-2026-012", title: "Flash flood alert (withdrawn)", issuer: "Sample issuer: disaster management agency", category: "Flash flood", severity: "Alert", issuedAt: day(-55), validFrom: day(-55), validTo: day(-50), status: "CANCELLED", summary: "Sample text. Alert withdrawn after forecast rainfall did not materialize.", areaCodes: ["SO22"], isSample: true },
    { reference: "SAMPLE-2026-011", title: "Gu season drought outlook", issuer: "Sample issuer: disaster management agency", category: "Drought", severity: "Outlook", issuedAt: day(-210), validFrom: day(-210), validTo: day(-120), status: "EXPIRED", summary: "Sample text. Seasonal drought outlook for pastoral areas.", areaCodes: ["SO14", "SO15", "SO17", "SO18"], isSample: true },
  ];

  // ---------- seasonal outlook (SAMPLE) ----------
  const outlooks: SeasonalOutlook[] = REGION_META.map((r) => {
    const below = r.zone === "south" ? 45 : r.zone === "central" ? 40 : 35;
    const above = r.zone === "northwest" ? 30 : 20;
    return { season: `Gu ${asOf.getUTCFullYear() + 1} (Apr-Jun)`, issuer: "Sample regional outlook", issuedAt: day(-5), areaCode: r.pcode, below, normal: 100 - below - above, above };
  });

  // ---------- ingestion runs (SAMPLE) ----------
  const runs: IngestionRun[] = [
    { sourceKey: "chirps", startedAt: day(-1), finishedAt: day(-1), status: "success", rowsWritten: 93, message: "Dekad aggregated to regions and districts (sample)" },
    { sourceKey: "chirps", startedAt: day(-11), finishedAt: day(-11), status: "success", rowsWritten: 93, message: null },
    { sourceKey: "ocha_codab", startedAt: day(-60), finishedAt: day(-60), status: "success", rowsWritten: 109, message: "Boundaries loaded (placeholder geometry)" },
    { sourceKey: "open_meteo", startedAt: day(0), finishedAt: null, status: "running", rowsWritten: 0, message: "Adapter not built yet (sample)" },
    { sourceKey: "swalim", startedAt: day(-2), finishedAt: day(-2), status: "failed", rowsWritten: 0, message: "No data-sharing arrangement yet (sample)" },
  ];

  return { asOf: iso(asOf), observations: obs, riverReadings, warnings, outlooks, runs };
}
