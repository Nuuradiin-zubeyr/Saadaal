// Reference data used by the prototype (and by prisma/seed.ts).
// Region P-codes follow the OCHA COD-AB convention (SO11..SO28).
// District list and district P-codes are PLACEHOLDERS: replace them with the
// official COD-AB admin2 table (91 districts) when loading real data.

import type { DataSource, District, Indicator, Region, RiverStation } from "../types";

type Zone = "northwest" | "northeast" | "central" | "south";

export const REGION_META: (Region & { zone: Zone; annualMm: number; population: number })[] = [
  { pcode: "SO11", name: "Awdal", approximateBoundary: true, zone: "northwest", annualMm: 350, population: 673000 },
  { pcode: "SO12", name: "Woqooyi Galbeed", approximateBoundary: true, zone: "northwest", annualMm: 400, population: 1243000 },
  { pcode: "SO13", name: "Togdheer", approximateBoundary: true, zone: "northwest", annualMm: 250, population: 721000 },
  { pcode: "SO14", name: "Sool", approximateBoundary: true, zone: "northeast", annualMm: 180, population: 327000 },
  { pcode: "SO15", name: "Sanaag", approximateBoundary: true, zone: "northeast", annualMm: 200, population: 545000 },
  { pcode: "SO16", name: "Bari", approximateBoundary: false, zone: "northeast", annualMm: 120, population: 730000 },
  { pcode: "SO17", name: "Nugaal", approximateBoundary: false, zone: "northeast", annualMm: 150, population: 393000 },
  { pcode: "SO18", name: "Mudug", approximateBoundary: false, zone: "central", annualMm: 200, population: 717000 },
  { pcode: "SO19", name: "Galgaduud", approximateBoundary: false, zone: "central", annualMm: 250, population: 569000 },
  { pcode: "SO20", name: "Hiraan", approximateBoundary: false, zone: "central", annualMm: 350, population: 520000 },
  { pcode: "SO21", name: "Middle Shabelle", approximateBoundary: false, zone: "south", annualMm: 450, population: 516000 },
  { pcode: "SO22", name: "Banadir", approximateBoundary: false, zone: "south", annualMm: 420, population: 1650000 },
  { pcode: "SO23", name: "Lower Shabelle", approximateBoundary: false, zone: "south", annualMm: 500, population: 1202000 },
  { pcode: "SO24", name: "Bay", approximateBoundary: false, zone: "south", annualMm: 550, population: 792000 },
  { pcode: "SO25", name: "Bakool", approximateBoundary: false, zone: "south", annualMm: 400, population: 367000 },
  { pcode: "SO26", name: "Gedo", approximateBoundary: false, zone: "south", annualMm: 300, population: 508000 },
  { pcode: "SO27", name: "Middle Juba", approximateBoundary: false, zone: "south", annualMm: 450, population: 362000 },
  { pcode: "SO28", name: "Lower Juba", approximateBoundary: false, zone: "south", annualMm: 400, population: 489000 },
];

export const REGIONS: Region[] = REGION_META.map(({ pcode, name, approximateBoundary }) => ({ pcode, name, approximateBoundary }));

const DISTRICT_NAMES: Record<string, string[]> = {
  SO11: ["Borama", "Baki", "Lughaye", "Zeylac"],
  SO12: ["Hargeysa", "Berbera", "Gebiley"],
  SO13: ["Burco", "Owdweyne", "Buuhoodle", "Sheikh"],
  SO14: ["Laas Caanood", "Caynabo", "Taleex", "Xudun"],
  SO15: ["Ceerigaabo", "Ceel Afweyn", "Laasqoray", "Badhan"],
  SO16: ["Bossaso", "Qardho", "Iskushuban", "Caluula", "Qandala", "Bandarbeyla"],
  SO17: ["Garoowe", "Eyl", "Burtinle"],
  SO18: ["Gaalkacyo", "Hobyo", "Jariiban", "Goldogob", "Xarardheere"],
  SO19: ["Dhuusamarreeb", "Cadaado", "Cabudwaaq", "Ceelbuur", "Ceeldheer"],
  SO20: ["Beledweyne", "Bulo Burto", "Jalalaqsi"],
  SO21: ["Jowhar", "Balcad", "Cadale", "Adan Yabaal"],
  SO22: ["Banadir"],
  SO23: ["Afgooye", "Marka", "Baraawe", "Qoryooley", "Kurtunwaarey", "Sablaale", "Wanla Weyn"],
  SO24: ["Baydhaba", "Buur Hakaba", "Diinsoor", "Qansax Dheere"],
  SO25: ["Xudur", "Waajid", "Tayeeglow", "Ceel Barde", "Rab Dhuure"],
  SO26: ["Garbahaarey", "Baardheere", "Belet Xaawo", "Doolow", "Luuq", "Ceel Waaq"],
  SO27: ["Bu'aale", "Jilib", "Saakow"],
  SO28: ["Kismaayo", "Jamaame", "Badhaadhe", "Afmadow"],
};

