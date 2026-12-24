import Link from "next/link";
import { repo } from "@/lib/data";
import { chirpsMeta, chirpsProductFor, chirpsProductLabel } from "@/lib/data/chirps";
import { currentSeason, cumulative, ensoState } from "@/lib/analysis";
import { ANOMALY_CLASSES, anomalyColor, dekadLabel, fmtDate, fmtNum, pctOfNormal } from "@/lib/format";
import { Card, PageHeader, RainfallAsOf, SampleBadge, SourceTag, StatTile, TableScroll } from "@/components/ui";
import { RainfallProvenance } from "@/components/RainfallProvenance";
import { PercentOfNormalBars, RainfallVsNormal } from "@/components/charts";
import { Legend, RegionMap } from "@/components/map/RegionMap";
import { StatusPill } from "@/components/StatusPill";

export default async function OverviewPage() {
  const asOf = await repo.getAsOf();
  const chirps = chirpsMeta();
  const rainAsOf = chirps.latestPeriodEnd;
  const season = currentSeason(rainAsOf);
  const yearAgo = new Date(new Date(rainAsOf + "T00:00:00Z").getTime() - 365 * 864e5).toISOString().slice(0, 10);

  const [regions, indicators, sources, seasonRows, national, oni, warnings, stations, readings, ipcPop] = await Promise.all([
    repo.getRegions(), repo.getIndicators(), repo.getDataSources(),
    repo.getWindow("rainfall_dekad", "REGION", season.start),
    repo.getSeries({ indicator: "rainfall_dekad", areaCode: "SO", from: yearAgo }),
    repo.getSeries({ indicator: "enso_oni", areaCode: "GLOBAL" }),
    repo.getWarnings(), repo.getRiverStations(), repo.getRiverReadings(),
    repo.getLatest("ipc_pop_p3plus", "REGION"),
  ]);

  const ind = (k: string) => indicators.find((i) => i.key === k)!;
  const src = (k: string) => sources.find((s) => s.key === k);

  const cum = cumulative(seasonRows);
  const regionPct = regions.map((r) => {
    const c = cum.get(r.pcode);
    return { ...r, pct: c ? pctOfNormal(c.value, c.baseline) : null, mm: c?.value ?? 0 };
  });
  const below75 = regionPct.filter((r) => r.pct != null && r.pct < 75).length;
  const natSeason = national.filter((r) => r.periodStart >= season.start);
  const natMm = natSeason.reduce((a, b) => a + b.value, 0);
  const natBase = natSeason.reduce((a, b) => a + (b.baseline ?? 0), 0);
  const natPct = pctOfNormal(natMm, natBase);
  const lastDekad = national.at(-1);
  const lastProduct = lastDekad ? chirpsProductFor(lastDekad.periodStart) : null;
  const rainEnd = lastDekad?.periodEnd ?? rainAsOf;
  const lastOni = oni.at(-1);
  const enso = lastOni ? ensoState(lastOni.value) : null;
  const activeWarnings = warnings.filter((w) => w.status === "ACTIVE");
  const todayLevels = stations.map((s) => {
    const obs = readings.filter((r) => r.stationCode === s.code && !r.isForecast).at(-1);
    return { s, level: obs?.levelM ?? 0 };
  });
  const aboveModerate = todayLevels.filter((x) => x.level >= x.s.moderateLevel).length;
  const p3 = ipcPop.reduce((a, b) => a + b.value, 0);

  const mapValues = Object.fromEntries(regionPct.map((r) => [r.pcode, { color: anomalyColor(r.pct), label: r.pct == null ? "No data" : `${r.pct.toFixed(2)}% of normal (${fmtNum(r.mm, 2)} mm)` }]));

  return (
    <>
      <PageHeader title="National Overview" subtitle="A high-level picture of selected climate and environmental conditions across Somalia, with links to each detailed section.">
        <div className="flex flex-wrap items-center gap-2">
          <RainfallAsOf date={rainAsOf} />
          <span className="rounded-full bg-white px-3 py-1 text-xs text-neutral-600 ring-1 ring-neutral-200">Sample figures as of {fmtDate(asOf)}</span>
        </div>
      </PageHeader>

      <div className="mb-4"><RainfallProvenance compact /></div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatTile label={`${season.name} season rainfall`} value={natPct ? `${natPct.toFixed(2)}%` : "–"} unit="of normal"
          tone={natPct && natPct < 75 ? "bad" : natPct && natPct < 90 ? "warn" : "neutral"} sub={`National average, ${fmtDate(season.start)} – ${fmtDate(rainEnd)} · ${fmtNum(natMm, 2)} mm vs ${fmtNum(natBase, 2)} mm normal · includes CHIRPS Preliminary`} />
        <StatTile label="Regions below 75% of normal" value={`${below75}`} unit={`of ${regions.length}`} tone={below75 > 5 ? "bad" : below75 ? "warn" : "good"} sub={`Season-to-date CHIRPS rainfall through ${fmtDate(rainEnd)}`} />
        <StatTile label="Active official warnings" value={`${activeWarnings.length}`} tone={activeWarnings.length ? "warn" : "neutral"} sub={<Link className="underline" href="/warnings">As published by issuers</Link>} />
        <StatTile label="River gauges above moderate" value={`${aboveModerate}`} unit={`of ${stations.length}`} tone={aboveModerate ? "warn" : "good"} sub="Juba and Shabelle stations" />
        <StatTile label="Latest dekad (national)" value={lastDekad ? fmtNum(lastDekad.value, 2) : "–"} unit="mm"
          sub={lastDekad ? `${dekadLabel(lastDekad.periodStart)} · ${fmtDate(lastDekad.periodStart)} – ${fmtDate(lastDekad.periodEnd)} · ${chirpsProductLabel(lastProduct)} · normal ${fmtNum(lastDekad.baseline ?? 0, 2)} mm` : ""} />
        <StatTile label="ENSO (ONI)" value={lastOni ? `${lastOni.value > 0 ? "+" : ""}${lastOni.value.toFixed(1)}` : "–"} unit="°C" tone={enso?.tone} sub={enso?.label} />
        <StatTile label="People in IPC phase 3+" value={`${(p3 / 1e6).toFixed(2)}M`} tone="bad" sub="Latest period, sample figures" />
        <StatTile label="Connected data sources" value={`${sources.filter((s) => s.status === "CONNECTED").length}`} unit={`of ${sources.length}`} sub={`${sources.filter((s) => s.status === "IN_DEVELOPMENT").length} in development`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3" title={`Season-to-date rainfall, ${season.title}`} subtitle={`Percent of the 1991–2020 mean for ${fmtDate(season.start)} – ${fmtDate(rainEnd)}, by region. Includes CHIRPS Preliminary D1 December 2026.`}
          right={<Link href="/map" className="text-xs font-medium text-[var(--brand-2)] hover:underline">Open risk map →</Link>}>
          <RegionMap values={mapValues} height={420} layerKey="overview" />
          <div className="mt-3"><Legend items={ANOMALY_CLASSES} title="% of normal" /></div>
          <SourceTag indicator={ind("rainfall_dekad")} source={src("chirps")} sample={false} period={`${fmtDate(season.start)} – ${fmtDate(rainEnd)}`} />
        </Card>
        <Card className="lg:col-span-2" title="Regions ranked by season-to-date rainfall" subtitle={`Driest first · observations through ${fmtDate(rainEnd)}`}>
          <PercentOfNormalBars rows={[...regionPct].sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0))} />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="National dekadal rainfall, last 12 months" subtitle="CHIRPS v3.0 unweighted spatial mean against the 1991–2020 mean for the same dekad. Latest dekad is CHIRPS Preliminary."
          right={<Link href="/rainfall" className="text-xs font-medium text-[var(--brand-2)] hover:underline">Rainfall monitoring →</Link>}>
          <RainfallVsNormal data={national.map((r) => ({ label: dekadLabel(r.periodStart), value: r.value, baseline: r.baseline ?? null }))} />
          <SourceTag indicator={ind("rainfall_dekad")} source={src("chirps")} sample={false} period={`${fmtDate(national[0]?.periodStart ?? rainAsOf)} – ${fmtDate(rainEnd)}`} />
        </Card>
        <Card className="lg:col-span-2" title="Active warnings from competent institutions" right={<SampleBadge />}>
          <ul className="space-y-3">
            {activeWarnings.map((w) => (
              <li key={w.reference} className="rounded-lg border border-neutral-200 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="min-w-0 text-sm font-medium break-words">{w.title}</span>
                  <span className="shrink-0 rounded bg-amber-100 px-1.5 text-[11px] font-medium text-amber-900">{w.severity}</span>
                </div>
                <div className="mt-1 text-xs text-neutral-600">{w.issuer} · valid until {fmtDate(w.validTo)}</div>
              </li>
            ))}
            {!activeWarnings.length && <li className="text-sm text-neutral-500">No active warnings.</li>}
          </ul>
          <p className="mt-3 text-[11px] text-neutral-500">SAADAAL displays warnings as published. It does not issue warnings.</p>
        </Card>
      </div>

      <Card className="mt-6" title="Data availability and status" right={<Link href="/sources" className="text-xs font-medium text-[var(--brand-2)] hover:underline">All sources →</Link>}>
        <TableScroll>
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr><th className="py-2 pr-4">Source</th><th className="pr-4">Provides</th><th className="pr-4">Integration status</th><th>Last update</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {sources.map((s) => (
                <tr key={s.key}>
                  <td className="py-2 pr-4 font-medium">{s.name}</td>
                  <td className="pr-4 text-neutral-600">{s.description.split(".")[0]}</td>
                  <td className="pr-4"><StatusPill status={s.status} /></td>
                  <td className="text-neutral-600">{s.key === "chirps" ? `Observations through ${fmtDate(rainAsOf)}` : s.lastUpdatedAt ? fmtDate(s.lastUpdatedAt) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </Card>
    </>
  );
}
