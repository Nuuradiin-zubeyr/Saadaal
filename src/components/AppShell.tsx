"use client";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { Sidebar } from "@/components/Sidebar";

export function AppShell({ mode, banner, children }: { mode: string; banner?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => { setOpen(false); }, [path]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <div className="flex min-h-screen">
      <div className="hidden lg:block">
        <Sidebar mode={mode} />
      </div>

      {open && (
        <div className="fixed inset-x-0 bottom-0 top-16 z-[1090] lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="relative z-10 h-full w-fit shadow-2xl">
            <Sidebar mode={mode} compact />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-[1100] flex h-16 items-center justify-between gap-3 bg-[var(--brand)] px-4 text-white lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandLogo size={36} />
            <div className="min-w-0">
              <div className="text-base font-bold tracking-[0.18em]">SAADAAL</div>
              <div className="truncate text-[11px] text-teal-100/80">Climate Intelligence · Somalia</div>
            </div>
          </div>
          <button type="button" className="rounded-lg p-2 hover:bg-white/10" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </header>
        {path === "/rainfall" || path.startsWith("/rainfall/") ? null : banner}
        <main className="mx-auto w-full min-w-0 max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
