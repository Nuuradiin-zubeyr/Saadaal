import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Observation } from "../types";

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
