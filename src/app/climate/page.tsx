import { repo } from "@/lib/data";
import { ensoState } from "@/lib/analysis";
import { fmtDate } from "@/lib/format";
import { AsOf, Card, Note, PageHeader, SampleBadge, SourceTag, StatTile, TableScroll } from "@/components/ui";
import { OniChart } from "@/components/charts";

const month = (s: string) => new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });

export default async function ClimatePage() {
  const asOf = await repo.getAsOf();
  const [regions, indicators, sources, oni, ndvi, asi, outlooks] = await Promise.all([
    repo.getRegions(), repo.getIndicators(), repo.getDataSources(),
    repo.getSeries({ indicator: "enso_oni", areaCode: "GLOBAL" }),
    repo.getWindow("ndvi_anomaly", "REGION", new Date(new Date(asOf).getTime() - 190 * 864e5).toISOString().slice(0, 10)),
    repo.getLatest("asi", "REGION"), repo.getSeasonalOutlooks(),
  ]);
  const ind = (k: string) => indicators.find((i) => i.key === k)!;
  const src = (k: string) => sources.find((s) => s.key === k);
  const lastOni = oni.at(-1);
  const enso = lastOni ? ensoState(lastOni.value) : null;
  const ndviMonths = [...new Set(ndvi.map((o) => o.periodStart))].sort().slice(-6);
  const asiAvg = asi.length ? asi.reduce((a, b) => a + b.value, 0) / asi.length : 0;
  const outlookSeason = outlooks[0]?.season;
  const below = outlooks.filter((o) => o.below > o.normal && o.below > o.above).length;

  const ndviColor = (v: number) => (v < -0.15 ? "#8c510a" : v < -0.05 ? "#d8a35d" : v < 0.05 ? "#e6e6e6" : v < 0.15 ? "#9dc8f7" : "#1b64be");
  const ndviText = (v: number) => (v < -0.15 || v >= 0.15 ? "#fff" : "#191919");

  return (
    <>
      <PageHeader title="Climate & Drought Monitoring" subtitle="Large-scale climate indicators, vegetation condition and agricultural stress that may contribute to drought-related conditions.">
        <AsOf date={asOf} />
      </PageHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatTile label="ENSO state" value={enso?.label ?? "–"} tone={enso?.tone} sub={lastOni ? `ONI ${lastOni.value.toFixed(1)} °C, ${month(lastOni.periodStart)}` : ""} />
        <StatTile label="Avg. agricultural stress" value={`${Math.round(asiAvg)}%`} tone={asiAvg > 40 ? "bad" : asiAvg > 25 ? "warn" : "neutral"} sub="Share of agricultural area under stress, latest month" />
        <StatTile label="Regions with dry vegetation" value={`${ndvi.filter((o) => o.periodStart === ndviMonths.at(-1) && o.value < -0.05).length}`} unit={`of ${regions.length}`} tone="warn" sub="NDVI anomaly below -0.05" />
        <StatTile label="Outlook favours below-normal" value={`${below}`} unit={`of ${regions.length}`} sub={outlookSeason ?? ""} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Oceanic Niño Index (ONI)" subtitle="Large-scale Pacific conditions. Red: El Niño threshold, blue: La Niña threshold.">
          <OniChart data={oni.slice(-30).map((o) => ({ label: month(o.periodStart), value: o.value }))} />
          <SourceTag indicator={ind("enso_oni")} source={src("noaa_cpc")} />
          <div className="mt-3"><Note>ENSO indicators describe Pacific Ocean conditions. They are not a direct local impact forecast for Somalia and must be read alongside local information.</Note></div>
        </Card>

        <Card title={`Seasonal rainfall outlook, ${outlookSeason ?? ""}`} subtitle="Probability (%) of below-normal, normal and above-normal rainfall" right={<SampleBadge />}>
          <div className="space-y-1.5">
            {outlooks.map((o) => (
              <div key={o.areaCode} className="flex min-w-0 items-center gap-2 text-xs">
                <span className="w-16 shrink-0 truncate text-neutral-700 min-[380px]:w-24 sm:w-28">{regions.find((r) => r.pcode === o.areaCode)?.name}</span>
                <div className="flex h-4 min-w-0 flex-1 gap-0.5 overflow-hidden rounded">
                  <div style={{ width: `${o.below}%`, background: "#d8a35d" }} className="text-center text-[10px] leading-4 text-neutral-900">{o.below}</div>
                  <div style={{ width: `${o.normal}%`, background: "#e6e6e6" }} className="text-center text-[10px] leading-4 text-neutral-700">{o.normal}</div>
                  <div style={{ width: `${o.above}%`, background: "#84b9f3" }} className="text-center text-[10px] leading-4 text-neutral-900">{o.above}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-neutral-600">
            <span><span className="mr-1 inline-block h-2.5 w-3 rounded-sm" style={{ background: "#d8a35d" }} />Below normal</span>
            <span><span className="mr-1 inline-block h-2.5 w-3 rounded-sm" style={{ background: "#e6e6e6" }} />Normal</span>
            <span><span className="mr-1 inline-block h-2.5 w-3 rounded-sm" style={{ background: "#84b9f3" }} />Above normal</span>
          </div>
          <p className="mt-2 text-[11px] text-neutral-500">Issuer: {outlooks[0]?.issuer} · issued {outlooks[0] ? fmtDate(outlooks[0].issuedAt) : ""}</p>
        </Card>
      </div>

      <Card className="mt-6" title="Vegetation condition by region, last 6 months" subtitle="NDVI anomaly. Brown: drier than normal vegetation. Blue: greener than normal.">
        <TableScroll>
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr><th className="py-2">Region</th>{ndviMonths.map((m) => <th key={m} className="text-center">{month(m)}</th>)}<th className="text-right">Ag. stress</th></tr>
            </thead>
            <tbody>
              {regions.map((r) => (
                <tr key={r.pcode} className="border-t border-neutral-100">
                  <td className="py-1.5 pr-3">{r.name}</td>
                  {ndviMonths.map((m) => {
                    const v = ndvi.find((o) => o.areaCode === r.pcode && o.periodStart === m)?.value;
                    return (
                      <td key={m} className="p-0.5 text-center">
                        {v == null ? "–" : <div className="rounded py-1 text-xs tabular-nums" style={{ background: ndviColor(v), color: ndviText(v) }}>{v > 0 ? "+" : ""}{v.toFixed(2)}</div>}
                      </td>
                    );
                  })}
                  <td className="text-right tabular-nums">{asi.find((o) => o.areaCode === r.pcode)?.value ?? "–"}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
        <SourceTag indicator={ind("ndvi_anomaly")} source={src("fao")} />
      </Card>
      <div className="mt-6"><Note>Large-scale climate indicators must not be interpreted as direct local impact forecasts without appropriate supporting analysis.</Note></div>
    </>
  );
}
