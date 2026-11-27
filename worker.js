// Cloudflare Worker: hides the AI keys from the browser and lets only signed-in users use the AI.
// Settings -> Variables and Secrets:
//   OPENROUTER_KEY    (secret, optional)  paid Gemini through OpenRouter; used first when set
//   GEMINI_KEY        (secret)  free Gemini key from Google AI Studio; used when OpenRouter is not set or fails
//   SUPABASE_URL      (text)    https://<project>.supabase.co
//   SUPABASE_KEY      (text)    publishable key (sb_publishable_...), the same one the site uses
//   OPENROUTER_MODEL  (text, optional)  default google/gemini-3.8-flash
//   GEMINI_MODEL      (text, optional)  default gemini-3.8-flash
//   AI_DAILY_LIMIT    (text, optional)  AI requests per user per day, default 30 (the database allows at most 50)
//   AI_MAX_TOKENS     (text, optional)  longest AI answer in tokens, default 2048
//   ALLOWED_ORIGIN    (text, optional)  your site URLs, comma separated
export default {
  async fetch(req, env) {
    const list = (env.ALLOWED_ORIGIN || "*").split(",").map(x => x.trim());
    const reqOrigin = req.headers.get("origin") || "";
    const origin = list.includes("*") ? "*" : (list.includes(reqOrigin) ? reqOrigin : list[0]);
    const cors = { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type, authorization", "vary": "origin" };
    const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, "content-type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return reply({ error: "POST only" }, 405);
    if (!(env.OPENROUTER_KEY || env.GEMINI_KEY) || !env.SUPABASE_URL || !env.SUPABASE_KEY) return reply({ error: "Server is not configured (OPENROUTER_KEY or GEMINI_KEY, SUPABASE_URL, SUPABASE_KEY)" }, 500);

    // 1. who is asking: the site sends the Supabase session token
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return reply({ error: "Sign in to use the AI" }, 401);

    // 2. check the request itself first, so a broken one doesn't use up the user's daily limit
    let body;
    try { body = await req.json(); } catch { return reply({ error: "Bad JSON" }, 400); }
    const system = String(body.system || "").slice(0, 2000);
    const user = String(body.user || "").slice(0, 6000); // size limit protects your budget
    if (!user) return reply({ error: "Empty request" }, 400);

    // 3. count the request against the user's daily limit (the database checks the token).
    //    The database also keeps one limit for the whole site (1500 a day), so new accounts can't run up the bill.
    const limit = Math.max(1, parseInt(env.AI_DAILY_LIMIT, 10) || 30);
    let left;
    try {
      const q = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/rpc/use_ai`, {
        method: "POST",
        headers: { apikey: env.SUPABASE_KEY, authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ daily_limit: limit })
      });
      if (q.status === 401 || q.status === 403) return reply({ error: "Session expired, sign in again" }, 401);
      if (!q.ok) return reply({ error: "Account check failed" }, 502);
      left = Number(await q.json());
    } catch {
      return reply({ error: "Account check failed" }, 502);
    }
    if (!(left >= 0)) return reply({ error: `Today's AI limit is reached (${limit} requests a day). It resets at midnight UTC.` }, 429);

    // 4. ask the AI: OpenRouter (paid) first, then Google directly (free tier)
    const maxTokens = Math.min(4096, Math.max(256, parseInt(env.AI_MAX_TOKENS, 10) || 2048)); // the answer is capped too

    let error = "AI error", status = 502;
    if (env.OPENROUTER_KEY) {
      try {
        const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${env.OPENROUTER_KEY}`, "HTTP-Referer": "https://loadmind.dev", "X-Title": "LoadMind" },
          body: JSON.stringify({ model: env.OPENROUTER_MODEL || "google/gemini-3.8-flash", messages: [{ role: "system", content: system }, { role: "user", content: user }], max_tokens: maxTokens })
        });
        const data = await r.json().catch(() => ({}));
        const text = String(data.choices?.[0]?.message?.content || "").trim();
        if (r.ok && text) return reply({ text, left });
        error = data.error?.message || "The AI returned an empty answer, try again";
        status = r.status === 429 ? 429 : 502;
      } catch {
        error = "AI server is not reachable";
      }
      if (!env.GEMINI_KEY) return reply({ error }, status);
    }

    const model = env.GEMINI_MODEL || "gemini-3.8-flash";
    let r;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { maxOutputTokens: maxTokens } })
      });
    } catch {
      return reply({ error: "AI server is not reachable" }, 502); // without this the Worker would answer with an HTML 500 and no CORS headers
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return reply({ error: data.error?.message || error }, r.status === 429 ? 429 : 502);
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.filter(p => !p.thought).map(p => p.text || "").join("").trim();
    if (!text) return reply({ error: "The AI returned an empty answer, try again" }, 502);
    return reply({ text, left });
  }
};
