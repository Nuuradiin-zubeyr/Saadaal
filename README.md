# SAADAAL prototype

Clickable prototype of **SAADAAL**, the National Climate Intelligence and Early Warning
Decision-Support Platform for Somalia. Built with **Next.js 16 (App Router) + TypeScript +
Tailwind**, with a **PostgreSQL** schema (Prisma 7) ready for real data.

> Rainfall figures are CHIRPS v3 estimates aggregated to OCHA COD-AB boundaries.
> Other figures are synthetic sample data for design review and must not be used
> for decisions. SAADAAL does not issue official warnings.

## Pages (the eight core components + data sources)

| Route | Component (profile §10) | What it shows |
|---|---|---|
| `/` | 10.1 National Overview | KPI tiles, season-to-date rainfall map, regional ranking, national rainfall chart, active warnings, data status |
| `/map` | 10.2 National Risk Map | Choropleth with 6 switchable layers, click a region for its districts and all indicators |
| `/climate` | 10.3 Climate & Drought | ENSO (ONI), seasonal tercile outlook, NDVI anomaly heat-table, agricultural stress |
| `/rainfall` | 10.4 Rainfall Monitoring | Dekadal CHIRPS v3.0 rainfall vs 1991–2020 mean, national or per region, district aggregation |
| `/floods` | 10.5 Flood Information | Juba and Shabelle gauges vs thresholds, 90-day + forecast charts, basin rainfall forecast (kept separate, no invented risk score) |
| `/warnings` | 10.6 Early-Warning Information | Warnings exactly as published: issuer, dates, validity, status, coverage, filters |
| `/analytics` | 10.7 Analytics & Trends | Compare up to 3 areas, compare years, table view, CSV download |
| `/food-security` | 10.8 Food Insecurity | Phase map, population in phase 3+, regional table |
| `/sources` | §11 Data sources | Every source with integration status, indicators, ingestion run log |

Every dataset carries a source tag: kind (estimate / forecast / observation / index /
assessment), source, unit, period, resolution and limitations, as the profile requires.

## Run it

```bash
npm install
npm run dev            # http://localhost:3000, sample data in memory, no database needed
```

### With PostgreSQL

```bash
cp .env.example .env    # set DATABASE_URL, then DATA_SOURCE=postgres
npm run db:migrate      # creates the tables (prisma/migrations)
npm run db:seed         # loads reference data + the same sample data
npm run dev
```

`npm run db:seed:reference` loads only regions, districts, sources, indicators and river
stations (no sample time series), which is the starting point once real adapters exist.

## How real data plugs in

```
source (CHIRPS, NOAA, Open-Meteo, SWALIM ...)
   └─ adapter script  (scripts/adapters/*.ts, run on a schedule)
        └─ PostgreSQL  Observation / RiverReading / Warning / SeasonalOutlook tables
             └─ src/lib/data/db-repository.ts
                  └─ pages (unchanged)
```

* **One generic time-series table.** `Observation` = indicator + area P-code + period +
  value (+ optional long-term mean in `baseline`). A new dataset is a new `Indicator` row and
  an adapter; no schema change and no page change.
* **Areas use OCHA P-codes** (`SO` national, `SO11`..`SO28` regions, district codes).
* **Every indicator belongs to a `DataSource`**, so the UI can always show provenance.
* **`IngestionRun`** logs each adapter run; the Data Sources page shows it.
* `scripts/adapters/open-meteo.ts` is a complete example adapter (fetch, upsert, log run).
* Pages only talk to the `Repository` interface (`src/lib/data/repository.ts`).
  `DATA_SOURCE=mock` uses `mock-repository.ts`; `DATA_SOURCE=postgres` uses `db-repository.ts`.

### Things to replace before real use

1. **Rainfall.** `scripts/adapters/chirps_v3.py` downloads CHIRPS v3.0 dekadal GeoTIFFs,
   takes the unweighted mean of cells touching each COD-AB polygon, and writes
   `data/chirps/rainfall_dekad.json`. The default mock repository reads that file for
   `rainfall_dekad`. Observations currently end on 10 December 2026. October–November
   2026 is CHIRPS Final; D1 December 2026 is CHIRPS Preliminary. This is a static
   extract, not a live CHIRPS API.
2. **Boundaries.** Region outlines and district lists now come from OCHA COD-AB
   (`data/codab/`, `public/geo/som_adm1.geojson`).
3. **River thresholds and station coordinates** are sample values.
4. **Warnings, outlooks and food insecurity data** are labelled samples.

## Project layout

```
prisma/schema.prisma          database schema
prisma/seed.ts                reference + sample data loader
scripts/adapters/             data-source adapters (CHIRPS v3, Open-Meteo example)
src/app/                      pages and API routes (/api/series, /api/regions)
src/components/               UI, charts (Recharts), map (Leaflet)
src/lib/data/                 repository interface, mock + PostgreSQL implementations
src/lib/mock/                 reference lists and the synthetic data generator
public/geo/                   boundary GeoJSON
```
