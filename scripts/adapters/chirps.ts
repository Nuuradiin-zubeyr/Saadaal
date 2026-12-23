// Load pre-aggregated CHIRPS v3 dekadal rainfall into PostgreSQL.
//
// The heavy geospatial work lives in scripts/adapters/chirps_v3.py, which writes
// data/chirps/rainfall_dekad.json. This script upserts those rows.
//
// Run: DATABASE_URL=... npx tsx scripts/adapters/chirps.ts

import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type ChirpsFile = {
  meta: { rows: number; latestPeriodEnd: string; product: string; climatology: string };
  observations: {
    level: "NATIONAL" | "REGION" | "DISTRICT";
    areaCode: string;
    periodStart: string;
    periodEnd: string;
    value: number;
    baseline: number | null;
  }[];
};

const day = (s: string) => new Date(s + "T00:00:00Z");

async function main() {
  const payload = JSON.parse(readFileSync("data/chirps/rainfall_dekad.json", "utf8")) as ChirpsFile;
  const source = await prisma.dataSource.findUniqueOrThrow({ where: { key: "chirps" } });
  const indicator = await prisma.indicator.findUniqueOrThrow({ where: { key: "rainfall_dekad" } });
  const run = await prisma.ingestionRun.create({ data: { sourceId: source.id, startedAt: new Date(), status: "running" } });
  let rows = 0;
  try {
    await prisma.observation.deleteMany({ where: { indicatorId: indicator.id } });
    const data = payload.observations.map((o) => ({
      indicatorId: indicator.id,
      level: o.level,
      areaCode: o.areaCode,
      periodStart: day(o.periodStart),
      periodEnd: day(o.periodEnd),
      value: o.value,
      baseline: o.baseline,
    }));
    for (let i = 0; i < data.length; i += 2000) {
      await prisma.observation.createMany({ data: data.slice(i, i + 2000) });
      rows += Math.min(2000, data.length - i);
    }
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: {
        status: "success",
        finishedAt: new Date(),
        rowsWritten: rows,
        message: `${payload.meta.product} through ${payload.meta.latestPeriodEnd}; baseline ${payload.meta.climatology}`,
      },
    });
    await prisma.dataSource.update({
      where: { id: source.id },
      data: { status: "CONNECTED", lastUpdatedAt: new Date() },
    });
    console.log(`Wrote ${rows} CHIRPS rainfall rows.`);
  } catch (e) {
    await prisma.ingestionRun.update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), rowsWritten: rows, message: String(e) } });
    throw e;
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
