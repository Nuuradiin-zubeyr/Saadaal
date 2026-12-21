import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { repo } from "@/lib/data";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SAADAAL · Climate Intelligence & Early Warning Decision Support",
  description: "Prototype of the SAADAAL national climate intelligence platform for Somalia.",
};

// Always read fresh data (the database changes as adapters ingest new data).
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <div className="flex min-h-screen">
          <Sidebar mode={repo.mode} />
          <div className="min-w-0 flex-1">
            {repo.mode === "mock" && (
              <div className="border-b border-amber-200 bg-amber-50 px-8 py-2 text-xs text-amber-900">
                <strong>Prototype.</strong> All figures are synthetic sample data for design review. They are not real measurements and must not be used for decisions.
              </div>
            )}
            <main className="mx-auto max-w-7xl px-8 py-8">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
