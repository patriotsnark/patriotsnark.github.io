/* Writes a real page for every bank and section in English and Indonesian (under id/), plus sitemap.xml and robots.txt.
   The pages come from app.js itself, so the figures are always the same as on the site.
   Usage: node scripts/pages.mjs _site https://patriotsnark.github.io */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const [out, base] = [process.argv[2], process.argv[3].replace(/\/+$/, '')], rd = f => fs.readFileSync(path.join(out, f), 'utf8'), json = f => JSON.parse(rd(f));

/* just enough of a browser for app.js to build its pages */
const el = () => ({ dataset: {}, style: {}, classList: { toggle() { }, add() { }, remove() { } }, addEventListener() { }, setAttribute() { }, querySelector: () => null, querySelectorAll: () => [] });
const document = { querySelector: s => s === 'base' ? null : el(), querySelectorAll: () => [], addEventListener() { }, body: el(), documentElement: el(), getElementById: () => null, createElement: el };
const win = { document, navigator: { language: 'en', userAgent: '' }, addEventListener() { }, location: { href: base + '/', hash: '', pathname: '/' }, history: {}, MutationObserver: class { observe() { } }, URL, console, setTimeout, clearTimeout, setInterval() { }, matchMedia: () => ({ matches: false, addEventListener() { } }) };
win.window = win.self = win; vm.createContext(win); const run = (f, s = rd(f)) => vm.runInContext(s, win, { filename: f });
run('config.js'); run('data.js'); const src = rd('app.js'), cut = src.indexOf('start(); /* start */'); if (cut < 0) throw Error('start of app.js not found');
run('app.js', src.slice(0, cut) + `window.X = { pages, about, link, setData, lay, EXP, TABS, by, base, logos, esc, L, en, set lang(v) { lang = v }, set live(v) { live = v }, get B() { return B } };\n}`);
const X = win.X; X.setData(win.PS_DATA); const hist = json('history.json'), lg = json('logos/index.json'), prices = json('prices.json');
for (const c in hist) if (X.by[c]?.sk && hist[c]?.length > 1) X.base[c] = hist[c]; for (const c in lg) if (X.by[c]) X.logos[c] = 'logos/' + lg[c]; X.live = prices; X.lay();

const ver = crypto.createHash('sha256').update(['app.js', 'config.js', 'data.js'].map(f => rd(f)).join('')).digest('hex').slice(0, 10);
let tpl = rd('index.html').replace(/((?:app|config|data)\.js)\?v=\w+/g, `$1?v=${ver}`);
fs.writeFileSync(path.join(out, 'style.css'), tpl.match(/<style>([\s\S]*?)<\/style>/)[1]);
const attr = s => X.esc(s.replace(/<[^>]+>/g, '')), date = new Date(Math.max(...Object.values(prices.rows).map(r => Number(r.t) || 0)) * 1e3 + 7 * 36e5).toISOString().slice(0, 10), urls = [];
const all = ['home', ...X.TABS, ...X.EXP.map(e => e[0]), ...X.B.map(b => 'bank-' + b.c.toLowerCase())];
const alt = k => [['en', 'en'], ['id', 'id'], ['x-default', 'en']].map(([h, g]) => [h, `${base}/${X.link(k, g)}`]);

for (const g of ['en', 'id']) for (const k of all) {
  X.lang = g; const bank = k.startsWith('bank-') ? k.slice(5).toUpperCase() : '', fam = X.EXP.some(e => e[0] === k), [p, a] = bank ? ['bank', bank] : fam ? ['explore', k] : [k], url = X.link(k, g), full = `${base}/${url}`, [t, d] = X.about(p, a), cur = bank ? 'banks' : k;
  let body = X.pages[p](a); if (k === 'contact') body = body.replace('id="c-go" type="submit"></button>', `id="c-go" type="submit">${X.L('Send', 'Kirim')}</button>`);
  const crumb = [['PatriotSnark', X.link('home', g)], ...(bank ? [[X.L('Banks', 'Bank'), X.link('banks', g)]] : []), ...(k === 'home' ? [] : [[bank ? X.by[bank].n : fam ? X.en(k) : t.split(' | ')[0], url]])];
  const ld = k === 'home' ? { '@context': 'https://schema.org', '@type': 'WebSite', name: 'PatriotSnark', alternateName: 'Patriot Snark', url: base + '/', inLanguage: ['en', 'id'] } : { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumb.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}/${u}` })) };
  let h = tpl.replace('<html lang="en">', `<html lang="${g}">`).replace(/<title>[\s\S]*?<\/title>/, () => `<title>${attr(t)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${attr(d)}"><link rel="canonical" href="${full}">${alt(k).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${u}">`).join('')}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, x) => x + attr(t)).replace(/(<meta property="og:description" content=")[^"]*/, (_, x) => x + attr(d)).replace(/(<meta property="og:url" content=")[^"]*/, (_, x) => x + full)
    .replace(/<main id="main">[\s\S]*?<\/main>/, () => `<main id="main">${body}</main>`).replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`);
  if (k !== 'home') h = h.replace(/<style>[\s\S]*?<\/style>/, `<link rel="stylesheet" href="style.css?v=${crypto.createHash('sha256').update(rd('style.css')).digest('hex').slice(0, 10)}">`);
  h = h.replace(new RegExp(`(<nav id="nav"[\\s\\S]*?)<a href="#${cur}"`), (_, x) => `${x}<a aria-current="page" href="#${cur}"`);
  if (g === 'id') h = h.replace(/(data-id="([^"]*)">)[^<]*</g, (_, x, y) => x + y + '<').replace('data-lang="en" aria-pressed="true"', 'data-lang="en" aria-pressed="false"').replace('data-lang="id" aria-pressed="false"', 'data-lang="id" aria-pressed="true"');
  h = h.replace(/href="#([^"]*)"/g, (_, x) => `data-k="${x}" href="${X.link(x, g) || './'}"`);
  const f = path.join(out, url, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, h); urls.push([k, full]);
}
/* old or mistyped addresses */
fs.writeFileSync(path.join(out, '404.html'), rd('method/index.html').replace(/<link rel="(?:canonical|alternate)"[^>]*>/g, '').replace('</title>', '</title><meta name="robots" content="noindex">').replace(/<title>[\s\S]*?<\/title>/, '<title>Page not found | PatriotSnark</title>').replace(/ aria-current="page"/, '')
  .replace(/<main id="main">[\s\S]*?<\/main>/, '<main id="main"><section class="hd"><div class="in"><div><h1>Page not found</h1><p>Halaman tidak ditemukan. <a style="color:inherit" href="banks/">See all banks</a> / <a style="color:inherit" href="id/banks/">Lihat semua bank</a></p></div></div></section></main>').replace(/<script (?:src|type)[\s\S]*?<\/script>/g, ''));
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.map(([k, u]) => `<url><loc>${u}</loc>${/^(method|contact)$/.test(k) ? '' : `<lastmod>${date}</lastmod>`}${alt(k).map(([l, v]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${v}"/>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n${['idxmetrics', 'cabinetmonitorid', 'ngometrics', 'mediawatchdog'].map(s => `Sitemap: ${base}/${s}/sitemap.xml\n`).join('')}`);
console.log(`${urls.length} pages`);
