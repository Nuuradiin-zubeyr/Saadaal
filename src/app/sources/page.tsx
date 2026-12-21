import { repo } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { AsOf, Card, KindBadge, PageHeader } from "@/components/ui";
import { StatusPill } from "@/components/StatusPill";

export default async function SourcesPage() {
  const [asOf, sources, indicators, runs] = await Promise.all([repo.getAsOf(), repo.getDataSources(), repo.getIndicators(), repo.getIngestionRuns()]);
  return (
    <>
      <PageHeader title="Data Sources & Status" subtitle="Every source the platform uses or plans to use, its integration status, and the indicators it provides. Inclusion here does not mean a source is integrated or operational.">
        <AsOf date={asOf} />
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2">
        {sources.map((s) => (
          <Card key={s.key} title={s.name} subtitle={s.organization} right={<StatusPill status={s.status} />}>
            <p className="text-sm text-neutral-700">{s.description}</p>
            {s.statusNote && <p className="mt-2 text-xs text-neutral-500">{s.statusNote}</p>}
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div><dt className="text-neutral-500">Spatial resolution</dt><dd>{s.spatialResolution ?? "–"}</dd></div>
              <div><dt className="text-neutral-500">Update frequency</dt><dd>{s.temporalResolution ?? "–"}</dd></div>
              <div><dt className="text-neutral-500">Licence</dt><dd>{s.licence ?? "–"}</dd></div>
              <div><dt className="text-neutral-500">Last update</dt><dd>{s.lastUpdatedAt ? fmtDate(s.lastUpdatedAt) : "–"}</dd></div>
            </dl>
            {indicators.some((i) => i.sourceKey === s.key) && (
              <div className="mt-3 border-t border-neutral-100 pt-2">
                <div className="text-xs font-medium text-neutral-500">Indicators</div>
                <ul className="mt-1 space-y-1 text-sm">
                  {indicators.filter((i) => i.sourceKey === s.key).map((i) => (
                    <li key={i.key} className="flex items-center gap-2"><KindBadge kind={i.kind} /> {i.name} <span className="text-xs text-neutral-500">({i.unit}, {i.frequency})</span></li>
                  ))}
                </ul>
              </div>
            )}
            {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-[var(--brand-2)] hover:underline">{s.url}</a>}
          </Card>
        ))}
      </div>

      <Card className="mt-6" title="Recent ingestion runs" subtitle="Each adapter logs a run when it pulls data into the database">
        <table className="w-full text-sm">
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
      </Card>
    </>
  );
}
