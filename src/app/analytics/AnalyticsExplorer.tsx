"use client";
import { useEffect, useMemo, useState } from "react";
import { Download, X } from "lucide-react";
import { MultiLineChart } from "@/components/charts";
import { KindBadge, SampleBadge } from "@/components/ui";
import { dekadLabel, fmtDate, fmtNum } from "@/lib/format";
import type { District, Indicator, Observation, Region } from "@/lib/types";

const COLORS = ["#257de0", "#f47230", "#00b894"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function AnalyticsExplorer({ asOf, rainAsOf, regions, districts, indicators, sources }: {
  asOf: string; rainAsOf: string; regions: Region[]; districts: District[]; indicators: Indicator[]; sources: { key: string; name: string }[];
}) {
  const [indicatorKey, setIndicatorKey] = useState("rainfall_dekad");
  const [areas, setAreas] = useState<string[]>(["SO"]);
  const [years, setYears] = useState(2);
  const [view, setView] = useState<"series" | "years" | "table">("series");
  const [data, setData] = useState<Record<string, Observation[]>>({});
  const indicator = indicators.find((i) => i.key === indicatorKey)!;
  const isGlobal = indicatorKey === "enso_oni";
  const hasDistricts = indicatorKey === "rainfall_dekad";
  const seriesAsOf = indicatorKey === "rainfall_dekad" ? rainAsOf : asOf;
  const from = useMemo(() => `${+seriesAsOf.slice(0, 4) - years}${seriesAsOf.slice(4)}`, [seriesAsOf, years]);

  const areaName = (c: string) => c === "SO" ? "Somalia (national)" : c === "GLOBAL" ? "Niño 3.4 region" : regions.find((r) => r.pcode === c)?.name ?? districts.find((d) => d.pcode === c)?.name ?? c;
  const effectiveAreas = isGlobal ? ["GLOBAL"] : areas;

  useEffect(() => {
    let cancelled = false;
    Promise.all(effectiveAreas.map((a) =>
      fetch(`/api/series?indicator=${indicatorKey}&area=${a}&from=${from}`).then((r) => r.json()).then((j) => [a, j.rows as Observation[]] as const),
    )).then((res) => { if (!cancelled) setData(Object.fromEntries(res)); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indicatorKey, effectiveAreas.join(","), from]);

  const label = (s: string) => indicator.frequency === "dekadal" ? dekadLabel(s) : new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

  const seriesRows = useMemo(() => {
    const periods = [...new Set(Object.values(data).flat().map((o) => o.periodStart))].sort();
    return periods.map((p) => {
      const row: Record<string, string | number | null> = { label: label(p), period: p };
      for (const a of effectiveAreas) row[areaName(a)] = data[a]?.find((o) => o.periodStart === p)?.value ?? null;
      return row;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Year comparison: monthly totals (sums for rainfall, means otherwise) for the first area, one line per year.
  const yearRows = useMemo(() => {
    const rows = data[effectiveAreas[0]] ?? [];
    const byYear = new Map<number, number[][]>();
    for (const o of rows) {
      const y = +o.periodStart.slice(0, 4), m = +o.periodStart.slice(5, 7) - 1;
      if (!byYear.has(y)) byYear.set(y, Array.from({ length: 12 }, () => []));
      byYear.get(y)![m].push(o.value);
    }
    const ys = [...byYear.keys()].sort().slice(-3);
    const agg = (v: number[]) => !v.length ? null : indicatorKey === "rainfall_dekad" ? Math.round(v.reduce((a, b) => a + b, 0) * 100) / 100 : Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100;
    return { keys: ys.map(String), rows: MONTHS.map((m, i) => Object.fromEntries([["label", m], ...ys.map((y) => [String(y), agg(byYear.get(y)![i])])])) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const areaOptions = [
    { group: "National", items: [{ v: "SO", l: "Somalia (national)" }] },
    { group: "Regions", items: regions.map((r) => ({ v: r.pcode, l: r.name })) },
    ...(hasDistricts ? regions.map((r) => ({ group: `Districts · ${r.name}`, items: districts.filter((d) => d.regionPcode === r.pcode).map((d) => ({ v: d.pcode, l: d.name })) })) : []),
  ];
  const sel = "w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm sm:w-auto";
  const tab = (a: boolean) => `flex-1 whitespace-nowrap px-2 py-1.5 text-sm sm:flex-none sm:px-3 ${a ? "bg-[var(--brand)] text-white" : "bg-white text-neutral-700 hover:bg-neutral-50"}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <label className="flex w-full min-w-0 flex-col gap-1 text-xs text-neutral-500 sm:w-auto">Indicator
          <select className={sel} value={indicatorKey} onChange={(e) => {
            const next = e.target.value;
            setIndicatorKey(next);
            // Only rainfall has national and district series; other indicators are regional.
            if (next !== "rainfall_dekad") setAreas((a) => { const r = a.filter((x) => /^SO\d{2}$/.test(x)); return r.length ? r : ["SO24"]; });
          }}>
            {indicators.map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}
          </select>
        </label>
        {!isGlobal && (
          <label className="flex w-full min-w-0 flex-col gap-1 text-xs text-neutral-500 sm:w-auto">Add area (max 3)
            <select className={sel} value="" disabled={areas.length >= 3} onChange={(e) => e.target.value && setAreas((a) => [...new Set([...a, e.target.value])].slice(0, 3))}>
              <option value="">Choose…</option>
              {areaOptions.filter((g) => hasDistricts || g.group !== "National").map((g) => (
                <optgroup key={g.group} label={g.group}>{g.items.map((o) => <option key={o.v} value={o.v} disabled={areas.includes(o.v)}>{o.l}</option>)}</optgroup>
              ))}
            </select>
          </label>
        )}
        <label className="flex w-full min-w-0 flex-col gap-1 text-xs text-neutral-500 sm:w-auto">Period
          <select className={sel} value={years} onChange={(e) => setYears(+e.target.value)}>
            <option value={1}>Last 12 months</option><option value={2}>Last 2 years</option><option value={3}>Last 3 years</option>
          </select>
        </label>
        <div className="flex w-full overflow-hidden rounded-lg ring-1 ring-neutral-300 sm:ml-auto sm:w-auto">
          <button className={tab(view === "series")} onClick={() => setView("series")}>Time series</button>
          <button className={tab(view === "years")} onClick={() => setView("years")}>Compare years</button>
          <button className={tab(view === "table")} onClick={() => setView("table")}>Table</button>
        </div>
      </div>

      {!isGlobal && (
        <div className="flex flex-wrap gap-2">
          {areas.map((a, i) => (
            <span key={a} className="flex items-center gap-2 rounded-full bg-white py-1 pl-3 pr-1 text-sm ring-1 ring-neutral-300">
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i] }} />{areaName(a)}
              <button aria-label={`Remove ${areaName(a)}`} onClick={() => setAreas((x) => x.filter((y) => y !== a))} className="rounded-full p-0.5 hover:bg-neutral-100"><X className="h-3.5 w-3.5" /></button>
            </span>
          ))}
          {!areas.length && <span className="text-sm text-neutral-500">Add an area to start.</span>}
        </div>
      )}

      <section className="min-w-0 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-sm font-semibold">{indicator.name} <span className="font-normal text-neutral-500">({indicator.unit})</span></h2>
        <p className="mt-0.5 text-xs text-neutral-500">{indicator.description}{indicatorKey === "rainfall_dekad" ? ` Observations through ${fmtDate(rainAsOf)}. D1 December 2026 is CHIRPS Preliminary.` : ""}</p>
        <div className="mt-4">
          {view === "series" && <MultiLineChart data={seriesRows} keys={effectiveAreas.map(areaName)} unit={indicator.unit} />}
          {view === "years" && (
            <>
              <p className="mb-2 text-xs text-neutral-500">{areaName(effectiveAreas[0] ?? "")}: monthly {indicatorKey === "rainfall_dekad" ? "totals" : "values"} by year</p>
              <MultiLineChart data={yearRows.rows} keys={yearRows.keys} unit={indicator.unit} />
            </>
          )}
          {view === "table" && (
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white text-left text-xs uppercase tracking-wide text-neutral-500"><tr><th className="py-2">Period</th>{effectiveAreas.map((a) => <th key={a} className="text-right">{areaName(a)}</th>)}</tr></thead>
                <tbody className="divide-y divide-neutral-100">
                  {[...seriesRows].reverse().map((r) => (
                    <tr key={String(r.period)}><td className="py-1">{r.label}</td>{effectiveAreas.map((a) => <td key={a} className="text-right tabular-nums">{r[areaName(a)] == null ? "–" : fmtNum(Number(r[areaName(a)]), 2)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-2 text-[11px] text-neutral-500">
          <KindBadge kind={indicator.kind} />{indicatorKey !== "rainfall_dekad" && <SampleBadge />}
          <span>Source: <span className="font-medium text-neutral-700">{sources.find((s) => s.key === indicator.sourceKey)?.name}</span></span>
          <span>Frequency: {indicator.frequency}</span>
          <span className="basis-full">Limitations: {indicator.limitations}</span>
          <div className="flex flex-wrap gap-2">
            {effectiveAreas.map((a) => (
              <a key={a} href={`/api/series?indicator=${indicatorKey}&area=${a}&from=${from}&format=csv`} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--brand-2)] ring-1 ring-neutral-200 hover:bg-neutral-50">
                <Download className="h-3 w-3" /> CSV · {areaName(a)}
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
