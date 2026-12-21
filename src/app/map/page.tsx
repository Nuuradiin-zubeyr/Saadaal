import { repo } from "@/lib/data";
import { currentSeason, cumulative } from "@/lib/analysis";
import { ANOMALY_CLASSES, IPC, anomalyColor, dekadLabel, fmtDate, fmtNum, pctOfNormal } from "@/lib/format";
import { AsOf, Note, PageHeader } from "@/components/ui";
import { MapExplorer, type MapLayer } from "./MapExplorer";

const NDVI_CLASSES = [
  { max: -0.15, color: "#8c510a", label: "< -0.15" },
  { max: -0.05, color: "#d8a35d", label: "-0.15 to -0.05" },
  { max: 0.05, color: "#e6e6e6", label: "-0.05 to 0.05" },
  { max: 0.15, color: "#9dc8f7", label: "0.05 to 0.15" },
  { max: Infinity, color: "#1b64be", label: "> 0.15" },
];
const ASI_CLASSES = [
  { max: 10, color: "#fde7d6", label: "< 10%" },
  { max: 25, color: "#f9b98c", label: "10-25%" },
  { max: 40, color: "#f47230", label: "25-40%" },
  { max: 70, color: "#c2491a", label: "40-70%" },
  { max: Infinity, color: "#7a2a0c", label: "> 70%" },
];
const FC_CLASSES = [
  { max: 1, color: "#f3f1fd", label: "< 1 mm" },
  { max: 5, color: "#cfc6f7", label: "1-5 mm" },
  { max: 15, color: "#9887ef", label: "5-15 mm" },
  { max: 40, color: "#6a4ce2", label: "15-40 mm" },
  { max: Infinity, color: "#3b248f", label: "> 40 mm" },
];
const pick = (classes: { max: number; color: string }[], v: number) => classes.find((c) => v < c.max)!.color;

export default async function MapPage() {
  const asOf = await repo.getAsOf();
  const season = currentSeason(asOf);
  const [regions, districts, indicators, sources, seasonR, seasonD, dekadR, ndvi, asi, ipc, ipcPop, fc] = await Promise.all([
    repo.getRegions(), repo.getDistricts(), repo.getIndicators(), repo.getDataSources(),
    repo.getWindow("rainfall_dekad", "REGION", season.start), repo.getWindow("rainfall_dekad", "DISTRICT", season.start),
    repo.getLatest("rainfall_dekad", "REGION"), repo.getLatest("ndvi_anomaly", "REGION"), repo.getLatest("asi", "REGION"),
    repo.getLatest("ipc_phase", "REGION"), repo.getLatest("ipc_pop_p3plus", "REGION"),
    repo.getWindow("precip_forecast_daily", "REGION", asOf),
  ]);
  const meta = (key: string) => {
    const i = indicators.find((x) => x.key === key)!;
    const s = sources.find((x) => x.key === i.sourceKey);
    return { indicator: i, sourceName: s?.name ?? i.sourceKey, resolution: s?.spatialResolution ?? "" };
  };

  const cumR = cumulative(seasonR);
  const cumD = cumulative(seasonD);
  const fcSum = cumulative(fc);

  const layers: MapLayer[] = [
    {
      id: "season", name: "Season-to-date rainfall (% of normal)", ...meta("rainfall_dekad"), legend: ANOMALY_CLASSES,
      period: `${season.title}, ${fmtDate(season.start)} – ${fmtDate(asOf)}`,
      values: Object.fromEntries(regions.map((r) => {
        const c = cumR.get(r.pcode); const p = c ? pctOfNormal(c.value, c.baseline) : null;
        return [r.pcode, { color: anomalyColor(p), label: p == null ? "No data" : `${Math.round(p)}% of normal · ${fmtNum(c!.value)} mm`, value: p }];
      })),
    },
    {
      id: "dekad", name: "Latest dekad rainfall (% of normal)", ...meta("rainfall_dekad"), legend: ANOMALY_CLASSES,
      period: dekadR[0] ? dekadLabel(dekadR[0].periodStart) : "",
      values: Object.fromEntries(dekadR.map((o) => {
        const p = pctOfNormal(o.value, o.baseline);
        return [o.areaCode, { color: anomalyColor(p), label: `${fmtNum(o.value, 1)} mm (normal ${fmtNum(o.baseline ?? 0, 1)} mm)`, value: p }];
      })),
    },
    {
      id: "forecast", name: "Forecast rainfall, next 7 days", ...meta("precip_forecast_daily"), legend: FC_CLASSES,
      period: "Next 7 days",
      values: Object.fromEntries([...fcSum].map(([k, c]) => [k, { color: pick(FC_CLASSES, c.value), label: `${fmtNum(c.value, 1)} mm forecast`, value: c.value }])),
    },
    {
      id: "ndvi", name: "Vegetation condition (NDVI anomaly)", ...meta("ndvi_anomaly"), legend: NDVI_CLASSES,
      period: ndvi[0] ? fmtDate(ndvi[0].periodStart).slice(2) : "",
      values: Object.fromEntries(ndvi.map((o) => [o.areaCode, { color: pick(NDVI_CLASSES, o.value), label: `NDVI anomaly ${o.value > 0 ? "+" : ""}${o.value.toFixed(2)}`, value: o.value }])),
    },
    {
      id: "asi", name: "Agricultural Stress Index", ...meta("asi"), legend: ASI_CLASSES,
      period: asi[0] ? fmtDate(asi[0].periodStart).slice(2) : "",
      values: Object.fromEntries(asi.map((o) => [o.areaCode, { color: pick(ASI_CLASSES, o.value), label: `${o.value}% of agricultural area under stress`, value: o.value }])),
    },
    {
      id: "ipc", name: "Food insecurity phase", ...meta("ipc_phase"),
      legend: IPC.slice(0, 5).map((p) => ({ color: p.color, label: `${p.phase} ${p.name}` })),
      period: ipc[0] ? `${fmtDate(ipc[0].periodStart)} – ${fmtDate(ipc[0].periodEnd)}` : "",
      values: Object.fromEntries(ipc.map((o) => {
        const pop = ipcPop.find((x) => x.areaCode === o.areaCode)?.value ?? 0;
        return [o.areaCode, { color: IPC[o.value - 1].color, label: `Phase ${o.value} (${IPC[o.value - 1].name}) · ${fmtNum(pop)} people in phase 3+`, value: o.value }];
      })),
    },
  ];

  const districtRows = districts.map((d) => {
    const c = cumD.get(d.pcode);
    return { ...d, mm: c?.value ?? null, pct: c ? pctOfNormal(c.value, c.baseline) : null };
  });

  return (
    <>
      <PageHeader title="National Risk Map" subtitle="Explore available climate and environmental layers by region. Click a region to inspect it and its districts.">
        <AsOf date={asOf} />
      </PageHeader>
      <MapExplorer layers={layers} regions={regions} districts={districtRows} />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Note>Geographic display does not mean every dataset has district-level accuracy. Each layer keeps its original spatial resolution and limitations, shown under the map.</Note>
        <Note title="Placeholder boundaries">The prototype uses simplified public-domain boundaries. The five northern regions (dashed outline) are approximate. Load the OCHA COD-AB admin1/admin2 files to replace them.</Note>
      </div>
    </>
  );
}
