/* ============================================================
   Tier2 Steam — the one server piece.
   Steam's Web API and store pages send no CORS headers, so the browser can't call them
   directly the way the Spotify build calls Spotify and Last.fm. This function forwards a
   fixed allowlist of read-only calls and nothing else.
   It stores nothing and logs nothing. The user's Steam Web API key arrives in the X-Steam-Key header (bring your own, kept in
   the browser's localStorage) and is only attached to the calls that need it.

   GET /api/steam?op=api&method=IPlayerService/GetOwnedGames/v1&steamid=…   Steam Web API
   GET /api/steam?op=search&tags=1662&start=0&count=100                     store search, parsed
   GET /api/steam?op=morelike&appid=457140                                  "More like this", parsed
   GET /api/steam?op=suggest&term=factorio                                  store name search
   GET /api/steam?op=query&tags=1716,1662&start=0&count=1000&sort=30         every game with those tags
   GET /api/steam?op=peaks&appids=960690,1404850                            all-time peak players (SteamCharts)
   Runs on Vercel (Node runtime) and under dev-server.mjs locally — plain req/res only.
   ============================================================ */

const API_METHODS = {                 // method -> needs the user's key
  "ISteamUser/ResolveVanityURL/v1": true,
  "ISteamUser/GetPlayerSummaries/v2": true,
  "IPlayerService/GetOwnedGames/v1": true,
  "IPlayerService/GetRecentlyPlayedGames/v1": true,
  "IWishlistService/GetWishlist/v1": true,     // public data, but keyed so it's never CDN-cached: Refresh must be live
  "IStoreBrowseService/GetItems/v1": false,
  "IStoreService/GetTagList/v1": false,
};
const SEARCH_PARAMS = ["term", "tags", "developer", "publisher", "sort_by", "maxprice", "specials", "os"];
const UA = "Tier2-Steam/1.0 (+personal use)";
const DAY = 86400;

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const q = url.searchParams;
  try {
    switch (q.get("op")) {
      case "api":      return await steamApi(q, req, res);
      case "search":   return await storeSearch(q, res);
      case "morelike": return await moreLike(q, res);
      case "suggest":  return await suggest(q, res);
      case "query":    return await storeQuery(q, res);
      case "peaks":    return await peaks(q, res);
      default:         return send(res, 400, { error: `Unknown op "${q.get("op") || ""}". Use api, search, morelike, suggest, query or peaks.` });
    }
  } catch (e) {
    const timeout = e.name === "TimeoutError" || e.name === "AbortError";
    return send(res, timeout ? 504 : 502, { error: timeout ? "Steam took too long to answer (15 s). Try again." : `Proxy error: ${e.message}` });
  }
}

function send(res, status, body, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(JSON.stringify(body));
}
const get = (u, accept = "application/json") =>
  fetch(u, { headers: { "User-Agent": UA, Accept: accept }, signal: AbortSignal.timeout(15000) });

/* Upstream failure -> pass the status through with the body, so the Request log can say why. */
async function upstreamError(res, r, what) {
  const body = (await r.text()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400);
  const ra = r.headers.get("retry-after");
  if (ra) res.setHeader("Retry-After", ra);
  return send(res, r.status, { error: `${what} ${r.status}`, body });
}

/* ---------- Steam Web API passthrough ---------- */
async function steamApi(q, req, res) {
  const method = q.get("method") || "";
  if (!(method in API_METHODS)) return send(res, 400, { error: `Method "${method}" isn't on Tier2's allowlist.` });
  const key = String(req.headers["x-steam-key"] || "").trim();
  const keyed = API_METHODS[method];
  if (keyed && !/^[0-9A-Fa-f]{32}$/.test(key)) {
    return send(res, 401, { error: "This call needs your Steam Web API key (32 hex characters). Add it under Keys." });
  }
  const up = new URLSearchParams();
  for (const [k, v] of q) if (k !== "op" && k !== "method" && k !== "key") up.append(k, v);
  if (keyed) up.set("key", key);
  const r = await get(`https://api.steampowered.com/${method}/?${up}`);
  if (!r.ok) return upstreamError(res, r, "Steam API");
  const cache = keyed ? "private, no-store"
    : method === "IStoreService/GetTagList/v1" ? `public, s-maxage=${DAY}`
    : `public, s-maxage=${DAY / 4}`;
  return send(res, 200, await r.json(), cache);
}

