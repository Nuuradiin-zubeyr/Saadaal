import type { IntegrationStatus } from "@/lib/types";

const MAP: Record<IntegrationStatus, { label: string; cls: string }> = {
  CONNECTED: { label: "Connected", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  IN_DEVELOPMENT: { label: "In development", cls: "bg-sky-50 text-sky-800 ring-sky-200" },
  IDENTIFIED: { label: "Identified", cls: "bg-neutral-100 text-neutral-700 ring-neutral-200" },
  PAUSED: { label: "Paused", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
};
export function StatusPill({ status }: { status: IntegrationStatus }) {
  const s = MAP[status];
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${s.cls}`}>{s.label}</span>;
}
