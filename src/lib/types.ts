// Shared domain types. These mirror prisma/schema.prisma but use plain
// strings for dates so they can be passed from server to client components.

export type AdminLevel = "GLOBAL" | "NATIONAL" | "REGION" | "DISTRICT";
export type DataKind = "OBSERVATION" | "ESTIMATE" | "FORECAST" | "INDEX" | "ASSESSMENT";
export type IntegrationStatus = "IDENTIFIED" | "IN_DEVELOPMENT" | "CONNECTED" | "PAUSED";
export type WarningStatus = "ACTIVE" | "EXPIRED" | "CANCELLED";

export interface Region {
  pcode: string;
  name: string;
  nameSo?: string | null;
  approximateBoundary: boolean;
}

export interface District {
  pcode: string;
  name: string;
  regionPcode: string;
}

export interface DataSource {
  key: string;
  name: string;
  organization: string;
  url: string;
  description: string;
  status: IntegrationStatus;
  statusNote?: string | null;
  spatialResolution?: string | null;
  temporalResolution?: string | null;
  licence?: string | null;
  lastUpdatedAt?: string | null;
}

export interface Indicator {
  key: string;
  name: string;
  unit: string;
  kind: DataKind;
  frequency: string;
  description: string;
  limitations: string;
  sourceKey: string;
}

export interface Observation {
  indicatorKey: string;
  level: AdminLevel;
  areaCode: string;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string;
  value: number;
  baseline?: number | null;
}

export interface RiverStation {
  code: string;
  name: string;
  river: "Juba" | "Shabelle";
  regionPcode: string;
  lat: number;
  lon: number;
  moderateLevel: number;
  highLevel: number;
  bankfullLevel: number;
}

export interface RiverReading {
  stationCode: string;
  observedAt: string;
  levelM: number;
  isForecast: boolean;
}

export interface Warning {
  reference: string;
  title: string;
  issuer: string;
  category: string;
  severity: string;
  issuedAt: string;
  validFrom: string;
  validTo: string;
  status: WarningStatus;
  summary: string;
  sourceUrl?: string | null;
  areaCodes: string[];
  isSample: boolean;
}

export interface SeasonalOutlook {
  season: string;
  issuer: string;
  issuedAt: string;
  areaCode: string;
  below: number;
  normal: number;
  above: number;
}

export interface IngestionRun {
  sourceKey: string;
  startedAt: string;
  finishedAt?: string | null;
  status: "success" | "failed" | "running";
  rowsWritten: number;
  message?: string | null;
}

export interface SeriesQuery {
  indicator: string;
  areaCode: string; // "SO" for national, region or district pcode, "GLOBAL"
  from?: string;
  to?: string;
}
