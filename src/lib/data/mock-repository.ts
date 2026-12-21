import { generateMockData, type MockDataset } from "../mock/generate";
import { DATA_SOURCES, DISTRICTS, INDICATORS, REGIONS, RIVER_STATIONS } from "../mock/reference";
import type { Observation } from "../types";
import type { Repository } from "./repository";

let cache: { day: string; data: MockDataset } | null = null;
function data(): MockDataset {
  const day = new Date().toISOString().slice(0, 10);
  if (!cache || cache.day !== day) cache = { day, data: generateMockData() };
  return cache.data;
}

function latestPerArea(rows: Observation[]): Observation[] {
  const latest = rows.reduce((m, r) => (r.periodStart > m ? r.periodStart : m), "");
  return rows.filter((r) => r.periodStart === latest);
}

export const mockRepository: Repository = {
  mode: "mock",
  async getAsOf() { return data().asOf; },
  async getRegions() { return REGIONS; },
  async getDistricts(regionPcode) {
    return regionPcode ? DISTRICTS.filter((d) => d.regionPcode === regionPcode) : DISTRICTS;
  },
  async getDataSources() {
    const runs = data().runs;
    return DATA_SOURCES.map((s) => {
      const ok = runs.filter((r) => r.sourceKey === s.key && r.status === "success").map((r) => r.finishedAt!).sort();
      return { ...s, lastUpdatedAt: ok.at(-1) ?? null };
    });
  },
  async getIndicators() { return INDICATORS; },
  async getSeries({ indicator, areaCode, from, to }) {
    return data().observations
      .filter((o) => o.indicatorKey === indicator && o.areaCode === areaCode && (!from || o.periodStart >= from) && (!to || o.periodStart <= to))
      .sort((a, b) => a.periodStart.localeCompare(b.periodStart));
  },
  async getLatest(indicator, level) {
    return latestPerArea(data().observations.filter((o) => o.indicatorKey === indicator && o.level === level));
  },
  async getWindow(indicator, level, from, to) {
    return data().observations
      .filter((o) => o.indicatorKey === indicator && o.level === level && o.periodStart >= from && (!to || o.periodStart <= to))
      .sort((a, b) => a.periodStart.localeCompare(b.periodStart));
  },
  async getRiverStations() { return RIVER_STATIONS; },
  async getRiverReadings(stationCode) {
    return data().riverReadings.filter((r) => !stationCode || r.stationCode === stationCode);
  },
  async getWarnings() { return [...data().warnings].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)); },
  async getSeasonalOutlooks() { return data().outlooks; },
  async getIngestionRuns() { return [...data().runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt)); },
};
