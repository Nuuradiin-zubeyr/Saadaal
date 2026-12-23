import { repo } from "@/lib/data";
import { currentSeason, cumulative } from "@/lib/analysis";
import { anomalyColor, dekadLabel, fmtDate, fmtNum, pctOfNormal } from "@/lib/format";
import { AsOf, Card, Note, PageHeader, SourceTag, StatTile, TableScroll } from "@/components/ui";
import { PercentOfNormalBars, RainfallVsNormal } from "@/components/charts";
import { AreaSelect } from "@/components/AreaSelect";

export default async function RainfallPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area = "SO" } = await searchParams;
  const asOf = await repo.getAsOf();
  const season = currentSeason(asOf);
  const from = new Date(new Date(asOf).getTime() - 2 * 365 * 864e5).toISOString().slice(0, 10);
  const [regions, indicators, sources, series, seasonR] = await Promise.all([
    repo.getRegions(), repo.getIndicators(), repo.getDataSources(),
    repo.getSeries({ indicator: "rainfall_dekad", areaCode: area, from }),
    repo.getWindow("rainfall_dekad", "REGION", season.start),
  ]);
  const isRegion = area !== "SO";
  const districts = isRegion ? await repo.getDistricts(area) : [];
  const seasonD = isRegion ? await repo.getWindow("rainfall_dekad", "DISTRICT", season.start) : [];
  const ind = indicators.find((i) => i.key === "rainfall_dekad")!;
  const src = sources.find((s) => s.key === "chirps");
  const areaName = isRegion ? regions.find((r) => r.pcode === area)?.name ?? area : "Somalia (national)";

  const inSeason = series.filter((r) => r.periodStart >= season.start);
  const seasonMm = inSeason.reduce((a, b) => a + b.value, 0);
  const seasonBase = inSeason.reduce((a, b) => a + (b.baseline ?? 0), 0);
  const seasonPct = pctOfNormal(seasonMm, seasonBase);
  const last = series.at(-1);
  const prevStart = `${+season.start.slice(0, 4) - 1}${season.start.slice(4)}`;
  const prevMm = series.filter((r) => r.periodStart >= prevStart).slice(0, inSeason.length).reduce((a, b) => a + b.value, 0);

  const cumR = cumulative(seasonR);
  const cumD = cumulative(seasonD);
  const rows = regions.map((r) => { const c = cumR.get(r.pcode); return { name: r.name, pct: c ? pctOfNormal(c.value, c.baseline) : null }; });

  return (
    <>
      <PageHeader title="Rainfall Monitoring" subtitle="Rainfall estimates across Somalia by dekad (10-day period), compared with the long-term mean.">
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <AreaSelect value={area} options={[{ value: "SO", label: "Somalia (national)" }, ...regions.map((r) => ({ value: r.pcode, label: r.name }))]} />
          <AsOf date={asOf} />
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatTile label={`${season.name} season to date`} value={fmtNum(seasonMm)} unit="mm" sub={`${areaName}, since ${fmtDate(season.start)}`} />
        <StatTile label="Percent of normal" value={seasonPct ? `${Math.round(seasonPct)}%` : "–"} tone={seasonPct && seasonPct < 75 ? "bad" : seasonPct && seasonPct < 90 ? "warn" : "neutral"} sub={`Normal to date: ${fmtNum(seasonBase)} mm`} />
        <StatTile label="Latest dekad" value={last ? fmtNum(last.value, 1) : "–"} unit="mm" sub={last ? `${dekadLabel(last.periodStart)} · normal ${fmtNum(last.baseline ?? 0, 1)} mm` : ""} />
        <StatTile label="Same period last year" value={fmtNum(prevMm)} unit="mm" sub={`${season.name} ${+season.start.slice(0, 4) - 1}, same number of dekads`} />
      </div>

      <Card className="mt-6" title={`Dekadal rainfall, ${areaName}, last 2 years`} subtitle="Bars: estimate for each dekad. Dashed line: long-term mean for that dekad.">
        <RainfallVsNormal data={series.map((r) => ({ label: dekadLabel(r.periodStart), value: r.value, baseline: r.baseline ?? null }))} height={300} />
        <SourceTag indicator={ind} source={src} sample={false} period={series[0] ? `${fmtDate(series[0].periodStart)} – ${fmtDate(series.at(-1)!.periodEnd)}` : undefined} />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={`Regional summary, ${season.title}`} subtitle="Season-to-date rainfall as percent of normal">
          <PercentOfNormalBars rows={rows} />
          <SourceTag indicator={ind} source={src} sample={false} />
        </Card>
        {isRegion ? (
          <Card title={`Districts of ${areaName}`} subtitle="District aggregation of gridded estimates, where technically supported">
            <TableScroll>
            <table className="w-full min-w-[28rem] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-neutral-500"><tr><th className="py-2">District</th><th className="text-right">Season mm</th><th className="text-right">Normal mm</th><th className="text-right">% of normal</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {districts.map((d) => {
                  const c = cumD.get(d.pcode); const p = c ? pctOfNormal(c.value, c.baseline) : null;
                  return (
                    <tr key={d.pcode}>
                      <td className="py-2">{d.name}</td>
                      <td className="text-right tabular-nums">{c ? fmtNum(c.value) : "–"}</td>
                      <td className="text-right tabular-nums text-neutral-500">{c ? fmtNum(c.baseline) : "–"}</td>
                      <td className="text-right tabular-nums"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle ring-1 ring-black/10" style={{ background: anomalyColor(p) }} />{p ? `${Math.round(p)}%` : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </TableScroll>
            <SourceTag indicator={ind} source={src} sample={false} />
          </Card>
        ) : (
          <Card title="District detail" subtitle="Choose a region at the top of the page to see its districts.">
            <p className="text-sm text-neutral-600">District values are averages of the ~5 km rainfall grid over each district boundary. Small districts may contain only a few grid cells.</p>
          </Card>
        )}
      </div>
      <div className="mt-6"><Note>Rainfall values are CHIRPS v3 satellite-station estimates averaged over OCHA COD-AB boundaries, compared with the 1991–2020 mean for the same dekad. They are not direct observations from ground weather stations. The latest dekad may be preliminary until the monthly final release.</Note></div>
    </>
  );
}