export const DISTRICTS: District[] = Object.entries(DISTRICT_NAMES).flatMap(([regionPcode, names]) =>
  names.map((name, i) => ({ pcode: `${regionPcode}${String(i + 1).padStart(2, "0")}`, name, regionPcode })),
);

export const RIVER_STATIONS: RiverStation[] = [
  { code: "SHB-BLW", name: "Beledweyne", river: "Shabelle", regionPcode: "SO20", lat: 4.74, lon: 45.2, moderateLevel: 6.5, highLevel: 7.5, bankfullLevel: 8.3 },
  { code: "SHB-BLB", name: "Bulo Burto", river: "Shabelle", regionPcode: "SO20", lat: 3.85, lon: 45.57, moderateLevel: 6.0, highLevel: 7.0, bankfullLevel: 7.6 },
  { code: "SHB-JOW", name: "Jowhar", river: "Shabelle", regionPcode: "SO21", lat: 2.78, lon: 45.5, moderateLevel: 4.8, highLevel: 5.5, bankfullLevel: 6.0 },
  { code: "SHB-AFG", name: "Afgooye", river: "Shabelle", regionPcode: "SO23", lat: 2.14, lon: 45.12, moderateLevel: 4.5, highLevel: 5.2, bankfullLevel: 5.6 },
  { code: "JUB-DLW", name: "Doolow", river: "Juba", regionPcode: "SO26", lat: 4.16, lon: 42.08, moderateLevel: 5.5, highLevel: 6.5, bankfullLevel: 7.2 },
  { code: "JUB-LUQ", name: "Luuq", river: "Juba", regionPcode: "SO26", lat: 3.8, lon: 42.55, moderateLevel: 5.8, highLevel: 6.8, bankfullLevel: 7.5 },
  { code: "JUB-BRD", name: "Baardheere", river: "Juba", regionPcode: "SO26", lat: 2.34, lon: 42.28, moderateLevel: 6.0, highLevel: 7.0, bankfullLevel: 7.8 },
  { code: "JUB-BUA", name: "Bu'aale", river: "Juba", regionPcode: "SO27", lat: 1.08, lon: 42.58, moderateLevel: 5.0, highLevel: 6.0, bankfullLevel: 6.6 },
];

// Data sources as described in the SAADAAL profile (Section 11).
export const DATA_SOURCES: DataSource[] = [
  {
    key: "chirps", name: "CHIRPS", organization: "Climate Hazards Center, UC Santa Barbara", url: "https://www.chc.ucsb.edu/data/chirps",
    description: "Climate Hazards Group InfraRed Precipitation with Station data. Gridded rainfall estimates for monitoring and historical analysis.",
    status: "IN_DEVELOPMENT", statusNote: "Development has included CHIRPS v3.0 Africa GeoTIFF data and district-level aggregation.",
    spatialResolution: "0.05° grid (~5 km)", temporalResolution: "Dekadal / monthly", licence: "CC0 / public domain",
  },
  {
    key: "noaa_cpc", name: "NOAA Climate Prediction Center", organization: "NOAA", url: "https://www.cpc.ncep.noaa.gov/",
    description: "Climate outlooks and large-scale climate indicators, including ENSO (Oceanic Niño Index).",
    status: "IDENTIFIED", statusNote: "Identified; integration status to be verified.",
    spatialResolution: "Global / ocean basin", temporalResolution: "Monthly", licence: "US Government public domain",
  },
  {
    key: "open_meteo", name: "Open-Meteo", organization: "Open-Meteo", url: "https://open-meteo.com/",
    description: "Weather forecast information and meteorological variables from numerical weather models.",
    status: "IDENTIFIED", statusNote: "Identified; integration status to be verified.",
    spatialResolution: "Model grid (varies, ~10-25 km)", temporalResolution: "Hourly / daily, up to 16 days", licence: "CC BY 4.0",
  },
  {
    key: "fao", name: "FAO information products (ASI, vegetation)", organization: "FAO", url: "https://www.fao.org/",
    description: "Agricultural Stress Index and vegetation-condition context, where available and validated.",
    status: "IDENTIFIED", statusNote: "Exact products and integration status to be confirmed.",
    spatialResolution: "~1 km", temporalResolution: "Dekadal", licence: "To be confirmed",
  },
  {
    key: "nasa_harvest", name: "NASA Harvest", organization: "NASA Food Security and Agriculture Program", url: "https://www.nasaharvest.org/",
    description: "Satellite Earth observation for agriculture and food security.",
    status: "IDENTIFIED", statusNote: "Identified; specific products to be confirmed.",
    spatialResolution: "Varies by product", temporalResolution: "Varies", licence: "To be confirmed",
  },
  {
    key: "ocha_codab", name: "OCHA COD-AB (Administrative Boundaries)", organization: "OCHA / HDX", url: "https://data.humdata.org/",
    description: "Common Operational Datasets - Administrative Boundaries for Somalia (18 regions, 91 districts in the referenced version).",
    status: "IN_DEVELOPMENT", statusNote: "COD-AB framework referenced in development; other OCHA products require verification.",
    spatialResolution: "Admin 0/1/2 polygons", temporalResolution: "Static (versioned)", licence: "CC BY-IGO",
  },
  {
    key: "swalim", name: "SWALIM", organization: "FAO Somalia Water and Land Information Management", url: "https://www.faoswalim.org/",
    description: "Water and land information for Somalia, including river gauge levels on the Juba and Shabelle.",
    status: "IDENTIFIED", statusNote: "Identified; integration status requires verification.",
    spatialResolution: "Gauge stations", temporalResolution: "Daily", licence: "To be confirmed",
  },
  {
    key: "food_security", name: "Food insecurity information (IPC / FEWS NET)", organization: "To be confirmed", url: "https://www.ipcinfo.org/",
    description: "Food insecurity classification information from recognized sources. No indicators or integrations are defined yet.",
    status: "IDENTIFIED", statusNote: "Intended function only; sources and methodology to be defined.",
    spatialResolution: "Region / livelihood zone", temporalResolution: "Seasonal", licence: "To be confirmed",
  },
  {
    key: "official_warnings", name: "Official warnings (competent institutions)", organization: "Authorized national issuers", url: "",
    description: "Warning notices exactly as published by authorized institutions. SAADAAL does not issue warnings.",
    status: "IDENTIFIED", statusNote: "Requires an agreed authorization and data-sharing framework.",
    spatialResolution: "As published", temporalResolution: "As published", licence: "As agreed",
  },
  {
    key: "seasonal_outlook", name: "Regional seasonal outlooks (e.g. ICPAC)", organization: "To be confirmed", url: "https://www.icpac.net/",
    description: "Seasonal rainfall tercile outlooks. Listed as a potential future source.",
    status: "IDENTIFIED", statusNote: "Potential source under evaluation.",
    spatialResolution: "Regional", temporalResolution: "Seasonal", licence: "To be confirmed",
  },
];

