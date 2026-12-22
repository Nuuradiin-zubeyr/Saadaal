import Link from "next/link";
import { repo } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { AsOf, Note, PageHeader, SampleBadge } from "@/components/ui";
import type { WarningStatus } from "@/lib/types";

const STATUS_STYLE: Record<WarningStatus, string> = {
  ACTIVE: "bg-amber-100 text-amber-900 ring-amber-300",
  EXPIRED: "bg-neutral-100 text-neutral-600 ring-neutral-300",
  CANCELLED: "bg-neutral-100 text-neutral-500 ring-neutral-300 line-through",
};

export default async function WarningsPage({ searchParams }: { searchParams: Promise<{ status?: string; category?: string }> }) {
  const { status = "ALL", category = "ALL" } = await searchParams;
  const [asOf, warnings, regions] = await Promise.all([repo.getAsOf(), repo.getWarnings(), repo.getRegions()]);
  const categories = [...new Set(warnings.map((w) => w.category))];
  const list = warnings.filter((w) => (status === "ALL" || w.status === status) && (category === "ALL" || w.category === category));
  const q = (k: string, v: string) => {
    const p = new URLSearchParams({ status, category, [k]: v });
    return `/warnings?${p.toString()}`;
  };
  const chip = (active: boolean) => `rounded-full px-3 py-1 text-xs font-medium ring-1 ${active ? "bg-[var(--brand)] text-white ring-[var(--brand)]" : "bg-white text-neutral-700 ring-neutral-300 hover:bg-neutral-50"}`;

  return (
    <>
      <PageHeader title="Early-Warning Information" subtitle="Warning notices exactly as published by the competent institutions, with issuer, dates, validity and coverage preserved.">
        <AsOf date={asOf} />
      </PageHeader>
      <Note tone="boundary" title="Institutional boundary">SAADAAL does not independently issue official public warnings. Official warnings and response decisions remain under the authority of the competent institutions.</Note>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs text-neutral-500">Status</span>
        {["ALL", "ACTIVE", "EXPIRED", "CANCELLED"].map((s) => <Link key={s} href={q("status", s)} className={chip(status === s)}>{s.toLowerCase()}</Link>)}
        <span className="ml-4 mr-1 text-xs text-neutral-500">Category</span>
        {["ALL", ...categories].map((c) => <Link key={c} href={q("category", c)} className={chip(category === c)}>{c === "ALL" ? "all" : c}</Link>)}
      </div>

      <div className="mt-4 space-y-4">
        {list.map((w) => (
          <article key={w.reference} className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold">{w.title}</h2>
                  {w.isSample && <SampleBadge />}
                </div>
                <div className="mt-1 text-sm text-neutral-600">{w.issuer}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-neutral-900 px-2 py-0.5 text-xs font-medium text-white">{w.category}</span>
                <span className="rounded px-2 py-0.5 text-xs font-medium ring-1 ring-neutral-300">{w.severity} <span className="text-neutral-400">(as published)</span></span>
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ring-1 ${STATUS_STYLE[w.status]}`}>{w.status}</span>
              </div>
            </div>
            <p className="mt-3 text-sm text-neutral-800">{w.summary}</p>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-xs min-[380px]:grid-cols-2 md:grid-cols-4">
              <div className="min-w-0"><dt className="text-neutral-500">Reference</dt><dd className="break-all font-mono">{w.reference}</dd></div>
              <div className="min-w-0"><dt className="text-neutral-500">Published</dt><dd>{fmtDate(w.issuedAt)}</dd></div>
              <div className="min-w-0"><dt className="text-neutral-500">Valid</dt><dd>{fmtDate(w.validFrom)} – {fmtDate(w.validTo)}</dd></div>
              <div className="min-w-0"><dt className="text-neutral-500">Coverage</dt><dd className="break-words">{w.areaCodes.map((c) => regions.find((r) => r.pcode === c)?.name ?? c).join(", ")}</dd></div>
            </dl>
            <div className="mt-3 text-xs break-all text-neutral-500">Original source: {w.sourceUrl ? <a className="underline" href={w.sourceUrl}>{w.sourceUrl}</a> : "link to the issuer's original notice goes here"}</div>
          </article>
        ))}
        {!list.length && <p className="text-sm text-neutral-500">No warnings match these filters.</p>}
      </div>
    </>
  );
}
