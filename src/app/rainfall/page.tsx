import { repo } from "@/lib/data";
import { chirpsMeta, chirpsProductFor, chirpsProductLabel } from "@/lib/data/chirps";
import { currentSeason, cumulative } from "@/lib/analysis";
import { anomalyColor, dekadLabel, fmtDate, fmtNum, pctOfNormal } from "@/lib/format";
import { Card, Note, PageHeader, RainfallAsOf, SourceTag, StatTile, TableScroll } from "@/components/ui";
import { RainfallProvenance } from "@/components/RainfallProvenance";
import { PercentOfNormalBars, RainfallVsNormal } from "@/components/charts";
import { AreaSelect } from "@/components/AreaSelect";

export default async function RainfallPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const { area = "SO" } = await searchParams;
  const chirps = chirpsMeta();
  const asOf = chirps.latestPeriodEnd;
  const season = currentSeason(asOf);
  const from = new Date(new Date(asOf + "T00:00:00Z").getTime() - 2 * 365 * 864e5).toISOString().slice(0, 10);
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
  const lastProduct = last ? chirpsProductFor(last.periodStart) : null;
  const seasonHasPrelim = inSeason.some((r) => chirpsProductFor(r.periodStart) === "preliminary");
  const seasonEnd = inSeason.at(-1)?.periodEnd ?? asOf;
  const prevStart = `${+season.start.slice(0, 4) - 1}${season.start.slice(4)}`;
  const prevRows = series.filter((r) => r.periodStart >= prevStart).slice(0, inSeason.length);
  const prevMm = prevRows.reduce((a, b) => a + b.value, 0);
  const prevEnd = prevRows.at(-1)?.periodEnd;

  const cumR = cumulative(seasonR);
  const cumD = cumulative(seasonD);
  const rows = regions.map((r) => { const c = cumR.get(r.pcode); return { name: r.name, pct: c ? pctOfNormal(c.value, c.baseline) : null }; });

  return (
    <>
      <PageHeader title="Rainfall Monitoring" subtitle="CHIRPS v3.0 dekadal rainfall estimates compared with the 1991–2020 mean for the same dekads. Values come from a static extract, not a live CHIRPS API.">
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <AreaSelect value={area} options={[{ value: "SO", label: "Somalia (national)" }, ...regions.map((r) => ({ value: r.pcode, label: r.name }))]} />
          <RainfallAsOf date={asOf} />
        </div>
      </PageHeader>

      <div className="mb-4"><RainfallProvenance /></div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatTile
          label={`${season.name} season to date`}
          value={fmtNum(seasonMm, 2)}
          unit="mm"
          sub={`${areaName}, ${fmtDate(season.start)} – ${fmtDate(seasonEnd)}${seasonHasPrelim ? " · includes CHIRPS Preliminary dekad" : ""}`}
        />
        <StatTile
          label="Percent of normal"
          value={seasonPct ? `${seasonPct.toFixed(2)}%` : "–"}
          tone={seasonPct && seasonPct < 75 ? "bad" : seasonPct && seasonPct < 90 ? "warn" : "neutral"}
          sub={`Normal to date: ${fmtNum(seasonBase, 2)} mm · baseline 1991–2020`}
        />
        <StatTile
          label="Latest dekad"
          value={last ? fmtNum(last.value, 2) : "–"}
          unit="mm"
          sub={last ? `${dekadLabel(last.periodStart)} · ${fmtDate(last.periodStart)} – ${fmtDate(last.periodEnd)} · ${chirpsProductLabel(lastProduct)} · normal ${fmtNum(last.baseline ?? 0, 2)} mm` : ""}
        />
        <StatTile
          label="Same period last year"
          value={fmtNum(prevMm, 2)}
          unit="mm"
          sub={`${season.name} ${+season.start.slice(0, 4) - 1}, ${fmtDate(prevStart)}${prevEnd ? ` – ${fmtDate(prevEnd)}` : ""}, same ${inSeason.length} dekads`}
        />
      </div>

      <Card className="mt-6" title={`Dekadal rainfall, ${areaName}, last 2 years`} subtitle="Bars: CHIRPS v3.0 dekadal unweighted spatial mean. Dashed line: 1991–2020 mean for the same dekad, using the same COD-AB mask. The latest bar is CHIRPS Preliminary.">
        <RainfallVsNormal data={series.map((r) => ({ label: dekadLabel(r.periodStart), value: r.value, baseline: r.baseline ?? null }))} height={300} />
        <SourceTag indicator={ind} source={src} sample={false} period={`${fmtDate(series[0]?.periodStart ?? chirps.observationStart)} – ${fmtDate(asOf)}`} />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={`Regional summary, ${season.title}`} subtitle={`Season-to-date rainfall as percent of the 1991–2020 normal, ${fmtDate(season.start)} – ${fmtDate(seasonEnd)}. Includes CHIRPS Preliminary D1 December 2026.`}>
          <PercentOfNormalBars rows={rows} />
          <SourceTag indicator={ind} source={src} sample={false} period={`${fmtDate(season.start)} – ${fmtDate(seasonEnd)}`} />
        </Card>
        {isRegion ? (
          <Card title={`Districts of ${areaName}`} subtitle="Unweighted CHIRPS v3.0 mean over each COD-AB district. Season totals include the preliminary December dekad.">
            <TableScroll>
            <table className="w-full min-w-[28rem] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-neutral-500"><tr><th className="py-2">District</th><th className="text-right">Season mm</th><th className="text-right">Normal mm</th><th className="text-right">% of normal</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {districts.map((d) => {
                  const c = cumD.get(d.pcode); const p = c ? pctOfNormal(c.value, c.baseline) : null;
                  return (
                    <tr key={d.pcode}>
                      <td className="py-2">{d.name}</td>
                      <td className="text-right tabular-nums">{c ? fmtNum(c.value, 2) : "–"}</td>
                      <td className="text-right tabular-nums text-neutral-500">{c ? fmtNum(c.baseline, 2) : "–"}</td>
                      <td className="text-right tabular-nums"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle ring-1 ring-black/10" style={{ background: anomalyColor(p) }} />{p ? `${p.toFixed(2)}%` : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </TableScroll>
            <SourceTag indicator={ind} source={src} sample={false} period={`${fmtDate(season.start)} – ${fmtDate(seasonEnd)}`} />
          </Card>
        ) : (
          <Card title="District detail" subtitle="Choose a region at the top of the page to see its districts.">
            <p className="text-sm text-neutral-600">District values are unweighted averages of the ~5 km CHIRPS grid over each COD-AB district. Small districts may contain only a few grid cells.</p>
          </Card>
        )}
      </div>
      <div className="mt-6">
        <Note>
          Rainfall values are CHIRPS v3.0 satellite-station estimates from the static extract generated on 22 December 2026, 19:54 UTC.
          Deyr accumulation starts on 1 October and currently ends on {fmtDate(seasonEnd)}.
          October–November 2026 observations are CHIRPS Final. D1 December 2026 is CHIRPS Preliminary and may change when the monthly final product is released.
          Percent of normal is the season total divided by the sum of the matching 1991–2020 dekadal means.
          Last year’s comparison uses the same number of dekads and the same unweighted spatial method.
        </Note>
      </div>
    </>
  );
}
