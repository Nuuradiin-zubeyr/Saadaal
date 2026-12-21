// Loads reference data and SAMPLE time series into PostgreSQL.
// Run: npm run db:seed   (after `npm run db:migrate`)
//
// When real adapters exist, keep the reference part (regions, districts,
// sources, indicators, stations) and drop the sample time series.

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { generateMockData } from "../src/lib/mock/generate";
import { DATA_SOURCES, DISTRICTS, INDICATORS, REGIONS, RIVER_STATIONS } from "../src/lib/mock/reference";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const day = (s: string) => new Date(s.length === 10 ? s + "T00:00:00Z" : s);

async function main() {
  const withSample = !process.argv.includes("--reference-only");
  console.log("Clearing tables…");
  await prisma.$transaction([
    prisma.observation.deleteMany(), prisma.riverReading.deleteMany(), prisma.ingestionRun.deleteMany(),
    prisma.warning.deleteMany(), prisma.seasonalOutlook.deleteMany(), prisma.indicator.deleteMany(),
    prisma.dataSource.deleteMany(), prisma.riverStation.deleteMany(), prisma.district.deleteMany(), prisma.region.deleteMany(),
  ]);

  console.log("Reference data…");
  for (const r of REGIONS) await prisma.region.create({ data: r });
  const regionIds = Object.fromEntries((await prisma.region.findMany()).map((r) => [r.pcode, r.id]));
  await prisma.district.createMany({ data: DISTRICTS.map((d) => ({ pcode: d.pcode, name: d.name, regionId: regionIds[d.regionPcode] })) });
  for (const s of DATA_SOURCES) await prisma.dataSource.create({ data: { ...s, lastUpdatedAt: null } });
  const sourceIds = Object.fromEntries((await prisma.dataSource.findMany()).map((s) => [s.key, s.id]));
  for (const { sourceKey, ...i } of INDICATORS) await prisma.indicator.create({ data: { ...i, sourceId: sourceIds[sourceKey] } });
  const indicatorIds = Object.fromEntries((await prisma.indicator.findMany()).map((i) => [i.key, i.id]));
  await prisma.riverStation.createMany({ data: RIVER_STATIONS });
  const stationIds = Object.fromEntries((await prisma.riverStation.findMany()).map((s) => [s.code, s.id]));

  if (!withSample) return;
  const mock = generateMockData();
  console.log(`Sample observations: ${mock.observations.length}…`);
  const obs = mock.observations.map((o) => ({
    indicatorId: indicatorIds[o.indicatorKey], level: o.level, areaCode: o.areaCode,
    periodStart: day(o.periodStart), periodEnd: day(o.periodEnd), value: o.value, baseline: o.baseline ?? null,
  }));
  for (let i = 0; i < obs.length; i += 5000) await prisma.observation.createMany({ data: obs.slice(i, i + 5000) });
  await prisma.riverReading.createMany({ data: mock.riverReadings.map((r) => ({ stationId: stationIds[r.stationCode], observedAt: day(r.observedAt), levelM: r.levelM, isForecast: r.isForecast })) });
  await prisma.warning.createMany({ data: mock.warnings.map((w) => ({ ...w, issuedAt: day(w.issuedAt), validFrom: day(w.validFrom), validTo: day(w.validTo) })) });
  await prisma.seasonalOutlook.createMany({ data: mock.outlooks.map((o) => ({ ...o, issuedAt: day(o.issuedAt) })) });
  await prisma.ingestionRun.createMany({ data: mock.runs.map(({ sourceKey, ...r }) => ({ ...r, sourceId: sourceIds[sourceKey], startedAt: day(r.startedAt), finishedAt: r.finishedAt ? day(r.finishedAt) : null })) });
  for (const key of new Set(mock.runs.filter((r) => r.status === "success").map((r) => r.sourceKey))) {
    const last = mock.runs.filter((r) => r.sourceKey === key && r.status === "success").map((r) => r.finishedAt!).sort().at(-1)!;
    await prisma.dataSource.update({ where: { key }, data: { lastUpdatedAt: day(last) } });
  }
}

main()
  .then(() => console.log("Seed complete."))
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
