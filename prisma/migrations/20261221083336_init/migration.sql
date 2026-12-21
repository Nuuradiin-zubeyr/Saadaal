-- CreateEnum
CREATE TYPE "AdminLevel" AS ENUM ('GLOBAL', 'NATIONAL', 'REGION', 'DISTRICT');

-- CreateEnum
CREATE TYPE "DataKind" AS ENUM ('OBSERVATION', 'ESTIMATE', 'FORECAST', 'INDEX', 'ASSESSMENT');

-- CreateEnum
CREATE TYPE "IntegrationStatus" AS ENUM ('IDENTIFIED', 'IN_DEVELOPMENT', 'CONNECTED', 'PAUSED');

-- CreateEnum
CREATE TYPE "WarningStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Region" (
    "id" SERIAL NOT NULL,
    "pcode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameSo" TEXT,
    "approximateBoundary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Region_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "District" (
    "id" SERIAL NOT NULL,
    "pcode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "regionId" INTEGER NOT NULL,

    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSource" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "IntegrationStatus" NOT NULL DEFAULT 'IDENTIFIED',
    "statusNote" TEXT,
    "spatialResolution" TEXT,
    "temporalResolution" TEXT,
    "licence" TEXT,
    "lastUpdatedAt" TIMESTAMP(3),

    CONSTRAINT "DataSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Indicator" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "kind" "DataKind" NOT NULL,
    "frequency" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "limitations" TEXT NOT NULL,
    "sourceId" INTEGER NOT NULL,

    CONSTRAINT "Indicator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Observation" (
    "id" BIGSERIAL NOT NULL,
    "indicatorId" INTEGER NOT NULL,
    "level" "AdminLevel" NOT NULL,
    "areaCode" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "baseline" DOUBLE PRECISION,
    "ingestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Observation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiverStation" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "river" TEXT NOT NULL,
    "regionPcode" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lon" DOUBLE PRECISION NOT NULL,
    "moderateLevel" DOUBLE PRECISION NOT NULL,
    "highLevel" DOUBLE PRECISION NOT NULL,
    "bankfullLevel" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "RiverStation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiverReading" (
    "id" BIGSERIAL NOT NULL,
    "stationId" INTEGER NOT NULL,
    "observedAt" DATE NOT NULL,
    "levelM" DOUBLE PRECISION NOT NULL,
    "isForecast" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RiverReading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Warning" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL,
    "validTo" TIMESTAMP(3) NOT NULL,
    "status" "WarningStatus" NOT NULL,
    "summary" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "areaCodes" TEXT[],
    "isSample" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Warning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeasonalOutlook" (
    "id" SERIAL NOT NULL,
    "season" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "areaCode" TEXT NOT NULL,
    "below" INTEGER NOT NULL,
    "normal" INTEGER NOT NULL,
    "above" INTEGER NOT NULL,

    CONSTRAINT "SeasonalOutlook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngestionRun" (
    "id" SERIAL NOT NULL,
    "sourceId" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "rowsWritten" INTEGER NOT NULL DEFAULT 0,
    "message" TEXT,

    CONSTRAINT "IngestionRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Region_pcode_key" ON "Region"("pcode");

-- CreateIndex
CREATE UNIQUE INDEX "District_pcode_key" ON "District"("pcode");

-- CreateIndex
CREATE UNIQUE INDEX "DataSource_key_key" ON "DataSource"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Indicator_key_key" ON "Indicator"("key");

-- CreateIndex
CREATE INDEX "Observation_indicatorId_level_periodStart_idx" ON "Observation"("indicatorId", "level", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "Observation_indicatorId_areaCode_periodStart_key" ON "Observation"("indicatorId", "areaCode", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "RiverStation_code_key" ON "RiverStation"("code");

-- CreateIndex
CREATE UNIQUE INDEX "RiverReading_stationId_observedAt_isForecast_key" ON "RiverReading"("stationId", "observedAt", "isForecast");

-- CreateIndex
CREATE UNIQUE INDEX "Warning_reference_key" ON "Warning"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "SeasonalOutlook_season_issuer_areaCode_key" ON "SeasonalOutlook"("season", "issuer", "areaCode");

-- AddForeignKey
ALTER TABLE "District" ADD CONSTRAINT "District_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Indicator" ADD CONSTRAINT "Indicator_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DataSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Observation" ADD CONSTRAINT "Observation_indicatorId_fkey" FOREIGN KEY ("indicatorId") REFERENCES "Indicator"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiverReading" ADD CONSTRAINT "RiverReading_stationId_fkey" FOREIGN KEY ("stationId") REFERENCES "RiverStation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngestionRun" ADD CONSTRAINT "IngestionRun_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DataSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
