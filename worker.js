// Draft Night: Claude helper (Cloudflare Worker).
// Keeps your Anthropic API key secret and only answers the three requests the site makes.
// Settings (Worker → Settings → Variables and Secrets):
//   ANTHROPIC_API_KEY  (Secret)  your key from console.anthropic.com
//   ALLOWED_ORIGIN     (Text)    your site, e.g. https://yourname.github.io   (no trailing slash)
//   MODEL              (Text, optional) defaults to claude-sonnet-5-5

const s = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const list = (v, n, m) => (Array.isArray(v) ? v.filter(x => typeof x === "string").slice(0, n).map(x => x.slice(0, m)) : []);

function prompts(path, b) {
  if (path === "/category") {
    const avoid = list(b.avoid, 120, 80), seen = list(b.seen, 60, 80);
    return {
      max: 300,
      text: `Invent one fun, specific category for a group of guy friends in their 20s to do a "draft" on, where each person drafts entries one at a time and they argue about who drafted best. Mix it up across sports, food, movies, TV, music, video games, pop culture, everyday life and random stuff. This group has already drafted these, which show the vibe they like: ${avoid.join("; ")}. Never repeat one of those or a close variant of it (e.g. no "Fast food chains" or "Villains"), and also avoid these categories already offered tonight: ${seen.join("; ") || "none"}. It must have dozens of well-known entries to draft. Reply with JSON only: {"category":"...","pitch":"one short line hyping it, under 14 words"}`
    };
  }
  if (path === "/pool") {
    const cat = s(b.cat, 80), count = Math.max(5, Math.min(100, b.count | 0)), ex = list(b.exclude, 150, 70);
    if (!cat) return null;
    return {
      max: 4000,
      text: `Create a draft pool for a friends' draft game. Category: "${cat}". Give exactly ${count} distinct, well-known entries people would genuinely debate, ranked roughly best to worst, with stars, sleepers and fun wildcard picks. ${ex.length ? "Do NOT include any of these: " + ex.join("; ") + "." : ""} Each needs a short note of 3 to 8 words saying why it's a pick. Reply with JSON only: {"picks":[{"name":"...","note":"..."}]}`
    };
  }
  if (path === "/grade") {
    const cat = s(b.cat, 80);
    const teams = Array.isArray(b.teams) ? b.teams.slice(0, 6).map(t => ({
      name: s(t && t.name, 16),
      picks: Array.isArray(t && t.picks) ? t.picks.slice(0, 12).map(p => `${s(p && p.n, 70)} (pick #${(p && p.no) | 0})`) : []
    })) : [];
    if (!cat || !teams.length) return null;
    const und = list(b.undrafted, 30, 70);
    return {
      max: 2500,
      text: `You are a loud, funny, sharp draft-night TV analyst. A group of friends just did a ${b.snake ? "snake" : "straight"} draft of "${cat}". Break it down.

Rosters (pick number in parentheses):
${teams.map(t => `${t.name}: ${t.picks.join(", ")}`).join("\n")}

Never drafted (pool roughly ranked best first): ${und.join("; ") || "none"}

Reply with JSON only:
{"headline":"one punchy line summing up the night","winner":{"name":"drafter who won","why":"1-2 sentences"},"best":[{"pick":"item","by":"drafter","why":"1 sentence"}],"worst":[{"pick":"item","by":"drafter","why":"1 sentence"}],"misses":[{"name":"undrafted item","why":"1 sentence on why it should have gone"}],"teams":[{"name":"drafter","grade":"A+ to F","verdict":"1-2 sentence roast or praise"}]}
Give 3 best picks (steals and great value), 3 worst picks (reaches and head-scratchers), up to 4 biggest misses taken only from the never-drafted list, and a grade for every drafter. Use the drafters' exact names. Keep it fun and specific, plain text inside the strings.`
    };
  }
  return null;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").replace(/\/+$/, "");
    const cors = {
      "Access-Control-Allow-Origin": allowed || "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
      "Vary": "Origin"
    };
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "content-type": "application/json" } });

    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return json({ error: "POST only" }, 405);
    if (allowed && origin !== allowed) return json({ error: "This helper only answers your Draft Night site." }, 403);
    if (!env.ANTHROPIC_API_KEY) return json({ error: "ANTHROPIC_API_KEY is not set" }, 500);

    let body;
    try { body = await req.json(); } catch { return json({ error: "bad request" }, 400); }
    const p = prompts(new URL(req.url).pathname, body || {});
    if (!p) return json({ error: "unknown request" }, 404);

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: env.MODEL || "claude-sonnet-5-5", max_tokens: p.max, messages: [{ role: "user", content: p.text }] })
    });
    if (!r.ok) return json({ error: "Claude API error " + r.status }, 502);
    const data = await r.json();
    const text = (data.content || []).filter(c => c.type === "text").map(c => c.text).join("");
    const m = text.match(/[\[{][\s\S]*[\]}]/);
    if (!m) return json({ error: "no JSON in reply" }, 502);
    try { return json(JSON.parse(m[0])); } catch { return json({ error: "bad JSON in reply" }, 502); }
  }
};