/* ---------- Store search (the catalog: tags, developer, publisher, text) ----------
   The store's own search with infinite=1 returns rendered rows; each row carries the appid,
   tag ids, release date, review summary and price, so it's parsed into plain JSON here. */
async function storeSearch(q, res) {
  const up = new URLSearchParams({ infinite: "1", category1: "998", cc: "us", l: "english", ndl: "1" });
  for (const k of SEARCH_PARAMS) if (q.get(k)) up.set(k, q.get(k));
  up.set("start", String(Math.max(0, parseInt(q.get("start"), 10) || 0)));
  up.set("count", String(Math.min(100, Math.max(1, parseInt(q.get("count"), 10) || 50))));
  if (!up.get("term") && !up.get("tags") && !up.get("developer") && !up.get("publisher")) {
    return send(res, 400, { error: "Search needs a term, tags, developer or publisher." });
  }
  const r = await get(`https://store.steampowered.com/search/results/?${up}`);
  if (!r.ok) return upstreamError(res, r, "Steam store search");
  const j = await r.json();
  return send(res, 200, { total: j.total_count || 0, start: j.start || 0, items: parseRows(j.results_html || "") }, `public, s-maxage=${DAY / 4}`);
}

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };
const decode = s => (s || "").replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) =>
  e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
  : (ENT[e] ?? m));

