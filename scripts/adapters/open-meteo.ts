// Example adapter: Open-Meteo 7-day rainfall forecast -> PostgreSQL.
//
// Pattern every adapter follows:
//   1. log an IngestionRun (status "running")
//   2. fetch from the source
//   3. upsert Observations for an Indicator (keyed by indicator + area + period)
//   4. close the run with success/failure and update DataSource.lastUpdatedAt
//
// Run: DATABASE_URL=... npx tsx scripts/adapters/open-meteo.ts
// NOTE: written against the public Open-Meteo forecast API; not yet run
// against the live service from this prototype environment.

import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type Geo = { features: { properties: { pcode: string }; geometry: { type: string; coordinates: number[][][] | number[][][][] } }[] };

// Rough centroid (mean of outer-ring vertices). Good enough to place one
// forecast point per region; a real implementation should average a grid of
// points inside each polygon.
function centroid(g: Geo["features"][number]["geometry"]): [number, number] {
  const rings = g.type === "Polygon" ? [(g.coordinates as number[][][])[0]] : (g.coordinates as number[][][][]).map((p) => p[0]);
  const pts = rings.flat();
  return [pts.reduce((a, p) => a + p[1], 0) / pts.length, pts.reduce((a, p) => a + p[0], 0) / pts.length];
}

async function main() {
  const source = await prisma.dataSource.findUniqueOrThrow({ where: { key: "open_meteo" } });
  const indicator = await prisma.indicator.findUniqueOrThrow({ where: { key: "precip_forecast_daily" } });
  const run = await prisma.ingestionRun.create({ data: { sourceId: source.id, startedAt: new Date(), status: "running" } });
  let rows = 0;
  try {
    const geo: Geo = JSON.parse(readFileSync("public/geo/som_adm1.geojson", "utf8"));
    for (const f of geo.features) {
      const [lat, lon] = centroid(f.geometry);
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&daily=precipitation_sum&forecast_days=7&timezone=Africa%2FMogadishu`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Open-Meteo ${res.status} for ${f.properties.pcode}`);
      const json = (await res.json()) as { daily: { time: string[]; precipitation_sum: (number | null)[] } };
      for (let i = 0; i < json.daily.time.length; i++) {
        const date = new Date(json.daily.time[i] + "T00:00:00Z");
        const value = json.daily.precipitation_sum[i] ?? 0;
        await prisma.observation.upsert({
          where: { indicatorId_areaCode_periodStart: { indicatorId: indicator.id, areaCode: f.properties.pcode, periodStart: date } },
          create: { indicatorId: indicator.id, level: "REGION", areaCode: f.properties.pcode, periodStart: date, periodEnd: date, value },
          update: { value, ingestedAt: new Date() },
        });
        rows++;
      }
    }
    await prisma.ingestionRun.update({ where: { id: run.id }, data: { status: "success", finishedAt: new Date(), rowsWritten: rows } });
    await prisma.dataSource.update({ where: { id: source.id }, data: { lastUpdatedAt: new Date() } });
    console.log(`Wrote ${rows} forecast rows.`);
  } catch (e) {
    await prisma.ingestionRun.update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), rowsWritten: rows, message: String(e) } });
    throw e;
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