export const INDICATORS: Indicator[] = [
  {
    key: "rainfall_dekad", name: "Dekadal rainfall", unit: "mm", kind: "ESTIMATE", frequency: "dekadal", sourceKey: "chirps",
    description: "Total rainfall per 10-day period (dekad), area-averaged from the CHIRPS grid. Baseline is the long-term mean for the same dekad.",
    limitations: "Satellite-based estimate blended with limited station data; not a direct ground observation. Area averages hide local variation.",
  },
  {
    key: "ndvi_anomaly", name: "Vegetation condition (NDVI anomaly)", unit: "index", kind: "INDEX", frequency: "monthly", sourceKey: "fao",
    description: "Deviation of vegetation greenness from the long-term average. Negative values mean drier-than-normal vegetation.",
    limitations: "Affected by cloud cover and land use; product and integration to be confirmed.",
  },
  {
    key: "asi", name: "Agricultural Stress Index", unit: "% area", kind: "INDEX", frequency: "monthly", sourceKey: "fao",
    description: "Share of cropland/grassland affected by drought stress during the season.",
    limitations: "Seasonal indicator; meaningless outside growing seasons. Product to be confirmed.",
  },
  {
    key: "enso_oni", name: "Oceanic Niño Index (ONI)", unit: "°C", kind: "INDEX", frequency: "monthly", sourceKey: "noaa_cpc",
    description: "3-month running mean of sea-surface temperature anomalies in the Niño 3.4 region. ≥ +0.5 El Niño, ≤ -0.5 La Niña.",
    limitations: "Describes large-scale Pacific conditions; not a local impact forecast for Somalia.",
  },
  {
    key: "precip_forecast_daily", name: "Forecast daily rainfall", unit: "mm", kind: "FORECAST", frequency: "daily", sourceKey: "open_meteo",
    description: "Model forecast of daily rainfall, averaged over the area.",
    limitations: "Model-based forecast; uncertainty grows with lead time.",
  },
  {
    key: "ipc_phase", name: "Food insecurity phase", unit: "phase (1-5)", kind: "ASSESSMENT", frequency: "seasonal", sourceKey: "food_security",
    description: "Area classification of acute food insecurity (1 Minimal to 5 Famine).",
    limitations: "Sample values only. Real classifications must keep the original issuer, period and methodology.",
  },
  {
    key: "ipc_pop_p3plus", name: "Population in phase 3 or above", unit: "people", kind: "ASSESSMENT", frequency: "seasonal", sourceKey: "food_security",
    description: "Estimated number of people in Crisis (phase 3) or worse.",
    limitations: "Sample values only.",
  },
];
