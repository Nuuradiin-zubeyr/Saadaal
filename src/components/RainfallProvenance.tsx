import { currentSeason } from "@/lib/analysis";
import { CHIRPS_NATIONAL_CELLS, chirpsMeta } from "@/lib/data/chirps";
import { dekadLabel, fmtDate, fmtDateLong, fmtUtcDateTime } from "@/lib/format";

export function RainfallProvenance({ compact = false }: { compact?: boolean }) {
  const chirps = chirpsMeta();
  const season = currentSeason(chirps.latestPeriodEnd);
  const prelim = chirps.preliminaryPeriodStarts.map((s) => dekadLabel(s)).join(", ") || "none";

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-700 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wide text-neutral-500">CHIRPS rainfall provenance</div>
      <dl className={`mt-3 grid gap-2 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        <div><dt className="text-xs text-neutral-500">Source</dt><dd>CHIRPS v3.0 · Climate Hazards Center, UC Santa Barbara</dd></div>
        <div><dt className="text-xs text-neutral-500">Product status</dt><dd>Final through {fmtDate(chirps.latestFinalPeriodEnd)}; {prelim} is CHIRPS Preliminary</dd></div>
        <div><dt className="text-xs text-neutral-500">Current season observations</dt><dd>{fmtDateLong(season.start)} – {fmtDateLong(chirps.latestPeriodEnd)}</dd></div>
        <div><dt className="text-xs text-neutral-500">Extract series</dt><dd>{fmtDate(chirps.observationStart)} – {fmtDate(chirps.latestPeriodEnd)}</dd></div>
        <div><dt className="text-xs text-neutral-500">Historical baseline</dt><dd>1991–2020 mean of the same dekad</dd></div>
        <div><dt className="text-xs text-neutral-500">Spatial method</dt><dd>Unweighted mean of CHIRPS cells touching the OCHA COD-AB Somalia admin0 polygon</dd></div>
        <div><dt className="text-xs text-neutral-500">National mask</dt><dd>{CHIRPS_NATIONAL_CELLS.toLocaleString("en-GB")} cells</dd></div>
        <div><dt className="text-xs text-neutral-500">Extract generation</dt><dd>{fmtUtcDateTime(chirps.generatedAt)}</dd></div>
        <div><dt className="text-xs text-neutral-500">Retrieval</dt><dd>Static extract in data/chirps/rainfall_dekad.json; not a live CHIRPS API</dd></div>
      </dl>
    </div>
  );
}
