import { nearestMotoLots } from "@/lib/moto-lots";

// GET /api/moto-lots?lat=1.3149&lng=103.7644
// Returns { lots: MotoLot[] }: nearest HDB carparks (within 1.5 km) with free motorcycle lots right now.
// Data: data.gov.sg carpark availability + HDB carpark information (Singapore Open Data Licence).

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  // Only Singapore coordinates make sense here
  if (!(lat > 1.1 && lat < 1.5 && lng > 103.5 && lng < 104.2)) {
    return new Response("Send lat and lng inside Singapore", { status: 400 });
  }
  try {
    const lots = await nearestMotoLots({ lat, lng });
    return Response.json({ lots });
  } catch (e) {
    console.error("Motorcycle lots lookup failed:", e);
    return new Response("Live carpark data is unavailable right now", { status: 502 });
  }
}
