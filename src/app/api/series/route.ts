import { repo } from "@/lib/data";
import type { NextRequest } from "next/server";

// GET /api/series?indicator=rainfall_dekad&area=SO24&from=2025-01-01&to=2026-12-31&format=csv
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const indicator = p.get("indicator");
  const area = p.get("area") ?? "SO";
  if (!indicator) return Response.json({ error: "indicator is required" }, { status: 400 });
  const rows = await repo.getSeries({ indicator, areaCode: area, from: p.get("from") ?? undefined, to: p.get("to") ?? undefined });
  if (p.get("format") === "csv") {
    const csv = ["indicator,area_code,level,period_start,period_end,value,baseline",
      ...rows.map((r) => [r.indicatorKey, r.areaCode, r.level, r.periodStart, r.periodEnd, r.value, r.baseline ?? ""].join(","))].join("\n");
    return new Response(csv, { headers: { "content-type": "text/csv", "content-disposition": `attachment; filename="saadaal_${indicator}_${area}.csv"` } });
  }
  return Response.json({ mode: repo.mode, rows });
}
