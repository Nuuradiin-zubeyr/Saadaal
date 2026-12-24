import { repo } from "@/lib/data";
import { chirpsMeta } from "@/lib/data/chirps";
import { fmtDate, fmtUtcDateTime } from "@/lib/format";
import { AsOf, Card, KindBadge, PageHeader, TableScroll } from "@/components/ui";
import { RainfallProvenance } from "@/components/RainfallProvenance";
import { StatusPill } from "@/components/StatusPill";

export default async function SourcesPage() {
  const [asOf, sources, indicators, runs] = await Promise.all([repo.getAsOf(), repo.getDataSources(), repo.getIndicators(), repo.getIngestionRuns()]);
  const chirps = chirpsMeta();
  return (
    <>
      <PageHeader title="Data Sources & Status" subtitle="Every source the platform uses or plans to use, its integration status, and the indicators it provides. Inclusion here does not mean a source is integrated or operational.">
        <AsOf date={asOf} />
      </PageHeader>

      <div className="mb-4"><RainfallProvenance compact /></div>

      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        {sources.map((s) => (
          <Card key={s.key} title={s.name} subtitle={s.organization} right={<StatusPill status={s.status} />}>
            <p className="text-sm break-words text-neutral-700">{s.description}</p>
            {s.statusNote && <p className="mt-2 text-xs break-words text-neutral-500">{s.statusNote}</p>}
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs min-[380px]:grid-cols-2">
              <div className="min-w-0"><dt className="text-neutral-500">Spatial resolution</dt><dd className="break-words">{s.spatialResolution ?? "–"}</dd></div>
              <div className="min-w-0"><dt className="text-neutral-500">Update frequency</dt><dd className="break-words">{s.temporalResolution ?? "–"}</dd></div>
              <div className="min-w-0"><dt className="text-neutral-500">Licence</dt><dd className="break-words">{s.licence ?? "–"}</dd></div>
              <div className="min-w-0"><dt className="text-neutral-500">Last update</dt><dd>{s.key === "chirps" ? `Observations through ${fmtDate(chirps.latestPeriodEnd)}; extract ${fmtUtcDateTime(chirps.generatedAt)}` : s.lastUpdatedAt ? fmtDate(s.lastUpdatedAt) : "–"}</dd></div>
            </dl>
            {indicators.some((i) => i.sourceKey === s.key) && (
              <div className="mt-3 border-t border-neutral-100 pt-2">
                <div className="text-xs font-medium text-neutral-500">Indicators</div>
                <ul className="mt-1 space-y-2 text-sm">
                  {indicators.filter((i) => i.sourceKey === s.key).map((i) => (
                    <li key={i.key} className="flex flex-wrap items-start gap-x-2 gap-y-1">
                      <KindBadge kind={i.kind} />
                      <span className="min-w-0 flex-1 break-words">{i.name} <span className="text-xs text-neutral-500">({i.unit}, {i.frequency})</span></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="mt-3 inline-block max-w-full break-all text-xs text-[var(--brand-2)] hover:underline">{s.url}</a>}
          </Card>
        ))}
      </div>

      <Card className="mt-6" title="Recent ingestion runs" subtitle="Each adapter logs a run when it pulls data into the database">
        <TableScroll>
        <table className="w-full min-w-[36rem] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-neutral-500"><tr><th className="py-2">Source</th><th>Started</th><th>Status</th><th className="text-right">Rows</th><th className="pl-4">Message</th></tr></thead>
          <tbody className="divide-y divide-neutral-100">
            {runs.map((r, i) => (
              <tr key={i}>
                <td className="py-2">{sources.find((s) => s.key === r.sourceKey)?.name ?? r.sourceKey}</td>
                <td>{fmtDate(r.startedAt)}</td>
                <td><span className={`rounded px-2 py-0.5 text-xs font-medium ${r.status === "success" ? "bg-emerald-50 text-emerald-800" : r.status === "failed" ? "bg-red-50 text-red-800" : "bg-sky-50 text-sky-800"}`}>{r.status}</span></td>
                <td className="text-right tabular-nums">{r.rowsWritten}</td>
                <td className="pl-4 text-neutral-600">{r.message ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
      </Card>
    </>
  );
}
