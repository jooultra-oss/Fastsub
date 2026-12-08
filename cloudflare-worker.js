const corsHeaders = {
  "Access-Control-Allow-Origin": "https://fastsub.work",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Vary": "Origin"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

    if (url.pathname === "/rates" && request.method === "GET") {
      const saved = await env.RATES.get("current");
      return json(saved ? JSON.parse(saved) : { egp: null, sdg: null, updatedAt: null });
    }

    if (url.pathname === "/admin/update" && request.method === "POST") {
      const supplied = request.headers.get("Authorization") || "";
      if (!env.ADMIN_PASSWORD || supplied !== `Bearer ${env.ADMIN_PASSWORD}`) {
        return json({ error: "غير مصرح" }, 401);
      }
      let body;
      try { body = await request.json(); } catch { return json({ error: "بيانات غير صالحة" }, 400); }
      const egp = Number(body.egp);
      const sdg = Number(body.sdg);
      if (!Number.isFinite(egp) || egp <= 0 || !Number.isFinite(sdg) || sdg <= 0) {
        return json({ error: "أدخل سعراً صحيحاً للمسارين" }, 400);
      }
      const data = { egp, sdg, updatedAt: new Date().toISOString() };
      await env.RATES.put("current", JSON.stringify(data));
      return json({ ok: true, rates: data });
    }

    return json({ error: "غير موجود" }, 404);
  }
};