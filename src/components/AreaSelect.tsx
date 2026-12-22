"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function AreaSelect({ options, param = "area", value, label = "Area" }: { options: { value: string; label: string }[]; param?: string; value: string; label?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (
    <label className="flex w-full min-w-0 flex-1 items-center gap-2 text-sm sm:w-auto sm:flex-none">
      <span className="shrink-0 text-neutral-600">{label}</span>
      <select value={value} onChange={(e) => {
        const p = new URLSearchParams(sp.toString());
        p.set(param, e.target.value);
        router.push(`${path}?${p.toString()}`);
      }} className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm sm:flex-none">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
