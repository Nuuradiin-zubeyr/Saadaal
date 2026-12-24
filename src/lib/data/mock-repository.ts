import { generateMockData, type MockDataset } from "../mock/generate";
import { DATA_SOURCES, DISTRICTS, INDICATORS, REGIONS, RIVER_STATIONS } from "../mock/reference";
import type { Observation } from "../types";
import { chirpsMeta, chirpsObservations, isChirpsRainfall } from "./chirps";
import type { Repository } from "./repository";

let cache: { day: string; data: MockDataset } | null = null;
function data(): MockDataset {
  const day = new Date().toISOString().slice(0, 10);
  if (!cache || cache.day !== day) cache = { day, data: generateMockData() };
  return cache.data;
}

function rainfall(): Observation[] {
  return chirpsObservations();
}

function latestPerArea(rows: Observation[]): Observation[] {
  const latest = rows.reduce((m, r) => (r.periodStart > m ? r.periodStart : m), "");
  return rows.filter((r) => r.periodStart === latest);
}

function seriesFrom(rows: Observation[], indicator: string, areaCode: string, from?: string, to?: string) {
  return rows
    .filter((o) => o.indicatorKey === indicator && o.areaCode === areaCode && (!from || o.periodStart >= from) && (!to || o.periodStart <= to))
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart));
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
    const chirpsUpdated = chirpsMeta().generatedAt;
    return DATA_SOURCES.map((s) => {
      if (s.key === "chirps" || s.key === "ocha_codab") {
        return { ...s, lastUpdatedAt: chirpsUpdated };
      }
      const ok = runs.filter((r) => r.sourceKey === s.key && r.status === "success").map((r) => r.finishedAt!).sort();
      return { ...s, lastUpdatedAt: ok.at(-1) ?? null };
    });
  },
  async getIndicators() { return INDICATORS; },
  async getSeries({ indicator, areaCode, from, to }) {
    if (isChirpsRainfall(indicator)) return seriesFrom(rainfall(), indicator, areaCode, from, to);
    return seriesFrom(data().observations, indicator, areaCode, from, to);
  },
  async getLatest(indicator, level) {
    const rows = isChirpsRainfall(indicator) ? rainfall() : data().observations;
    return latestPerArea(rows.filter((o) => o.indicatorKey === indicator && o.level === level));
  },
  async getWindow(indicator, level, from, to) {
    const rows = isChirpsRainfall(indicator) ? rainfall() : data().observations;
    return rows
      .filter((o) => o.indicatorKey === indicator && o.level === level && o.periodStart >= from && (!to || o.periodStart <= to))
      .sort((a, b) => a.periodStart.localeCompare(b.periodStart));
  },
  async getRiverStations() { return RIVER_STATIONS; },
  async getRiverReadings(stationCode) {
    return data().riverReadings.filter((r) => !stationCode || r.stationCode === stationCode);
  },
  async getWarnings() { return [...data().warnings].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)); },
  async getSeasonalOutlooks() { return data().outlooks; },
  async getIngestionRuns() {
    const meta = chirpsMeta();
    const real = [
      {
        sourceKey: "chirps",
        startedAt: meta.generatedAt,
        finishedAt: meta.generatedAt,
        status: "success" as const,
        rowsWritten: meta.rows,
        message: `${meta.product} dekadal estimates through ${meta.latestPeriodEnd} (CHIRPS Final through ${meta.latestFinalPeriodEnd}; D1 December 2026 CHIRPS Preliminary); unweighted COD-AB cell mean; baseline ${meta.climatology}`,
      },
      {
        sourceKey: "ocha_codab",
        startedAt: meta.generatedAt,
        finishedAt: meta.generatedAt,
        status: "success" as const,
        rowsWritten: 110,
        message: meta.boundaries,
      },
    ];
    const sample = data().runs.filter((r) => r.sourceKey !== "chirps" && r.sourceKey !== "ocha_codab");
    return [...real, ...sample].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },
};
