import { repo } from "@/lib/data";

// GET /api/regions -> regions with their districts
export async function GET() {
  const [regions, districts] = await Promise.all([repo.getRegions(), repo.getDistricts()]);
  return Response.json(regions.map((r) => ({ ...r, districts: districts.filter((d) => d.regionPcode === r.pcode) })));
}
