import { repo } from "@/lib/data";
import { fmtDate, fmtNum, fmtShort } from "@/lib/format";
import { AsOf, Card, Note, PageHeader, SampleBadge, SourceTag, TableScroll } from "@/components/ui";
import { DailyForecastBars, RiverLevelChart } from "@/components/charts";
import { RegionMap } from "@/components/map/RegionMap";
import type { RiverStation } from "@/lib/types";

function status(s: RiverStation, level: number) {
  if (level >= s.bankfullLevel) return { label: "Above bankfull", cls: "bg-red-900 text-white", color: "#7a1010" };
  if (level >= s.highLevel) return { label: "Above high", cls: "bg-red-600 text-white", color: "#ec4647" };
  if (level >= s.moderateLevel) return { label: "Above moderate", cls: "bg-amber-400 text-neutral-900", color: "#f2a600" };
  return { label: "Below moderate", cls: "bg-neutral-200 text-neutral-800", color: "#257de0" };
}

const BASIN_REGIONS = { Shabelle: ["SO20", "SO21", "SO23"], Juba: ["SO26", "SO27", "SO28"] };

export default async function FloodsPage() {
  const asOf = await repo.getAsOf();
  const [stations, readings, regions, indicators, sources, fc] = await Promise.all([
    repo.getRiverStations(), repo.getRiverReadings(), repo.getRegions(), repo.getIndicators(), repo.getDataSources(),
    repo.getWindow("precip_forecast_daily", "REGION", asOf),
  ]);
  const since = new Date(new Date(asOf).getTime() - 90 * 864e5).toISOString().slice(0, 10);
  const fcInd = indicators.find((i) => i.key === "precip_forecast_daily")!;
  const swalim = sources.find((s) => s.key === "swalim");

  const rows = stations.map((s) => {
    const rs = readings.filter((r) => r.stationCode === s.code && r.observedAt >= since);
    const obs = rs.filter((r) => !r.isForecast);
    const latest = obs.at(-1);
    const weekAgo = obs.at(-8);
    return { s, rs, latest, trend: latest && weekAgo ? latest.levelM - weekAgo.levelM : 0, st: status(s, latest?.levelM ?? 0) };
  });

  return (
    <>
      <PageHeader title="Flood Information Monitoring" subtitle="River levels on the Juba and Shabelle, rainfall estimates and weather forecasts, shown as separate information streams.">
        <AsOf date={asOf} />
      </PageHeader>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[1fr_380px]">
        <Card title="River gauge status" subtitle="Latest observed level against the published thresholds" right={<SampleBadge />}>
          <div className="space-y-3 md:hidden">
            {rows.map(({ s, latest, trend, st }) => (
              <div key={s.code} className="rounded-lg border border-neutral-200 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{s.name}</div>
                    <div className="text-xs text-neutral-500">{s.river}</div>
                  </div>
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div><dt className="text-neutral-500">Level (m)</dt><dd className="tabular-nums">{latest ? latest.levelM.toFixed(2) : "–"}</dd></div>
                  <div><dt className="text-neutral-500">7-day change</dt><dd className={`tabular-nums ${trend > 0 ? "text-red-700" : "text-emerald-700"}`}>{trend > 0 ? "▲" : "▼"} {Math.abs(trend).toFixed(2)}</dd></div>
                  <div className="col-span-2"><dt className="text-neutral-500">Moderate / High / Bankfull</dt><dd className="tabular-nums text-neutral-600">{s.moderateLevel} / {s.highLevel} / {s.bankfullLevel}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          <div className="hidden md:block">
          <TableScroll>
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
              <tr><th className="py-2">Station</th><th>River</th><th className="text-right">Level (m)</th><th className="text-right">7-day change</th><th className="text-right">Moderate / High / Bankfull</th><th className="pl-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map(({ s, latest, trend, st }) => (
                <tr key={s.code}>
                  <td className="py-2 font-medium">{s.name}</td>
                  <td>{s.river}</td>
                  <td className="text-right tabular-nums">{latest ? latest.levelM.toFixed(2) : "–"}</td>
                  <td className={`text-right tabular-nums ${trend > 0 ? "text-red-700" : "text-emerald-700"}`}>{trend > 0 ? "▲" : "▼"} {Math.abs(trend).toFixed(2)}</td>
                  <td className="text-right tabular-nums text-neutral-500">{s.moderateLevel} / {s.highLevel} / {s.bankfullLevel}</td>
                  <td className="pl-4"><span className={`rounded px-2 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          </TableScroll>
          </div>
          <p className="mt-2 text-[11px] text-neutral-500">Kind: OBSERVATION (gauge reading) · Source: {swalim?.name} · Thresholds are sample values to be replaced with the operator&apos;s published levels.</p>
        </Card>
        <Card title="Gauge locations">
          <RegionMap values={Object.fromEntries(regions.map((r) => [r.pcode, { color: [...BASIN_REGIONS.Juba, ...BASIN_REGIONS.Shabelle].includes(r.pcode) ? "#dbe9f7" : "#f5f5f5", label: r.name }]))}
            markers={rows.map(({ s, latest, st }) => ({ id: s.code, lat: s.lat, lon: s.lon, color: st.color, label: `${s.name} (${s.river}): ${latest?.levelM.toFixed(2)} m, ${st.label.toLowerCase()}` }))}
            height={360} layerKey="floods" />
        </Card>
      </div>

      {(["Shabelle", "Juba"] as const).map((river) => (
        <div key={river} className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-[var(--brand)]">{river} river</h2>
          <div className="grid min-w-0 gap-6 md:grid-cols-2">
            {rows.filter((r) => r.s.river === river).map(({ s, rs }) => (
              <Card key={s.code} title={`${s.name} gauge`} subtitle="Last 90 days observed (solid) and 7-day forecast (dashed)">
                <RiverLevelChart moderate={s.moderateLevel} high={s.highLevel} bankfull={s.bankfullLevel}
                  data={rs.map((r) => ({ label: fmtShort(r.observedAt), observed: r.isForecast ? null : r.levelM, forecast: r.isForecast || r === rs.filter((x) => !x.isForecast).at(-1) ? r.levelM : null }))} />
              </Card>
            ))}
          </div>
          <Card className="mt-6" title={`Forecast rainfall in the ${river} basin regions, next 7 days`} subtitle="Model forecast, daily totals. Rainfall in the Ethiopian highlands upstream also drives river levels and is not shown here.">
            <div className="grid min-w-0 gap-4 md:grid-cols-3">
              {BASIN_REGIONS[river].map((pc) => {
                const d = fc.filter((o) => o.areaCode === pc);
                return (
                  <div key={pc}>
                    <div className="text-sm font-medium">{regions.find((r) => r.pcode === pc)?.name} <span className="text-xs font-normal text-neutral-500">· {fmtNum(d.reduce((a, b) => a + b.value, 0), 1)} mm total</span></div>
                    <DailyForecastBars data={d.map((o) => ({ label: fmtShort(o.periodStart), value: o.value }))} />
                  </div>
                );
              })}
            </div>
            <SourceTag indicator={fcInd} source={sources.find((s) => s.key === "open_meteo")} period={fc[0] ? `${fmtDate(fc[0].periodStart)} – ${fmtDate(fc.at(-1)!.periodStart)}` : undefined} />
          </Card>
        </div>
      ))}

      <div className="mt-6 grid min-w-0 gap-4 md:grid-cols-2">
        <Note>These streams are shown separately on purpose. SAADAAL does not combine them into a flood-risk score without a validated technical methodology and institutional approval.</Note>
        <Note tone="boundary" title="Institutional boundary">Flood warnings are issued only by the competent institutions. See Early-Warning Information for warnings as published.</Note>
      </div>
    </>
  );
}
