import { hasOneMap, OneMapError, searchPlaces } from "@/lib/onemap";

// GET /api/places?q=120412  ->  { configured, places: [{ postal, name, street, address, location }] }
// Any Singapore address via OneMap, for search results beyond our own buildings.

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  if (!hasOneMap()) return Response.json({ configured: false, places: [] });
  try {
    return Response.json({ configured: true, places: await searchPlaces(q) });
  } catch (e) {
    console.error("[onemap]", e);
    const error = e instanceof OneMapError ? e.message : "OneMap search failed";
    return Response.json({ configured: true, places: [], error }, { status: 502 });
  }
}
