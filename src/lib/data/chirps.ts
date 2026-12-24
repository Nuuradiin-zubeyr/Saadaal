import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Observation } from "../types";

export interface ChirpsPeriod {
  periodStart: string;
  periodEnd: string;
  product: "final" | "preliminary";
}

export interface ChirpsMeta {
  product: string;
  organization: string;
  sourceUrl: string;
  licence: string;
  spatialResolution: string;
  climatology: string;
  boundaries: string;
  aggregation: string;
  latestFinalPeriodEnd: string;
  latestPeriodEnd: string;
  preliminaryPeriodStarts: string[];
  observationStart: string;
  generatedAt: string;
  rows: number;
  periods: ChirpsPeriod[];
}

interface ChirpsFile {
  meta: ChirpsMeta;
  observations: Observation[];
}

let cache: ChirpsFile | null = null;

function load(): ChirpsFile {
  if (!cache) {
    const path = join(process.cwd(), "data", "chirps", "rainfall_dekad.json");
    cache = JSON.parse(readFileSync(path, "utf8")) as ChirpsFile;
  }
  return cache;
}

export function chirpsMeta(): ChirpsMeta {
  return load().meta;
}

export function chirpsObservations(): Observation[] {
  return load().observations;
}

export function isChirpsRainfall(indicator: string) {
  return indicator === "rainfall_dekad";
}

export function chirpsProductFor(periodStart: string): ChirpsPeriod["product"] | null {
  return load().meta.periods.find((p) => p.periodStart === periodStart)?.product ?? null;
}

/** Verified during the 23 Dec 2026 audit: CHIRPS cells touching COD-AB Somalia admin0. */
export const CHIRPS_NATIONAL_CELLS = 21402;

export function chirpsProductLabel(product: ChirpsPeriod["product"] | null | undefined) {
  if (product === "preliminary") return "CHIRPS Preliminary";
  if (product === "final") return "CHIRPS Final";
  return "CHIRPS product unknown";
}
