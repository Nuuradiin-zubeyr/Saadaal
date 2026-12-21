"use client";
import dynamic from "next/dynamic";
import type { RegionMapProps } from "./types";

// Leaflet touches `window` on import, so it only renders in the browser.
const Inner = dynamic(() => import("./RegionMapInner"), {
  ssr: false,
  loading: () => <div className="flex h-full min-h-64 items-center justify-center rounded-lg bg-neutral-100 text-sm text-neutral-500">Loading map…</div>,
});

export function RegionMap(props: RegionMapProps) {
  return <Inner {...props} />;
}

export function Legend({ items, title }: { items: { color: string; label: string }[]; title?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-600">
      {title && <span className="font-medium text-neutral-800">{title}</span>}
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1">
          <span className="inline-block h-3 w-4 rounded-sm ring-1 ring-black/10" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
