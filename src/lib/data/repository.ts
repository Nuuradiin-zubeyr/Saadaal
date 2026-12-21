import type {
  DataSource, District, Indicator, IngestionRun, Observation, Region,
  RiverReading, RiverStation, SeasonalOutlook, SeriesQuery, Warning,
} from "../types";

/**
 * The only way pages read data. Two implementations exist:
 *  - mockRepository: synthetic data generated in memory (default)
 *  - dbRepository:   PostgreSQL through Prisma (DATA_SOURCE=postgres)
 * Swapping to real data means writing adapters that fill PostgreSQL;
 * no page needs to change.
 */
export interface Repository {
  mode: "mock" | "postgres";
  getAsOf(): Promise<string>;
  getRegions(): Promise<Region[]>;
  getDistricts(regionPcode?: string): Promise<District[]>;
  getDataSources(): Promise<DataSource[]>;
  getIndicators(): Promise<Indicator[]>;
  /** Time series for one indicator and one area, ordered by period. */
  getSeries(q: SeriesQuery): Promise<Observation[]>;
  /** Latest period available for an indicator, one row per area at that level. */
  getLatest(indicator: string, level: "REGION" | "DISTRICT"): Promise<Observation[]>;
  /** All rows for an indicator at a level within a date window. */
  getWindow(indicator: string, level: "REGION" | "DISTRICT" | "NATIONAL", from: string, to?: string): Promise<Observation[]>;
  getRiverStations(): Promise<RiverStation[]>;
  getRiverReadings(stationCode?: string): Promise<RiverReading[]>;
  getWarnings(): Promise<Warning[]>;
  getSeasonalOutlooks(): Promise<SeasonalOutlook[]>;
  getIngestionRuns(): Promise<IngestionRun[]>;
}
