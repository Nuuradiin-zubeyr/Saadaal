import { repo } from "@/lib/data";
import { chirpsMeta } from "@/lib/data/chirps";
import { fmtDate } from "@/lib/format";
import { PageHeader, RainfallAsOf } from "@/components/ui";
import { RainfallProvenance } from "@/components/RainfallProvenance";
import { AnalyticsExplorer } from "./AnalyticsExplorer";

export default async function AnalyticsPage() {
  const [asOf, regions, districts, indicators, sources] = await Promise.all([
    repo.getAsOf(), repo.getRegions(), repo.getDistricts(), repo.getIndicators(), repo.getDataSources(),
  ]);
  const rainAsOf = chirpsMeta().latestPeriodEnd;
  return (
    <>
      <PageHeader title="Analytics & Trends" subtitle="Explore historical and recent information as time series. Compare up to three areas, compare years, and download the data.">
        <div className="flex flex-wrap items-center gap-2">
          <RainfallAsOf date={rainAsOf} />
          <span className="rounded-full bg-white px-3 py-1 text-xs text-neutral-600 ring-1 ring-neutral-200">Sample series as of {fmtDate(asOf)}</span>
        </div>
      </PageHeader>
      <div className="mb-4"><RainfallProvenance compact /></div>
      <AnalyticsExplorer asOf={asOf} rainAsOf={rainAsOf} regions={regions} districts={districts}
        indicators={indicators.filter((i) => i.kind !== "FORECAST")}
        sources={sources.map((s) => ({ key: s.key, name: s.name }))} />
    </>
  );
}
