const OPENSKY_URL = "https://opensky-network.org/api/states/all";
const BOX_KEYS = ["lamin", "lomin", "lamax", "lomax"];

// First entry is the fallback; change it if your Pages origin differs
const ALLOWED_ORIGINS = [
  "https://hkfact.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin");

    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin)
        ? origin
        : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };

    const json = (body, status = 200) =>
      Response.json(body, { status, headers: cors });

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    const url = new URL(request.url);

    if (url.pathname !== "/flights" || request.method !== "GET") {
      return json({ error: "Not found" }, 404);
    }

    const box = {};
    for (const key of BOX_KEYS) {
      const raw = url.searchParams.get(key);
      const value = Number(raw);
      if (raw === null || raw === "" || !Number.isFinite(value)) {
        return json({ error: `Missing or invalid query parameter: ${key}` }, 400);
      }
      box[key] = value;
    }

    if (
      box.lamin < -90 ||
      box.lamax > 90 ||
      box.lomin < -180 ||
      box.lomax > 180 ||
      box.lamin >= box.lamax ||
      box.lomin >= box.lomax
    ) {
      return json({ error: "Coordinates out of range" }, 400);
    }

    try {
      const upstream = await fetch(`${OPENSKY_URL}?${new URLSearchParams(box)}`, {
        cf: { cacheTtl: 10, cacheEverything: true },
      });

      if (!upstream.ok) {
        return json({ error: `OpenSky responded with ${upstream.status}` }, 502);
      }

      return new Response(await upstream.text(), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    } catch (error) {
      return json({ error: "Failed to fetch flight data" }, 500);
    }
  },
};