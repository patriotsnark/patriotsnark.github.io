/* Optional Cloudflare Worker. It asks Yahoo Finance for prices when a reader has the site open,
   at most once a minute, and returns the same shape as prices.json. */
const TICKERS = "BBCA BBRI BMRI BBNI BNGA PNBN BRIS BTPN BNLI NISP BDMN BBTN MEGA BNII BJBR MAYA BJTM SDRA BTPS ARTO BBKP BBHI BBYB BBSI AGRO SUPA BSIM NOBU BANK".split(" ");
const HEADERS = { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "public, max-age=60" };

const quote = async t => {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${t}.JK?interval=1d&range=1d`, { headers: { "user-agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(t + " " + r.status);
  const m = (await r.json()).chart.result[0].meta;
  if (!(m.regularMarketPrice > 0)) throw new Error(t + " no price");
  return [t, { p: m.regularMarketPrice, cp: m.regularMarketChangePercent == null ? null : Math.round(m.regularMarketChangePercent * 100) / 100, t: m.regularMarketTime }];
};

export default {
  async fetch(request, env, ctx) {
    const cache = caches.default, key = new Request(new URL("/prices", request.url));
    const hit = await cache.match(key);
    if (hit) return hit;
    const got = (await Promise.allSettled(TICKERS.map(quote))).filter(x => x.status === "fulfilled").map(x => x.value);
    if (got.length < 20) return new Response(JSON.stringify({ error: "quotes unavailable" }), { status: 502, headers: { ...HEADERS, "cache-control": "no-store" } });
    const res = new Response(JSON.stringify({ source: "Yahoo Finance", fetched: Math.floor(Date.now() / 1000), rows: Object.fromEntries(got) }), { headers: HEADERS });
    ctx.waitUntil(cache.put(key, res.clone()));
    return res;
  }
};
