import { getPrisma } from "../db";
import type { AdminLevel, Observation, RiverStation, Warning } from "../types";
import type { Repository } from "./repository";

const d = (x: Date) => x.toISOString().slice(0, 10);
const dt = (x: Date | null | undefined) => (x ? x.toISOString() : null);

type ObsRow = { indicator: { key: string }; level: AdminLevel; areaCode: string; periodStart: Date; periodEnd: Date; value: number; baseline: number | null };
const toObs = (o: ObsRow): Observation => ({
  indicatorKey: o.indicator.key, level: o.level, areaCode: o.areaCode,
  periodStart: d(o.periodStart), periodEnd: d(o.periodEnd), value: o.value, baseline: o.baseline,
});
const withKey = { indicator: { select: { key: true } } } as const;

export const dbRepository: Repository = {
  mode: "postgres",
  async getAsOf() {
    // "As of" is the viewing date; each dataset shows its own period next to it.
    return d(new Date());
  },

  async getRegions() {
    const rows = await getPrisma().region.findMany({ orderBy: { pcode: "asc" } });
    return rows.map(({ pcode, name, nameSo, approximateBoundary }) => ({ pcode, name, nameSo, approximateBoundary }));
  },
  async getDistricts(regionPcode) {
    const rows = await getPrisma().district.findMany({
      where: regionPcode ? { region: { pcode: regionPcode } } : undefined,
      include: { region: true }, orderBy: { pcode: "asc" },
    });
    return rows.map((r) => ({ pcode: r.pcode, name: r.name, regionPcode: r.region.pcode }));
  },
  async getDataSources() {
    const rows = await getPrisma().dataSource.findMany({ orderBy: { id: "asc" } });
    return rows.map((s) => ({ ...s, lastUpdatedAt: dt(s.lastUpdatedAt) }));
  },
  async getIndicators() {
    const rows = await getPrisma().indicator.findMany({ include: { source: true } });
    return rows.map(({ key, name, unit, kind, frequency, description, limitations, source }) => ({ key, name, unit, kind, frequency, description, limitations, sourceKey: source.key }));
  },
  async getSeries({ indicator, areaCode, from, to }) {
    const rows = await getPrisma().observation.findMany({
      where: { indicator: { key: indicator }, areaCode, periodStart: { gte: from ? new Date(from) : undefined, lte: to ? new Date(to) : undefined } },
      include: withKey, orderBy: { periodStart: "asc" },
    });
    return rows.map(toObs);
  },
  async getLatest(indicator, level) {
    const p = getPrisma();
    const last = await p.observation.aggregate({ where: { indicator: { key: indicator }, level }, _max: { periodStart: true } });
    if (!last._max.periodStart) return [];
    const rows = await p.observation.findMany({ where: { indicator: { key: indicator }, level, periodStart: last._max.periodStart }, include: withKey });
    return rows.map(toObs);
  },
  async getWindow(indicator, level, from, to) {
    const rows = await getPrisma().observation.findMany({
      where: { indicator: { key: indicator }, level, periodStart: { gte: new Date(from), lte: to ? new Date(to) : undefined } },
      include: withKey, orderBy: { periodStart: "asc" },
    });
    return rows.map(toObs);
  },
  async getRiverStations() {
    const rows = await getPrisma().riverStation.findMany({ orderBy: { id: "asc" } });
    return rows.map(({ id: _id, ...s }) => s as RiverStation);
  },
  async getRiverReadings(stationCode) {
    const rows = await getPrisma().riverReading.findMany({
      where: stationCode ? { station: { code: stationCode } } : undefined,
      include: { station: { select: { code: true } } }, orderBy: { observedAt: "asc" },
    });
    return rows.map((r) => ({ stationCode: r.station.code, observedAt: d(r.observedAt), levelM: r.levelM, isForecast: r.isForecast }));
  },
  async getWarnings() {
    const rows = await getPrisma().warning.findMany({ orderBy: { issuedAt: "desc" } });
    return rows.map(({ id: _id, ...w }): Warning => ({
      ...w, issuedAt: w.issuedAt.toISOString(), validFrom: w.validFrom.toISOString(), validTo: w.validTo.toISOString(),
    }));
  },
  async getSeasonalOutlooks() {
    const rows = await getPrisma().seasonalOutlook.findMany();
    return rows.map(({ id: _id, ...o }) => ({ ...o, issuedAt: o.issuedAt.toISOString() }));
  },
  async getIngestionRuns() {
    const rows = await getPrisma().ingestionRun.findMany({ include: { source: true }, orderBy: { startedAt: "desc" }, take: 50 });
    return rows.map((r) => ({
      sourceKey: r.source.key, startedAt: r.startedAt.toISOString(), finishedAt: dt(r.finishedAt),
      status: r.status as "success" | "failed" | "running", rowsWritten: r.rowsWritten, message: r.message,
    }));
  },
};
