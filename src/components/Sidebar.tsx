"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, BarChart3, CloudRain, Database, LayoutDashboard, Map, Sprout, Sun, Waves } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export const NAV = [
  { href: "/", label: "National Overview", icon: LayoutDashboard },
  { href: "/map", label: "National Risk Map", icon: Map },
  { href: "/climate", label: "Climate & Drought", icon: Sun },
  { href: "/rainfall", label: "Rainfall Monitoring", icon: CloudRain },
  { href: "/floods", label: "Flood Information", icon: Waves },
  { href: "/warnings", label: "Early-Warning Information", icon: AlertTriangle },
  { href: "/analytics", label: "Analytics & Trends", icon: BarChart3 },
  { href: "/food-security", label: "Food Insecurity", icon: Sprout },
  { href: "/sources", label: "Data Sources & Status", icon: Database },
];

export function Sidebar({ mode, compact = false }: { mode: string; compact?: boolean }) {
  const path = usePathname();
  return (
    <aside className="flex h-full w-72 max-w-[85vw] flex-col bg-[var(--brand)] text-white lg:sticky lg:top-0 lg:h-screen lg:min-h-screen lg:w-64 lg:max-w-none">
      <div className={`flex items-start gap-3 px-5 pb-4 ${compact ? "pt-4" : "pt-6"}`}>
        <BrandLogo size={compact ? 36 : 44} />
        <div className="min-w-0">
          <div className="text-xl font-bold tracking-[0.2em]">SAADAAL</div>
          <div className="mt-1 text-[11px] leading-snug text-teal-100/80">Climate Intelligence &amp; Early Warning Decision Support – Somalia</div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-white/15 font-medium text-white" : "text-teal-50/80 hover:bg-white/10 hover:text-white"}`}>
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-lg bg-black/20 p-3 text-[11px] leading-snug text-teal-50/80">
        <div className="font-semibold text-white">Prototype</div>
        Data mode: <span className="font-mono">{mode}</span>
        <div className="mt-1">SAADAAL does not issue official warnings.</div>
      </div>
    </aside>
  );
}
