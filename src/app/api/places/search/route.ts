import { getCurrentUser, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const query = new URL(request.url).searchParams.get("q")?.trim();
  if (!query || query.length < 2) return Response.json({ places: [] });
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q=${encodeURIComponent(query)}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Memora Journal/1.0 (personal journal map)",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Map search unavailable");
    const data = await response.json();
    return Response.json({
      places: data.map((place: any) => ({
        name: place.name || place.display_name.split(",")[0],
        address: place.display_name,
        latitude: Number(place.lat),
        longitude: Number(place.lon),
        type: place.type,
      })),
    });
  } catch {
    return Response.json({ places: [], error: "Map search is unavailable right now." }, { status: 502 });
  }
}