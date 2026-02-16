/**
 * Cloudflare Worker – globalny licznik statystyk dla Tropical Land
 * Storage: KV namespace STATS_KV
 *
 * Endpoints:
 *  POST /api/track      body: { event: "view" | "call" | "directions" }
 *  GET  /api/stats?token=...   -> { totals, daily }
 *  POST /api/reset?token=...   -> reset
 *
 * ENV:
 *  ADMIN_TOKEN: string
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS (jeśli hostujesz front i worker na różnych domenach)
    const corsHeaders = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type",
    };
    if (request.method === "OPTIONS") {
      return new Response("", { headers: corsHeaders });
    }

    const kv = env.STATS_KV;

    const dayKey = () => new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), {
        status,
        headers: { "content-type": "application/json", ...corsHeaders },
      });

    const get = async (key, fallback) => {
      const v = await kv.get(key);
      return v ? JSON.parse(v) : fallback;
    };
    const put = (key, obj) => kv.put(key, JSON.stringify(obj));

    const bump = async (event) => {
      const allowed = new Set(["view", "call", "directions"]);
      if (!allowed.has(event)) return;

      const totals = await get("totals", { views: 0, calls: 0, directions: 0 });
      const daily = await get("daily", {}); // {YYYY-MM-DD:{views,calls,directions}}

      const d = dayKey();
      daily[d] = daily[d] || { views: 0, calls: 0, directions: 0 };

      if (event === "view") { totals.views++; daily[d].views++; }
      if (event === "call") { totals.calls++; daily[d].calls++; }
      if (event === "directions") { totals.directions++; daily[d].directions++; }

      await put("totals", totals);
      await put("daily", daily);
    };

    const requireToken = () => url.searchParams.get("token") === env.ADMIN_TOKEN;

    if (path === "/api/track" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      await bump(body.event);
      return json({ ok: true });
    }

    if (path === "/api/stats" && request.method === "GET") {
      if (!requireToken()) return json({ error: "unauthorized" }, 401);
      const totals = await get("totals", { views: 0, calls: 0, directions: 0 });
      const daily = await get("daily", {});
      return json({ totals, daily });
    }

    if (path === "/api/reset" && request.method === "POST") {
      if (!requireToken()) return json({ error: "unauthorized" }, 401);
      await kv.delete("totals");
      await kv.delete("daily");
      return json({ ok: true });
    }

    

    // PROMO (globalna) w KV
    const getPromo = async () => {
      const v = await kv.get("promo");
      return v ? JSON.parse(v) : {
        enabled: false,
        kicker: "Promocja",
        title: "",
        text: "",
        buttonText: "Sprawdź",
        buttonHref: "#kontakt",
        buttonNewTab: false
      };
    };

    if (path === "/api/promo" && request.method === "GET") {
      const promo = await getPromo();

      // Jeśli jest token -> zwróć pełne dane (panel admina), jeśli nie -> tylko publiczne (bez tokena i bez wrażliwych pól)
      const token = url.searchParams.get("token");
      if (token && token === env.ADMIN_TOKEN) {
        return json(promo);
      }
      // public
      return json({
        enabled: !!promo.enabled,
        kicker: promo.kicker || "Promocja",
        title: promo.title || "",
        text: promo.text || "",
        buttonText: promo.buttonText || "Sprawdź",
        buttonHref: promo.buttonHref || "#kontakt",
        buttonNewTab: !!promo.buttonNewTab
      });
    }

    if (path === "/api/promo" && request.method === "POST") {
      if (!requireToken()) return json({ error: "unauthorized" }, 401);
      const body = await request.json().catch(() => ({}));
      const payload = {
        enabled: !!body.enabled,
        kicker: String(body.kicker || "Promocja").slice(0, 40),
        title: String(body.title || "").slice(0, 80),
        text: String(body.text || "").slice(0, 140),
        buttonText: String(body.buttonText || "Sprawdź").slice(0, 40),
        buttonHref: String(body.buttonHref || "#kontakt").slice(0, 200),
        buttonNewTab: !!body.buttonNewTab
      };
      await kv.put("promo", JSON.stringify(payload));
      return json({ ok: true });
    }

    return new Response("Not found", { status: 404, headers: corsHeaders });
  },
};
