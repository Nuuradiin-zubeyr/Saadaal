import { repo } from "@/lib/data";
import { IPC, fmtDate, fmtNum } from "@/lib/format";
import { AsOf, Card, Note, PageHeader, SourceTag, StatTile, TableScroll } from "@/components/ui";
import { PopulationBars } from "@/components/charts";
import { Legend, RegionMap } from "@/components/map/RegionMap";

export default async function FoodSecurityPage() {
  const [asOf, regions, indicators, sources, phases, pops] = await Promise.all([
    repo.getAsOf(), repo.getRegions(), repo.getIndicators(), repo.getDataSources(),
    repo.getWindow("ipc_phase", "REGION", "1900-01-01"), repo.getWindow("ipc_pop_p3plus", "REGION", "1900-01-01"),
  ]);
  const periods = [...new Set(phases.map((p) => p.periodStart))].sort();
  const latest = periods.at(-1)!;
  const prev = periods.at(-2);
  const latestRows = phases.filter((p) => p.periodStart === latest);
  const periodEnd = latestRows[0]?.periodEnd;
  const popAt = (period: string, pc?: string) => pops.filter((p) => p.periodStart === period && (!pc || p.areaCode === pc)).reduce((a, b) => a + b.value, 0);
  const total = popAt(latest);
  const prevTotal = prev ? popAt(prev) : 0;
  const ind = indicators.find((i) => i.key === "ipc_phase")!;
  const src = sources.find((s) => s.key === "food_security");
  const label = (s: string) => new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <PageHeader title="Food Insecurity Monitoring" subtitle="Food insecurity information from recognized sources, explored alongside climate, rainfall and drought information.">
        <AsOf date={asOf} />
      </PageHeader>
      <Note title="Status of this component">This is an intended function. No food insecurity indicators, datasets or integrations are defined yet. Everything below is sample data showing how such information could be presented. Real data must keep its original source, date, units and limitations.</Note>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <StatTile label="People in phase 3+" value={fmtNum(total)} tone="bad" sub={`${fmtDate(latest)} – ${periodEnd ? fmtDate(periodEnd) : ""}`} />
        <StatTile label="Change from previous period" value={`${total >= prevTotal ? "+" : ""}${fmtNum(total - prevTotal)}`} tone={total > prevTotal ? "warn" : "good"} sub={prev ? `vs ${label(prev)}` : ""} />
        <StatTile label="Regions in phase 4" value={`${latestRows.filter((r) => r.value >= 4).length}`} unit={`of ${regions.length}`} tone="bad" />
        <StatTile label="Regions in phase 3" value={`${latestRows.filter((r) => r.value === 3).length}`} unit={`of ${regions.length}`} tone="warn" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Area classification, latest period">
          <RegionMap height={420} layerKey="ipc" values={Object.fromEntries(latestRows.map((r) => [r.areaCode, { color: IPC[r.value - 1].color, label: `Phase ${r.value} ${IPC[r.value - 1].name} · ${fmtNum(popAt(latest, r.areaCode))} people in phase 3+` }]))} />
          <div className="mt-3"><Legend items={IPC.map((p) => ({ color: p.color, label: `${p.phase} ${p.name}` }))} /></div>
          <SourceTag indicator={ind} source={src} />
        </Card>
        <Card className="lg:col-span-2" title="People in phase 3 or above, by period">
          <PopulationBars data={periods.map((p) => ({ label: label(p), value: popAt(p) }))} />
          <SourceTag indicator={indicators.find((i) => i.key === "ipc_pop_p3plus")!} source={src} />
        </Card>
      </div>

      <Card className="mt-6" title="Regional table" subtitle="Phase by period, with population in phase 3+ for the latest period">
        <TableScroll>
        <table className="w-full min-w-[36rem] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
            <tr><th className="py-2">Region</th>{periods.map((p) => <th key={p} className="text-center">{label(p)}</th>)}<th className="text-right">Phase 3+ (latest)</th></tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {regions.map((r) => (
              <tr key={r.pcode}>
                <td className="py-1.5">{r.name}</td>
                {periods.map((p) => {
                  const v = phases.find((x) => x.areaCode === r.pcode && x.periodStart === p)?.value;
                  const c = v ? IPC[v - 1] : null;
                  return <td key={p} className="p-0.5 text-center">{c ? <span className="inline-block w-8 rounded py-0.5 text-xs font-semibold" style={{ background: c.color, color: c.text }}>{v}</span> : "–"}</td>;
                })}
                <td className="text-right tabular-nums">{fmtNum(popAt(latest, r.pcode))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
      </Card>
    </>
  );
}