function parseRows(html) {
  const out = [];
  for (const m of html.matchAll(/<a\s[^>]*?data-ds-appid="(\d+)"[\s\S]*?<\/a>/g)) {
    const row = m[0];
    if (/data-ds-(bundleid|packageid)=/.test(row)) continue;          // bundles / packages aren't games
    const tip = decode((row.match(/data-tooltip-html="([^"]*)"/) || [])[1]);
    const rv = tip.match(/(\d+)% of the ([\d,]+) user reviews/);
    const rel = decode((row.match(/class="search_released[^"]*">\s*([^<]*?)\s*</) || [])[1]);
    let tagids = [];
    try { tagids = JSON.parse(decode((row.match(/data-ds-tagids="([^"]*)"/) || [])[1]) || "[]"); } catch (_) {}
    const priceM = row.match(/data-price-final="(\d+)"/), discM = row.match(/data-discount="(\d+)"/);
    out.push({
      appid: +m[1],
      name: decode((row.match(/<span class="title">([^<]*)<\/span>/) || [])[1]).trim(),
      released: rel,
      year: +((rel.match(/\b(19|20)\d{2}\b/) || [])[0] || 0),
      reviews: rv ? +rv[2].replace(/,/g, "") : 0,
      pct: rv ? +rv[1] : null,
      label: tip ? tip.split("<br>")[0] : "",
      price: priceM ? +priceM[1] : null,          // cents; null = not for sale / unknown
      discount: discM ? +discM[1] : 0,
      tagids,
      img: (row.match(/<img src="([^"]+)"/) || [])[1] || "",
    });
  }
  return out;
}

/* ---------- "More like this" (Steam's own similar-games list) ----------
   The page has several carousels; "released" is the similarity-ranked list, "topselling"
   the best sellers among similar games. Both are returned in page order, deduped. */
async function moreLike(q, res) {
  const appid = parseInt(q.get("appid"), 10);
  if (!(appid > 0)) return send(res, 400, { error: "morelike needs a numeric appid." });
  const r = await get(`https://store.steampowered.com/recommended/morelike/app/${appid}/?cc=us&l=english`, "text/html");
  if (!r.ok) return upstreamError(res, r, "Steam 'More like this'");
  const html = await r.text();
  const section = id => {
    const a = html.indexOf(`id="${id}"`);
    if (a < 0) return [];
    const rest = html.slice(a + id.length + 5);
    const b = rest.search(/<div[^>]+id="(released|comingsoon|freegames\d*|demogames\d*|newreleases|topselling)"/);
    const chunk = b < 0 ? rest : rest.slice(0, b);
    return [...chunk.matchAll(/data-ds-appid="(\d+)"/g)].map(x => +x[1]);
  };
  const seen = new Set([appid]);
  const uniq = arr => arr.filter(x => !seen.has(x) && seen.add(x));
  return send(res, 200, { appid, similar: uniq(section("released")), topselling: uniq(section("topselling")) }, `public, s-maxage=${DAY}`);
}

/* ---------- Store query (Mix ranking) ----------
   IStoreQueryService/Query lists every released game carrying all the given tags, up to 1000 per
   call, in popularity order (sort 30) or oldest-on-Steam first (sort 2). The store search can't
   rank by review count or reach older games; this can. Steam's answer is ~1 MB per 1000 games, so
   it's trimmed to appid, review count and original release year before it leaves the server. */
const QUERY_SORTS = new Set([2, 10, 12, 30]);
async function storeQuery(q, res) {
  const tagids = (q.get("tags") || "").split(",").map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 5);
  if (!tagids.length) return send(res, 400, { error: "query needs tags (comma-separated Steam tag ids)." });
  const start = Math.max(0, Math.min(50000, parseInt(q.get("start"), 10) || 0));
  const count = Math.max(1, Math.min(1000, parseInt(q.get("count"), 10) || 1000));
  const sort = QUERY_SORTS.has(+q.get("sort")) ? +q.get("sort") : 30;
  const input = {
    query: { start, count, sort, filters: { released_only: true, type_filters: { include_games: true },
      tagids_must_match: tagids.map(id => ({ tagids: [id] })) } },      // one group per tag = all of them
    context: { language: "english", country_code: "US" },
    data_request: { include_reviews: true, include_release: true },
  };
  const r = await get(`https://api.steampowered.com/IStoreQueryService/Query/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`);
  if (!r.ok) return upstreamError(res, r, "Steam store query");
  const j = (await r.json()).response || {};
  const yearOf = t => t ? new Date(t * 1000).getUTCFullYear() : 0;
  const items = (j.store_items || []).filter(i => i.appid).map(i => {
    const rel = i.release || {};
    return { appid: i.appid, reviews: i.reviews?.summary_filtered?.review_count || 0,
      year: yearOf(rel.original_release_date || rel.original_steam_release_date || rel.steam_release_date) };
  });
  return send(res, 200, { total: j.metadata?.total_matching_records || 0, start, sort, items }, `public, s-maxage=${6 * 3600}`);
}

/* ---------- All-time peak players (SteamCharts) ----------
   Steam's API only reports players right now, so the lifetime peak comes from SteamCharts'
   public app page: one small page per game, fetched a few at a time. SteamCharts has tracked
   since mid-2012 and skips games nobody plays, so a game can come back null (no data). */
async function peaks(q, res) {
  const ids = [...new Set((q.get("appids") || "").split(",").map(Number).filter(n => Number.isInteger(n) && n > 0))].slice(0, 30);
  if (!ids.length) return send(res, 400, { error: "peaks needs appids (comma-separated)." });
  const out = {};
  const one = async id => {
    try {
      const r = await fetch(`https://steamcharts.com/app/${id}`, { headers: { "User-Agent": UA, Accept: "text/html" }, signal: AbortSignal.timeout(8000) });
      if (r.status === 404) { out[id] = 0; return; }             // not tracked
      if (!r.ok) return;                                         // unknown: left out, the page retries later
      const m = (await r.text()).match(/<span class="num">\s*([\d,]+)\s*<\/span>\s*<br>\s*all-time peak/);
      out[id] = m ? +m[1].replace(/,/g, "") : 0;
    } catch (_) { /* timeout: left out */ }
  };
  const queue = [...ids];
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await one(queue.shift()); }));
  return send(res, 200, { peaks: out }, `public, s-maxage=${DAY}`);
}

/* ---------- Store name search (seed pickers, developer lookup) ---------- */
async function suggest(q, res) {
  const term = (q.get("term") || "").trim().slice(0, 100);
  if (!term) return send(res, 400, { error: "suggest needs a term." });
  const r = await get(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&cc=us&l=english`);
  if (!r.ok) return upstreamError(res, r, "Steam store search");
  const j = await r.json();
  const items = (j.items || []).filter(i => i.type === "app").map(i => ({ appid: i.id, name: i.name, img: i.tiny_image || "" }));
  return send(res, 200, { items }, `public, s-maxage=${DAY}`);
}
