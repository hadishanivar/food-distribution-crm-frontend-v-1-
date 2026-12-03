export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return Response.json({ error: "invalid coordinates" }, { status: 400 });
  }
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("accept-language", "fa");
    const response = await fetch(url, {
      headers: {
        "User-Agent": "ParmisCRM/1.0 (food distribution demo)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error("geocode failed");
    const data = (await response.json()) as { display_name?: string; address?: Record<string, string> };
    return Response.json({
      address: data.display_name ?? "",
      city: data.address?.city ?? data.address?.town ?? data.address?.suburb ?? "",
    });
  } catch {
    return Response.json({ address: "" }, { status: 200 });
  }
}
