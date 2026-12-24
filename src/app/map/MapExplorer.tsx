"use client";
import { useMemo, useState } from "react";
import { Legend, RegionMap } from "@/components/map/RegionMap";
import { KindBadge, SampleBadge, TableScroll } from "@/components/ui";
import { anomalyColor, fmtNum } from "@/lib/format";
import type { District, Indicator, Region } from "@/lib/types";

export interface MapLayer {
  id: string;
  name: string;
  indicator: Indicator;
  sourceName: string;
  resolution: string;
  period: string;
  legend: { color: string; label: string }[];
  values: Record<string, { color: string; label: string; value: number | null }>;
  districtValues?: Record<string, { color: string; label: string }>;
  sample?: boolean;
}

export function MapExplorer({ layers, regions, districts }: { layers: MapLayer[]; regions: Region[]; districts: (District & { mm: number | null; pct: number | null; dekadMm: number | null; dekadPct: number | null })[] }) {
  const [layerId, setLayerId] = useState(layers[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const layer = layers.find((l) => l.id === layerId)!;
  const region = regions.find((r) => r.pcode === selected);
  const regionDistricts = useMemo(() => districts.filter((d) => d.regionPcode === selected), [districts, selected]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section className="min-w-0 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap gap-2">
          {layers.map((l) => (
            <button key={l.id} onClick={() => setLayerId(l.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition ${l.id === layerId ? "bg-[var(--brand)] text-white ring-[var(--brand)]" : "bg-white text-neutral-700 ring-neutral-300 hover:bg-neutral-50"}`}>
              {l.name}
            </button>
          ))}
        </div>
        <RegionMap values={layer.values} districtValues={layer.districtValues} selected={selected} onSelect={setSelected} height={560} layerKey={layer.id} />
        <p className="mt-2 text-[11px] text-neutral-500">{layer.districtValues ? "Hover a region for its value. Click a region to inspect it and its districts." : "Hover a region for its value. Click a region to inspect it."}</p>
        <div className="mt-3"><Legend items={layer.legend} /></div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-neutral-100 pt-2 text-[11px] text-neutral-500">
          <KindBadge kind={layer.indicator.kind} />{layer.sample !== false && <SampleBadge />}
          <span>Source: <span className="font-medium text-neutral-700">{layer.sourceName}</span></span>
          <span>Period: {layer.period}</span>
          {layer.resolution && <span>Resolution: {layer.resolution}</span>}
          <span className="basis-full">{layer.indicator.limitations}</span>
        </div>
      </section>

      <aside className="min-w-0 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
        {!region ? (
          <div>
            <h2 className="text-sm font-semibold">Regions</h2>
            <p className="mt-1 text-xs text-neutral-500">Select a region on the map or from the list.</p>
            <ul className="mt-3 divide-y divide-neutral-100 text-sm">
              {regions.map((r) => (
                <li key={r.pcode}>
                  <button onClick={() => setSelected(r.pcode)} className="flex w-full items-center justify-between gap-2 py-1.5 text-left hover:text-[var(--brand-2)]">
                    <span className="flex items-center gap-2">
                      <span className="inline-block h-3 w-3 rounded-sm ring-1 ring-black/10" style={{ background: layer.values[r.pcode]?.color ?? "#f3f3f3" }} />
                      {r.name}
                    </span>
                    <span className="text-[11px] text-neutral-400">{r.pcode}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div>
            <button onClick={() => setSelected(null)} className="text-xs text-[var(--brand-2)] hover:underline">← All regions</button>
            <h2 className="mt-2 text-lg font-semibold">{region.name}</h2>
            <div className="text-xs text-neutral-500">P-code {region.pcode}{region.approximateBoundary && " · approximate boundary"}</div>
            <div className="mt-3 rounded-lg bg-neutral-50 p-3 text-sm">
              <div className="text-xs text-neutral-500">{layer.name}</div>
              <div className="mt-0.5 font-medium">{layer.values[region.pcode]?.label ?? "No data"}</div>
            </div>
            <div className="mt-3 space-y-1 text-xs">
              {layers.filter((l) => l.id !== layer.id).map((l) => (
                <div key={l.id} className="flex justify-between gap-2"><span className="text-neutral-500">{l.name}</span><span className="text-right">{l.values[region.pcode]?.label ?? "–"}</span></div>
              ))}
            </div>
            <h3 className="mt-5 text-sm font-semibold">Districts · {layer.id === "dekad" ? "latest dekad rainfall" : "season-to-date rainfall"}</h3>
            <p className="text-[11px] text-neutral-500">Unweighted CHIRPS v3.0 cell mean over each COD-AB district. Not a station measurement. Latest dekad is CHIRPS Preliminary.</p>
            <TableScroll>
            <table className="w-full min-w-[16rem] text-sm">
              <thead className="text-left text-[11px] uppercase text-neutral-500"><tr><th className="py-1">District</th><th className="text-right">mm</th><th className="text-right">% normal</th></tr></thead>
              <tbody className="divide-y divide-neutral-100">
                {regionDistricts.map((d) => {
                  const mm = layer.id === "dekad" ? d.dekadMm : d.mm;
                  const pct = layer.id === "dekad" ? d.dekadPct : d.pct;
                  return (
                  <tr key={d.pcode}>
                    <td className="py-1">{d.name}</td>
                    <td className="text-right tabular-nums">{mm == null ? "–" : fmtNum(mm, 2)}</td>
                    <td className="text-right tabular-nums">
                      <span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle ring-1 ring-black/10" style={{ background: anomalyColor(pct) }} />
                      {pct == null ? "–" : `${pct.toFixed(2)}%`}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
            </TableScroll>
          </div>
        )}
      </aside>
    </div>
  );
}
