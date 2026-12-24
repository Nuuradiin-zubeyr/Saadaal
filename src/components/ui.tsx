import type { DataKind, DataSource, Indicator } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { Info, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-balance text-[var(--brand)] sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-neutral-600">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ title, subtitle, children, className = "", right }: { title?: string; subtitle?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={`min-w-0 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {title && <h2 className="text-sm font-semibold break-words text-neutral-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs break-words text-neutral-500">{subtitle}</p>}
          </div>
          {right ? <div className="shrink-0">{right}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, unit, sub, tone = "neutral" }: { label: string; value: string; unit?: string; sub?: ReactNode; tone?: "neutral" | "warn" | "bad" | "good" }) {
  const bar = { neutral: "bg-neutral-300", warn: "bg-amber-500", bad: "bg-red-600", good: "bg-emerald-600" }[tone];
  return (
    <div className="relative overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <span className={`absolute inset-y-0 left-0 w-1 ${bar}`} />
      <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</div>
      <div className="mt-1 text-xl font-semibold text-neutral-900 sm:text-2xl">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-neutral-500">{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-xs text-neutral-600">{sub}</div>}
    </div>
  );
}

const KIND_STYLE: Record<DataKind, string> = {
  OBSERVATION: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  ESTIMATE: "bg-sky-50 text-sky-800 ring-sky-200",
  FORECAST: "bg-violet-50 text-violet-800 ring-violet-200",
  INDEX: "bg-neutral-100 text-neutral-700 ring-neutral-200",
  ASSESSMENT: "bg-orange-50 text-orange-800 ring-orange-200",
};
export function KindBadge({ kind }: { kind: DataKind }) {
  return <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${KIND_STYLE[kind]}`}>{kind.toLowerCase()}</span>;
}

export function SampleBadge() {
  return <span className="shrink-0 whitespace-nowrap rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900 ring-1 ring-amber-300">sample data</span>;
}

/** Transparency footer required on every dataset: source, kind, unit, period, limitations. */
export function SourceTag({ indicator, source, period, sample = true }: { indicator: Indicator; source?: DataSource; period?: string; sample?: boolean }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-neutral-100 pt-2 text-[11px] text-neutral-500">
      <KindBadge kind={indicator.kind} />
      {sample && <SampleBadge />}
      <span>Source: <span className="font-medium text-neutral-700">{source?.name ?? indicator.sourceKey}</span></span>
      <span>Unit: {indicator.unit}</span>
      {period && <span>Period: {period}</span>}
      {source?.spatialResolution && <span>Resolution: {source.spatialResolution}</span>}
      <span className="group relative cursor-help underline decoration-dotted">
        Limitations
        <span className="pointer-events-none absolute bottom-full left-0 z-20 mb-1 hidden w-[min(18rem,calc(100vw-2.5rem))] rounded-md bg-neutral-900 p-2 text-[11px] leading-snug text-white shadow-lg group-hover:block">
          {indicator.limitations}
        </span>
      </span>
    </div>
  );
}

export function Note({ title = "Responsible-use note", children, tone = "info" }: { title?: string; children: ReactNode; tone?: "info" | "boundary" }) {
  const Icon = tone === "boundary" ? ShieldAlert : Info;
  const cls = tone === "boundary" ? "border-rose-200 bg-rose-50 text-rose-900" : "border-sky-200 bg-sky-50 text-sky-900";
  return (
    <div className={`flex min-w-0 gap-3 rounded-lg border p-3 text-sm ${cls}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 break-words">
        <div className="font-semibold">{title}</div>
        <div className="mt-0.5 opacity-90">{children}</div>
      </div>
    </div>
  );
}

export function AsOf({ date }: { date: string }) {
  return <span className="rounded-full bg-white px-3 py-1 text-xs text-neutral-600 ring-1 ring-neutral-200">Data as of {fmtDate(date)}</span>;
}

export function RainfallAsOf({ date }: { date: string }) {
  return <span className="rounded-full bg-white px-3 py-1 text-xs text-neutral-600 ring-1 ring-neutral-200">Rainfall observations through {fmtDate(date)}</span>;
}

export function TableScroll({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-full min-w-0">
      <p className="mb-2 text-[11px] text-neutral-500 md:hidden">Swipe sideways to see the full table.</p>
      <div className="max-w-full overflow-x-auto overscroll-x-contain">{children}</div>
    </div>
  );
}
