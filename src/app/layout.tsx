import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { repo } from "@/lib/data";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SAADAAL · Climate Intelligence & Early Warning Decision Support",
  description: "Prototype of the SAADAAL national climate intelligence platform for Somalia.",
  icons: {
    icon: [
      { url: "/saadaal-favicon.ico", sizes: "any" },
      { url: "/saadaal-favicon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/saadaal-app-icon.png", sizes: "192x192" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// Always read fresh data (the database changes as adapters ingest new data).
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <AppShell
          mode={repo.mode}
          banner={repo.mode === "mock" ? (
            <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6 lg:px-8">
              <strong>Prototype.</strong> Rainfall figures are CHIRPS v3.0 estimates from a static extract through 10 December 2026. D1 December 2026 is CHIRPS Preliminary. Other figures are synthetic sample data for design review and must not be used for decisions.
            </div>
          ) : null}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
