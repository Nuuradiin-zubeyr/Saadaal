import { repo } from "@/lib/data";
import { AsOf, PageHeader } from "@/components/ui";
import { AnalyticsExplorer } from "./AnalyticsExplorer";

export default async function AnalyticsPage() {
  const [asOf, regions, districts, indicators, sources] = await Promise.all([
    repo.getAsOf(), repo.getRegions(), repo.getDistricts(), repo.getIndicators(), repo.getDataSources(),
  ]);
  return (
    <>
      <PageHeader title="Analytics & Trends" subtitle="Explore historical and recent information as time series. Compare up to three areas, compare years, and download the data.">
        <AsOf date={asOf} />
      </PageHeader>
      <AnalyticsExplorer asOf={asOf} regions={regions} districts={districts}
        indicators={indicators.filter((i) => i.kind !== "FORECAST")}
        sources={sources.map((s) => ({ key: s.key, name: s.name }))} />
    </>
  );
}
