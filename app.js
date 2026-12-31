/* PatriotSnark: Indonesian bank comparison. Plain script. Loads data.js, config.js, prices.json and history.json. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return localStorage.getItem('ps-' + k) } catch { return null } }, set(k, v) { try { localStorage.setItem('ps-' + k, v) } catch { } } };
let lang = store.get('lang') || (/^id|^in/i.test(navigator.language || '') ? 'id' : 'en');

/* Addresses. The published site has a real page for every bank and section, in English and under id/ in Indonesian
   (scripts/pages.mjs writes them), because search engines ignore what comes after a #. Inside the code a page keeps its
   short name, such as bank-bbca. Without a <base> tag (local copy) or in the Android app, # links are used. */
const APP = /; wv\)/.test(navigator.userAgent || ''), ROOT = ($('base') || {}).href || '', PATHS = !!ROOT && !APP && location.href.startsWith(ROOT);
if (ROOT && APP) $('base').remove();
const link = (h, g = lang) => (g === 'id' ? 'id/' : '') + (h === 'home' || !h ? '' : h.replace(/^bank-/, 'bank/') + '/');
const addr = (h, g) => PATHS ? ROOT + link(h, g) : '#' + h;
const TABS = ['banks', 'compare', 'stocks', 'scores', 'method', 'contact'], known = h => !h || h === 'home' || TABS.includes(h) || EXP.some(e => e[0] === h) || h.startsWith('bank-') && !!by[h.slice(5).toUpperCase()];
/* the short name in an address, or null when the address is not one of these pages */
const parse = u => {
  if (!u.href.startsWith(ROOT)) return null; const p = u.pathname.slice(new URL(ROOT).pathname.length).toLowerCase().replace(/(^|\/)index\.html$/, '$1').replace(/\/$/, ''), id = /^id(\/|$)/.test(p), h = p.replace(/^id(\/|$)/, '').replace(/^bank\//, 'bank-');
  return known(h) ? { h: h || 'home', id } : null;
};
const here = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!PATHS || h && known(h)) return h; const x = parse(location); return x ? x.h : '' };
const relink = root => { if (!PATHS || !root.querySelectorAll) return; for (const a of [...(root.matches('a') ? [root] : []), ...$$('a', root)]) { const h = a.getAttribute('href'); if (h && h[0] === '#') a.setAttribute('href', addr(h.slice(1))) } };
const L = (en, id) => lang === 'id' ? id : en;
const YR = () => ['2021', '2022', '2023', '2024', '2025', L('Sep 2026', 'Sep 2026')];
const NOW = 5;
const COL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];

/* ---------- state ---------- */
let B = [], by = {}, META = {};
const W0 = { profit: 18, aq: 16, cap: 12, liq: 11, eff: 12, growth: 8, stab: 10, market: 13 };
let S = { kb: 0, own: 'all', metric: {}, yr: NOW, sort: {}, cmp: ['BBCA', 'BBRI', 'BMRI', 'BBNI'], cmpM: 'roe', W: { ...W0 }, basis: 'fund', stk: ['BBCA', 'BBRI', 'BMRI', 'BBNI'], rng: 60, q: '', csv: 'a', msg: {}, err: {}, sent: '' };
let live = null, logos = {};

/* ---------- formats ---------- */
const nf = (v, d = 0) => v == null || !isFinite(v) ? null : new Intl.NumberFormat(lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const na = () => `<span class="na">${L('n/a', 't.a.')}</span>`;
const pc = (v, d = 2) => v == null || !isFinite(v) ? na() : nf(v, d) + '%';
const sg = (v, d = 1) => v == null || !isFinite(v) ? na() : `<span class="${v > 0 ? 'up' : v < 0 ? 'dn' : ''}">${v > 0 ? '+' : ''}${nf(v, d)}%</span>`;
const tn = v => { if (v == null || !isFinite(v)) return na(); const a = Math.abs(v); return a >= 1000 ? 'Rp' + nf(v / 1000, a >= 1e5 ? 0 : 1) + L('tn', ' T') : 'Rp' + nf(v, 0) + L('bn', ' M'); };
const xx = v => v == null || !isFinite(v) ? na() : nf(v, 2) + 'x';
const plain = h => h.replace(/<[^>]+>/g, '');

/* ---------- figures ---------- */
const ovr = (b, k, i, f) => b.ov && b.ov[k] && b.ov[k][i] != null ? b.ov[k][i] : f();
const at = (a, i) => a && a[i] != null ? a[i] : null;
const div = (a, b, m = 100) => a == null || b == null || !b ? null : a / b * m;
const chg = (a, b) => a == null || b == null || b <= 0 ? null : (a / b - 1) * 100;
const cagr = (a, n) => at(a, 4) > 0 && at(a, 4 - n) > 0 ? ((a[4] / a[4 - n]) ** (1 / n) - 1) * 100 : null;
const price = b => { if (!b.sk) return null; const r = live && live.rows && live.rows[b.c]; const p = r && Number(r.p); return p > 0 ? p : b.sk.p; };
const pxTime = () => { if (!live) return META.px; const t = Math.max(...Object.values(live.rows).map(r => Number(r.t) || 0)); if (!t) return META.px; return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t * 1000)).replace(/(\d{2})\.(\d{2})$/, '$1:$2') + ' WIB' };
const dayc = b => { if (!b.sk) return null; const r = live && live.rows && live.rows[b.c]; return r && Number(r.p) > 0 ? (r.cp == null ? null : Number(r.cp)) : b.sk.cp; };
const inc = (b, i) => at(b.nii, i) == null ? null : b.nii[i] + (at(b.noi, i) || 0);
const adj = (b, m) => { const h = b.sk && b.sk.h; if (!h || h.length <= m) return null; return h[h.length - 1 - m][2]; };
const ret = (b, m) => { const a = adj(b, m), p = price(b); return a && p ? (p / a - 1) * 100 : null; };
const vol = b => { const h = b.sk && b.sk.h; if (!h || h.length < 25) return null; const x = h.slice(-37).map(r => Math.log(r[2])), d = x.slice(1).map((v, i) => v - x[i]), m = d.reduce((a, c) => a + c, 0) / d.length; return Math.sqrt(d.reduce((a, c) => a + (c - m) ** 2, 0) / (d.length - 1)) * Math.sqrt(12) * 100; };
const mdd = b => { const h = b.sk && b.sk.h; if (!h || h.length < 13) return null; let pk = 0, w = 0; for (const r of h) { pk = Math.max(pk, r[2]); w = Math.min(w, r[2] / pk - 1) } return w * 100; };
const mkt = (f, k) => (b, i) => { if (!b.sk) return null; return i === NOW ? f(b) : at(b.sk[k], i); };

/* metric registry: g group, u unit, d direction, a [weak, strong] scoring anchors, w weight within pillar */
const M = {
  roa: { g: 'profitability', p: 'profit', w: .35, a: [0, 4], d: 1, u: pc, get: (b, i) => at(b.r.roa, i), n: ['ROA', 'ROA'], h: ['Pre-tax profit earned on every Rp100 of average assets.', 'Laba sebelum pajak dari setiap Rp100 rata-rata aset.'] },
  roe: { g: 'profitability', p: 'profit', w: .4, a: [0, 25], d: 1, u: pc, get: (b, i) => at(b.r.roe, i), n: ['ROE', 'ROE'], h: ['After-tax profit earned on every Rp100 of shareholders\' core capital.', 'Laba setelah pajak dari setiap Rp100 modal inti pemegang saham.'] },
  nim: { g: 'profitability', p: 'profit', w: .25, a: [2, 9], d: 1, u: pc, get: (b, i) => at(b.r.nim, i), n: ['NIM', 'NIM'], h: ['Net interest income over average earning assets. Digital and microfinance lenders run high because they lend at high rates to riskier borrowers.', 'Pendapatan bunga bersih dibagi rata-rata aset produktif. Bank digital dan mikro tinggi karena menyalurkan kredit berbunga tinggi ke segmen berisiko.'] },
  npm: { g: 'profitability', d: 1, u: pc, get: (b, i) => div(at(b.ni, i), inc(b, i)), n: ['Net profit margin', 'Marjin laba bersih'], h: ['Net profit as a share of operating income (net interest plus non-interest income).', 'Laba bersih dibagi pendapatan operasional (bunga bersih plus non-bunga).'] },
  fee: { g: 'profitability', d: 0, u: pc, get: (b, i) => div(at(b.noi, i), inc(b, i)), n: ['Non-interest income share', 'Porsi pendapatan non-bunga'], h: ['How much of income does not depend on interest rates. Fees, trading and recoveries sit here.', 'Porsi pendapatan yang tidak bergantung pada bunga, seperti komisi, treasury dan pemulihan kredit.'] },
  ldr: { g: 'liquidity', p: 'liq', w: .4, band: [78, 92], lim: [45, 125], d: 0, u: pc, get: (b, i) => at(b.r.ldr, i), n: ['LDR', 'LDR'], h: ['Loans over deposits (FDR for Islamic banks). Scored best at 78 to 92 percent: lower means idle money, higher means thin funding.', 'Kredit dibagi dana pihak ketiga (FDR untuk bank syariah). Nilai terbaik di 78 sampai 92 persen: terlalu rendah berarti dana menganggur, terlalu tinggi berarti pendanaan ketat.'] },
  casa: { g: 'liquidity', p: 'liq', w: .35, a: [15, 85], d: 1, u: pc, get: (b, i) => at(b.casa, i), n: ['CASA ratio', 'Rasio CASA'], h: ['Current and savings accounts as a share of deposits. This is the cheap, sticky money.', 'Porsi giro dan tabungan dalam dana pihak ketiga. Inilah dana murah yang cenderung mengendap.'] },
  liqa: { g: 'liquidity', p: 'liq', w: .25, a: [10, 45], d: 1, u: pc, get: (b, i) => at(b.ca, i) == null ? null : div(b.ca[i] + (at(b.iv, i) || 0), at(b.ta, i)), n: ['Liquid assets / assets', 'Aset likuid / aset'], h: ['Cash, central bank placements and securities as a share of total assets.', 'Kas, penempatan di Bank Indonesia dan surat berharga dibagi total aset.'] },
  lta: { g: 'liquidity', d: 0, u: pc, get: (b, i) => div(at(b.ln, i), at(b.ta, i)), n: ['Loans / assets', 'Kredit / aset'], h: ['How much of the balance sheet is locked in loans.', 'Seberapa besar neraca yang tertanam dalam kredit.'] },
  bopo: { g: 'efficiency', p: 'eff', w: .55, a: [100, 40], d: -1, u: pc, get: (b, i) => at(b.r.bopo, i), n: ['BOPO', 'BOPO'], h: ['Operating expenses over operating income, the standard Indonesian efficiency ratio. Above 100 the core business loses money.', 'Beban operasional dibagi pendapatan operasional, ukuran efisiensi standar di Indonesia. Di atas 100 berarti bisnis inti merugi.'] },
  cir: { g: 'efficiency', p: 'eff', w: .45, a: [80, 25], d: -1, u: pc, get: (b, i) => at(b.r.cir, i), n: ['Cost to income', 'Cost to income'], h: ['Overheads over income, leaving out interest and bad-loan charges.', 'Biaya overhead dibagi pendapatan, tanpa memasukkan beban bunga dan pencadangan.'] },
  cta: { g: 'efficiency', d: -1, u: pc, get: (b, i) => div(at(b.opx, i), at(b.ta, i)), n: ['Overhead / assets', 'Overhead / aset'], h: ['What it costs a year to run every Rp100 of assets.', 'Biaya setahun untuk mengelola setiap Rp100 aset.'] },
  coc: { g: 'efficiency', d: -1, u: pc, get: (b, i) => div(at(b.prv, i), at(b.ln, i)), n: ['Credit cost', 'Biaya kredit'], h: ['Provision charge as a share of gross loans.', 'Beban pencadangan dibagi kredit bruto.'] },
  car: { g: 'debt', p: 'cap', w: .5, a: [10, 35], d: 1, u: pc, get: (b, i) => at(b.r.car, i), n: ['CAR (KPMM)', 'KPMM (CAR)'], h: ['Capital over risk-weighted assets, the buffer that absorbs losses before depositors do.', 'Modal dibagi aset tertimbang menurut risiko, bantalan yang menyerap kerugian sebelum nasabah.'] },
  eqa: { g: 'debt', p: 'cap', w: .5, a: [6, 24], d: 1, u: pc, get: (b, i) => div(at(b.eq, i), at(b.ta, i)), n: ['Equity / assets', 'Ekuitas / aset'], h: ['Owners\' money behind every Rp100 of assets.', 'Uang pemilik di balik setiap Rp100 aset.'] },
  der: { g: 'debt', d: -1, u: xx, get: (b, i) => div(b.ta[i] == null ? null : b.ta[i] - b.eq[i], at(b.eq, i), 1), n: ['Debt to equity', 'Debt to equity'], h: ['Total liabilities over equity. Deposits count as debt, so 4x to 8x is normal for a bank.', 'Total liabilitas dibagi ekuitas. Simpanan nasabah dihitung utang, jadi 4x sampai 8x wajar untuk bank.'] },
  dar: { g: 'debt', d: -1, u: pc, get: (b, i) => div(b.ta[i] == null ? null : b.ta[i] - b.eq[i], at(b.ta, i)), n: ['Debt to assets', 'Debt to assets'], h: ['Total liabilities over total assets.', 'Total liabilitas dibagi total aset.'] },
  nplg: { g: 'asset-quality', p: 'aq', w: .4, a: [5, .5], d: -1, u: pc, get: (b, i) => at(b.r.nplg, i), n: ['NPL gross', 'NPL gross'], h: ['Loans classed substandard, doubtful or loss (NPF for Islamic banks). Five percent is the supervisory line for net NPL.', 'Kredit kurang lancar, diragukan dan macet (NPF untuk bank syariah). Lima persen adalah batas pengawasan untuk NPL net.'] },
  npln: { g: 'asset-quality', p: 'aq', w: .2, a: [3, 0], d: -1, u: pc, get: (b, i) => at(b.r.npln, i), n: ['NPL net', 'NPL net'], h: ['Bad loans left after the provisions already set aside for them.', 'Kredit bermasalah setelah dikurangi cadangan yang sudah dibentuk.'] },
  kkr: { g: 'asset-quality', p: 'aq', w: .2, a: [20, 1], d: -1, u: pc, get: (b, i) => at(b.r.kkr, i), n: ['Low-quality credit (KKR)', 'Kredit Kualitas Rendah (KKR)'], h: ['Wider than NPL. OJK added this ratio to the published reports in 2026, so there is no longer history.', 'Lebih luas dari NPL. OJK baru menambahkan rasio ini di laporan publikasi 2026, jadi belum ada riwayat panjang.'] },
  cov: { g: 'asset-quality', p: 'aq', w: .2, a: [50, 300], d: 1, u: v => v == null ? na() : nf(v, 0) + '%', get: (b, i) => { const n = at(b.r.nplg, i), l = at(b.ln, i), a = at(b.al, i); return n > 0 && l && a != null ? a / (l * n / 100) * 100 : null; }, n: ['NPL coverage', 'Cakupan NPL'], h: ['Loan-loss allowance over bad loans. Above 100 the bank has already set aside more than the whole bad pile.', 'Cadangan kerugian dibagi kredit bermasalah. Di atas 100 berarti cadangan melebihi seluruh kredit bermasalah.'] },
  gta: { g: 'growth', d: 1, u: (v) => sg(v), get: (b, i) => i ? ovr(b, 'gta', i, () => chg(at(b.ta, i), at(b.ta, i - 1))) : null, n: ['Asset growth', 'Pertumbuhan aset'], h: ['Change from the previous column. September 2026 is nine months of growth, not twelve.', 'Perubahan dari kolom sebelumnya. September 2026 adalah pertumbuhan sembilan bulan, bukan dua belas.'] },
  gln: { g: 'growth', p: 'growth', w: .3, a: [0, 25], d: 1, u: v => sg(v), get: (b, i) => i ? ovr(b, 'gln', i, () => chg(at(b.ln, i), at(b.ln, i - 1))) : null, n: ['Loan growth', 'Pertumbuhan kredit'], h: ['Change in gross loans from the previous column.', 'Perubahan kredit bruto dari kolom sebelumnya.'] },
  gdp: { g: 'growth', d: 1, u: v => sg(v), get: (b, i) => i ? ovr(b, 'gdp', i, () => chg(at(b.dp, i), at(b.dp, i - 1))) : null, n: ['Deposit growth', 'Pertumbuhan DPK'], h: ['Change in customer deposits from the previous column.', 'Perubahan dana pihak ketiga dari kolom sebelumnya.'] },
  gni: { g: 'growth', p: 'growth', w: .4, a: [-15, 40], d: 1, u: v => sg(v), get: (b, i) => i ? chg(at(b.ni, i), at(b.ni, i - 1)) : null, n: ['Net profit growth', 'Pertumbuhan laba bersih'], h: ['Change in net profit. September 2026 compares the last twelve months with full-year 2025. Blank when the earlier year was a loss.', 'Perubahan laba bersih. September 2026 membandingkan dua belas bulan terakhir dengan tahun penuh 2025. Kosong bila tahun sebelumnya rugi.'] },
  cta4: { g: 'growth', p: 'growth', w: .3, a: [0, 20], d: 1, flat: 1, u: v => sg(v), get: b => cagr(b.ta, 4), n: ['Asset CAGR 2021 to 2025', 'CAGR aset 2021 sampai 2025'], h: ['Average yearly asset growth across four years.', 'Rata-rata pertumbuhan aset per tahun selama empat tahun.'] },
  size: { g: 'growth', p: 'stab', w: .4, a: [Math.log(10000), Math.log(1000000)], log: 1, d: 1, flat: 1, u: v => tn(v), get: b => at(b.ta, NOW), n: ['Total assets', 'Total aset'], h: ['Size buys staying power. Scored on a log scale, so going from Rp10tn to Rp100tn counts as much as going from Rp100tn to Rp1,000tn.', 'Ukuran memberi daya tahan. Dinilai dengan skala log, jadi naik dari Rp10 T ke Rp100 T setara dengan Rp100 T ke Rp1.000 T.'] },
  pyr: { g: 'growth', p: 'stab', w: .3, a: [2, 6], d: 1, flat: 1, u: v => v == null ? na() : v + L(' of 6', ' dari 6'), get: b => b.ni.filter(x => x != null && x > 0).length, n: ['Profitable periods', 'Periode laba'], h: ['How many of the six periods since 2021 ended with a net profit.', 'Berapa dari enam periode sejak 2021 yang ditutup dengan laba bersih.'] },
  rsd: { g: 'growth', p: 'stab', w: .3, a: [10, 1], d: -1, flat: 1, u: v => v == null ? na() : nf(v, 1) + L(' pts', ' poin'), get: b => { const v = b.r.roe.filter(x => x != null); if (v.length < 4) return null; const m = v.reduce((a, c) => a + c, 0) / v.length; return Math.sqrt(v.reduce((a, c) => a + (c - m) ** 2, 0) / (v.length - 1)); }, n: ['ROE swing', 'Ayunan ROE'], h: ['Standard deviation of ROE since 2021. A small number means profit you can rely on.', 'Simpangan baku ROE sejak 2021. Angka kecil berarti labanya bisa diandalkan.'] },
  pe: { g: 'market', p: 'market', w: .3, a: [22, 6], d: -1, u: v => v == null ? na() : v < 0 ? L('loss', 'rugi') : nf(v, 1) + 'x', get: mkt(b => { const e = at(b.sk.eps, NOW); return e ? price(b) / e : null }, 'pe'), n: ['P/E', 'PER'], h: ['Price over the last twelve months\' earnings per share.', 'Harga dibagi laba per saham dua belas bulan terakhir.'] },
  pb: { g: 'market', p: 'market', w: .2, a: [3, .5], d: -1, u: xx, get: mkt(b => { const e = at(b.sk.bv, NOW); return e ? price(b) / e : null }, 'pb'), n: ['P/B', 'PBV'], h: ['Price over book value per share. Below 1 the market pays less than the accounts say the bank is worth, sometimes for good reason.', 'Harga dibagi nilai buku per saham. Di bawah 1 berarti pasar menghargai bank lebih rendah dari nilai bukunya, kadang dengan alasan kuat.'] },
  dy: { g: 'market', p: 'market', w: .2, a: [0, 7], d: 1, u: pc, get: mkt(b => { const d = at(b.sk.dps, NOW); return d == null ? 0 : d / price(b) * 100 }, 'dy'), n: ['Dividend yield', 'Imbal hasil dividen'], h: ['Dividends paid over the last twelve months against today\'s price.', 'Dividen dua belas bulan terakhir dibagi harga sekarang.'] },
  eps: { g: 'market', d: 1, u: v => v == null ? na() : 'Rp' + nf(v, 1), get: (b, i) => b.sk ? at(b.sk.eps, i) : null, n: ['EPS', 'Laba per saham'], h: ['Net profit per share.', 'Laba bersih per saham.'] },
  bv: { g: 'market', d: 1, u: v => v == null ? na() : 'Rp' + nf(v, 0), get: (b, i) => b.sk ? at(b.sk.bv, i) : null, n: ['Book value per share', 'Nilai buku per saham'], h: ['Equity per share.', 'Ekuitas per saham.'] },
  pay: { g: 'market', d: 0, u: pc, get: (b, i) => { if (!b.sk) return null; const e = at(b.sk.eps, i), d = at(b.sk.dps, i); return e > 0 && d != null ? d / e * 100 : null }, n: ['Payout ratio', 'Rasio pembayaran dividen'], h: ['Share of profit handed to shareholders.', 'Porsi laba yang dibagikan ke pemegang saham.'] },
  r1: { g: 'market', p: 'market', w: .2, a: [-30, 30], d: 1, flat: 1, u: v => sg(v), get: b => ret(b, 12), n: ['1-year total return', 'Total return 1 tahun'], h: ['Price change plus dividends over the past twelve months.', 'Perubahan harga ditambah dividen selama dua belas bulan terakhir.'] },
  vol: { g: 'market', p: 'market', w: .1, a: [70, 20], d: -1, flat: 1, u: v => v == null ? na() : nf(v, 0) + '%', get: b => b.sk ? vol(b) : null, n: ['Volatility (3-year)', 'Volatilitas (3 tahun)'], h: ['Yearly swing in monthly returns. Higher is a rougher ride.', 'Ayunan tahunan dari return bulanan. Makin tinggi makin bergejolak.'] },
};
for (const k in M) M[k].k = k;
const nm = k => M[k].n[lang === 'id' ? 1 : 0], hp = k => M[k].h[lang === 'id' ? 1 : 0];
const PIL = { profit: ['Profitability', 'Profitabilitas'], aq: ['Asset quality', 'Kualitas aset'], cap: ['Capital and debt', 'Modal dan utang'], liq: ['Liquidity', 'Likuiditas'], eff: ['Efficiency', 'Efisiensi'], growth: ['Growth', 'Pertumbuhan'], stab: ['Scale and stability', 'Skala dan stabilitas'], market: ['Market', 'Pasar'] };
const pn = k => PIL[k][lang === 'id' ? 1 : 0];

/* ---------- scoring ---------- */
const listed = b => b.st === 'listed';
const clamp = v => Math.max(0, Math.min(100, v));
const mscore = (b, k) => {
  const m = M[k], v = m.get(b, NOW) ?? (['ldr', 'casa', 'liqa'].includes(k) ? m.get(b, 4) : null);
  if (v == null || !isFinite(v)) return null;
  if (m.band) { const [lo, hi] = m.band, [a, z] = m.lim; return v < lo ? clamp((v - a) / (lo - a) * 100) : v > hi ? clamp((z - v) / (z - hi) * 100) : 100; }
  if (k === 'pe' && v < 0) return 0;
  const q = m.log ? Math.log(v) : v; return clamp((q - m.a[0]) / (m.a[1] - m.a[0]) * 100);
};
const pillar = (b, p) => {
  if (p === 'market' && !listed(b)) return null;
  let s = 0, w = 0, all = 0;
  for (const k in M) if (M[k].p === p) { all += M[k].w; const x = mscore(b, k); if (x != null) { s += x * M[k].w; w += M[k].w } }
  return w >= all / 2 ? s / w : null;
};
const score = (b, basis = 'fund') => {
  let s = 0, w = 0;
  for (const p in PIL) { if (p === 'market' && basis === 'fund') continue; const x = pillar(b, p); if (x != null) { s += x * S.W[p]; w += S.W[p] } }
  return w ? s / w : 0;
};
const headline = b => score(b, listed(b) ? 'all' : 'fund');
const band = x => bnd(Math.round(x)), bnd = v => v >= 75 ? L('Strong', 'Kuat') : v >= 60 ? L('Solid', 'Solid') : v >= 45 ? L('Fair', 'Cukup') : v >= 30 ? L('Weak', 'Lemah') : L('Fragile', 'Rapuh');
const rank = (list, f) => [...list].sort((a, b) => f(b) - f(a));

/* ---------- small parts ---------- */
const KB = k => 'KBMI ' + k;
const TY = { state: ['State-owned', 'BUMN'], private: ['Private', 'Swasta nasional'], foreign: ['Foreign-controlled', 'Kendali asing'], regional: ['Regional government', 'Bank daerah'], digital: ['Digital', 'Bank digital'], sharia: ['Islamic', 'Syariah'] };
const ty = b => TY[b.ty][lang === 'id' ? 1 : 0];
const stt = b => b.st === 'listed' ? L('Listed', 'Tercatat') : b.st === 'suspended' ? L('Suspended', 'Disuspensi') : L('Not listed', 'Tidak tercatat');
const letters = (b, big) => `<span class="bdg${big ? ' big' : ''}" style="--b:${b.col}" aria-hidden="true">${esc(b.m)}</span>`;
const noLogo = new Set();
const badge = (b, big) => noLogo.has(b.c) ? letters(b, big) : `<span class="bdg img${big ? ' big' : ''}"><img src="${esc(logos[b.c] || `logos/${b.c}.png`)}" data-b="${b.c}" alt=""></span>`;
/* a missing logo file falls back to the letter badge */
document.addEventListener('error', e => { const i = e.target, b = i.dataset && by[i.dataset.b]; if (!b) return; noLogo.add(b.c); const s = i.parentNode; if (s) s.outerHTML = letters(b, s.classList.contains('big')); }, true);
const bk = (b, sub) => `<a class="bk" href="#bank-${b.c.toLowerCase()}">${badge(b)}<span><b>${esc(b.s)}</b><small>${sub ?? (b.st === 'unlisted' ? KB(b.k) : esc(b.c) + ', ' + KB(b.k))}</small></span></a>`;
const chips = (id, opts, cur) => `<div class="chips" role="group">${opts.map(([v, t]) => `<button type="button" data-act="${id}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
const filt = () => B.filter(b => (!S.kb || b.k === +S.kb) && (S.own === 'all' || (S.own === 'listed' ? b.st === 'listed' : S.own === 'unlisted' ? b.st !== 'listed' : b.ty === S.own)));
const filters = () => `<div class="filters">${chips('kb', [[0, L('All sizes', 'Semua')], [4, 'KBMI 4'], [3, 'KBMI 3'], [2, 'KBMI 2'], [1, 'KBMI 1']], S.kb)}
<label class="sel"><span>${L('Ownership', 'Kepemilikan')}</span><select id="f-own" data-chg="own">${[['all', L('Any', 'Semua')], ['listed', L('Listed on IDX', 'Tercatat di BEI')], ['unlisted', L('Not trading', 'Tidak diperdagangkan')], ...Object.keys(TY).map(k => [k, TY[k][lang === 'id' ? 1 : 0]])].map(([v, t]) => `<option value="${v}"${S.own === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>`;
const none = () => `<p class="empty">${L('No bank fits that combination. Widen the filters.', 'Tidak ada bank yang cocok. Longgarkan filternya.')}</p>`;

/* sortable table: cols [{k,t,f,v}] first col is bank */
const table = (id, rows, cols, def) => {
  const s = S.sort[id] || def, c = cols.find(x => x.k === s[0]) || cols[0], val = b => { const v = c.v(b); return v == null || (typeof v === 'number' && !isFinite(v)) ? null : v };
  const r = [...rows].sort((a, b) => { const x = val(a), y = val(b); if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * s[1] });
  return `<div class="scroll" tabindex="0"><table class="led" id="t-${id}"><thead><tr>${cols.map(x => `<th${x.l ? ' class="l"' : ''} aria-sort="${x.k === s[0] ? (s[1] > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-act="sort" data-t="${id}" data-v="${x.k}">${x.t}</button></th>`).join('')}</tr></thead><tbody>${r.map(b => `<tr>${cols.map((x, i) => i ? `<td${x.l ? ' class="l"' : ''}>${x.f(b)}</td>` : `<th scope="row" class="l">${x.f(b)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
const cBank = () => ({ k: 'n', t: 'Bank', l: 1, v: b => b.s, f: b => bk(b) });
const cMet = (k, i = NOW) => ({ k, t: nm(k), v: b => M[k].get(b, i), f: b => M[k].u(M[k].get(b, i)) });

/* ranked bars */
const bars = (list, k, i) => {
  const m = M[k], r = list.map(b => [b, m.get(b, i)]).filter(x => x[1] != null && isFinite(x[1])), miss = list.length - r.length;
  if (!r.length) return `<p class="empty">${L('No published figure for this period and filter.', 'Belum ada angka publikasi untuk periode dan filter ini.')}</p>`;
  r.sort((a, b) => m.d < 0 ? a[1] - b[1] : b[1] - a[1]);
  const v = r.map(x => x[1]).sort((a, b) => a - b), q = p => v[Math.min(v.length - 1, Math.floor(p * v.length))];
  const med = q(.5), cap = Math.max(q(.9) * 1.5, med * 1.6, 1e-9), mx = Math.min(v[v.length - 1], cap), neg = Math.min(0, Math.max(v[0], -cap)), sp = Math.max(mx, 0) - neg, z = -neg / sp * 100;
  return `<ol class="bars">${r.map(([b, x]) => { const c = Math.max(neg, Math.min(mx, x)), w = Math.abs(c) / sp * 100; return `<li><a href="#bank-${b.c.toLowerCase()}" title="${esc(b.n)}"><span class="bn">${esc(b.s)}</span><span class="tr"><i class="${x < 0 ? 'ng' : ''}${Math.abs(x) > Math.abs(c) + 1e-9 ? ' cut' : ''}" style="left:${x < 0 ? z - w : z}%;width:${Math.max(w, .4)}%"></i><em style="left:${(med - neg) / sp * 100}%"></em></span><span class="bv">${m.u(x)}</span></a></li>` }).join('')}</ol>
<p class="note">${L('The thin line marks the median of the banks shown', 'Garis tipis menandai median bank yang ditampilkan')} (${plain(m.u(med))}). ${r.some(x => Math.abs(x[1]) > Math.abs(Math.max(neg, Math.min(mx, x[1]))) + 1e-9) ? L('Bars with a notched end run past the scale.', 'Batang berujung takik melewati skala.') : ''}${miss ? ' ' + L(`${miss} without a published figure.`, `${miss} bank tanpa angka publikasi.`) : ''}</p>`;
};

/* line chart */
let charts = [];
const line = (id, series, labels, f, opt = {}) => { charts.push({ id, series, labels, f, opt }); return `<figure class="lc">${series.length > 1 ? `<div class="lg">${series.map((s, i) => `<span><i style="background:${COL[i]}"></i>${esc(s.n)}</span>`).join('')}</div>` : ''}<svg id="${id}" role="img" aria-label="${esc(opt.a || '')}"></svg><div class="tip" hidden></div></figure>`; };
const draw = c => {
  const el = document.getElementById(c.id); if (!el) return; const Wd = el.clientWidth || 600, H = c.opt.h || 260, l = 8, r = 12, t = 14, bt = 26;
  const all = c.series.flatMap(s => s.v).filter(v => v != null && isFinite(v)); if (!all.length) { el.outerHTML = `<p class="empty">${L('No data to draw.', 'Tidak ada data.')}</p>`; return }
  let lo = Math.min(...all), hi = Math.max(...all); if (c.opt.zero) lo = Math.min(0, lo); const pad = (hi - lo || 1) * .08; if (!(c.opt.zero && lo === 0)) lo -= pad; hi += pad;
  const n = c.labels.length, L0 = 54, X = i => L0 + i / Math.max(1, n - 1) * (Wd - L0 - r - 4), Y = v => t + (hi - v) / (hi - lo) * (H - t - bt);
  const raw = (hi - lo) / 4, mg = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(x => x * mg).find(x => x >= raw); let g = '';
  for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) g += `<line x1="${L0}" x2="${Wd - r}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/><text x="${L0 - 8}" y="${Y(v) + 4}" text-anchor="end">${esc(plain((c.opt.ax || c.f)(v)))}</text>`;
  const step = Math.ceil(n / Math.max(2, Math.floor((Wd - L0) / 74)));
  for (let i = 0; i < n; i++) if ((n - 1 - i) % step === 0) g += `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'}">${esc(c.labels[i])}</text>`;
  c.series.forEach((s, j) => { let d = '', on = 0; s.v.forEach((v, i) => { if (v == null || !isFinite(v)) { on = 0; return } d += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); on = 1 }); g += `<path d="${d}" fill="none" stroke="${COL[j]}" stroke-width="2.5" stroke-linejoin="round"/>`; if (n < 9) s.v.forEach((v, i) => { if (v != null && isFinite(v)) g += `<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="${COL[j]}" class="dt"/>` }) });
  el.setAttribute('viewBox', `0 0 ${Wd} ${H}`); el.style.height = H + 'px'; el.innerHTML = g + `<line class="xh" y1="${t}" y2="${H - bt}" visibility="hidden"/>`;
  const tip = el.parentNode.querySelector('.tip'), xh = el.querySelector('.xh');
  el.onpointermove = e => { const bx = el.getBoundingClientRect(), x = e.clientX - bx.left, i = Math.max(0, Math.min(n - 1, Math.round((x - L0) / (Wd - L0 - r - 4) * (n - 1)))); xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.setAttribute('visibility', 'visible'); tip.hidden = false; tip.innerHTML = `<b>${esc(c.labels[i])}</b>` + c.series.map((s, j) => `<span><i style="background:${COL[j]}"></i>${esc(s.n)} <strong>${s.v[i] == null ? na() : c.f(s.v[i])}</strong></span>`).join(''); tip.style.left = Math.min(Math.max(0, X(i) + 12), Wd - tip.offsetWidth - 4) + 'px'; };
  el.onpointerleave = () => { tip.hidden = true; xh.setAttribute('visibility', 'hidden') };
};
const drawAll = () => charts.forEach(draw);

/* column pair chart in HTML */
const cols = (v, f, lab = [...YR().slice(0, 5), 'Sep 26']) => { const ok = v.filter(x => x != null), mx = Math.max(...ok, 0), mn = Math.min(...ok, 0), sp = mx - mn || 1; return `<div class="cols">${v.map((x, i) => `<div><span class="cv">${x == null ? '' : plain(f(x))}</span><span class="cb"><i class="${x < 0 ? 'ng' : ''}${i === NOW ? ' nw' : ''}" style="height:${x == null ? 0 : Math.max(1, Math.abs(x) / sp * 100)}%;bottom:${x < 0 ? (-mn + x) / sp * 100 : -mn / sp * 100}%"></i></span><small>${lab[i]}</small></div>`).join('')}</div>`; };

/* stacked share rows */
const CS = {
  a: [['ca', ['Cash and placements', 'Kas dan penempatan']], ['iv', ['Securities', 'Surat berharga']], ['nl', ['Net loans', 'Kredit bersih']], ['oa', ['Other assets', 'Aset lain']]],
  l: [['dp', ['Deposits', 'Dana pihak ketiga']], ['ol', ['Borrowings and other', 'Pinjaman dan lainnya']], ['eq', ['Equity', 'Ekuitas']]],
  i: [['opx', ['Overheads', 'Biaya overhead']], ['prv', ['Provisions', 'Pencadangan']], ['tx', ['Tax and other', 'Pajak dan lainnya']], ['ni', ['Net profit', 'Laba bersih']]]
};
const share = (b, v, i) => {
  const ta = at(b.ta, i); if (ta == null) return null; const nl = at(b.ln, i) - (at(b.al, i) || 0);
  if (v === 'a') return [b.ca[i], b.iv[i], nl, ta - b.ca[i] - b.iv[i] - nl].map(x => x / ta * 100);
  if (v === 'l') return [b.dp[i], ta - b.dp[i] - b.eq[i], b.eq[i]].map(x => x / ta * 100);
  const n = inc(b, i); if (!n || at(b.opx, i) == null) return null; return [b.opx[i], b.prv[i], n - b.opx[i] - b.prv[i] - b.ni[i], b.ni[i]].map(x => x / n * 100);
};
const lgd = v => `<div class="lg">${CS[v].map((c, j) => `<span><i class="s${v === 'l' && j ? j + 1 : j}"></i>${c[1][lang === 'id' ? 1 : 0]}</span>`).join('')}</div>`;
const stack = (lab, s, v) => { if (!s) return ''; if (s.some(x => x < -1)) return `<div class="sr">${lab}<span class="nums">${s.map((x, j) => `${CS[v][j][1][lang === 'id' ? 1 : 0]} ${nf(x, 0)}%`).join(', ')}</span></div>`; return `<div class="sr">${lab}<span class="st">${s.map((x, j) => `<i class="s${v === 'l' && j ? j + 1 : j}" style="flex:${Math.max(0, x)} 0 0" title="${CS[v][j][1][lang === 'id' ? 1 : 0]} ${nf(x, 1)}%">${x >= 9 ? nf(x, 0) + '%' : ''}</i>`).join('')}</span></div>`; };

/* ---------- pictures (original drawings) ---------- */
const K = 'var(--ik)', P = 'var(--pp)', D = 'var(--dr)';
const coin = (x, y, r = 34) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${P}" stroke="${K}" stroke-width="5"/><circle r="${r - 9}" fill="none" stroke="${D}" stroke-width="3"/><text y="${r * .32}" text-anchor="middle" font-size="${r * .85}" font-weight="900" fill="${K}">Rp</text></g>`;
const pile = (x, y, n) => Array.from({ length: n }, (_, i) => `<g transform="translate(${x + (i % 3 - 1) * 3} ${y - i * 17})"><path d="M0 0v13c0 7 74 7 74 0V0" fill="${D}" stroke="${K}" stroke-width="4"/><ellipse cx="37" rx="37" ry="9" fill="${P}" stroke="${K}" stroke-width="4"/></g>`).join('');
const ART = {
  profitability: () => pile(60, 268, 3) + pile(160, 268, 6) + pile(260, 268, 10) + `<path d="M352 270V150h84v120z" fill="${K}"/><path d="M340 152c4-34 104-34 108 0z" fill="${P}" stroke="${K}" stroke-width="5"/><rect x="368" y="176" width="52" height="8" rx="4" fill="${P}"/><text x="394" y="240" text-anchor="middle" font-size="40" font-weight="900" fill="${P}">Rp</text>` + coin(394, 74, 32) + `<path d="M394 114v24" stroke="${K}" stroke-width="5" stroke-dasharray="4 7"/>`,
  liquidity: () => `<path d="M118 280l14-128M282 280l-14-128M124 222h152M128 186l146 74M272 186l-146 74" stroke="${K}" stroke-width="8" fill="none"/><path d="M104 152V58c0-16 192-16 192 0v94z" fill="${P}" stroke="${K}" stroke-width="6"/><path d="M107 149V96q24-14 48 0t48 0 48 0 42 0v53z" fill="${D}"/><path d="M104 66c0-22 40-38 96-38s96 16 96 38z" fill="${K}"/><path d="M104 118h192" stroke="${K}" stroke-width="4" opacity=".5"/><path d="M296 134h72v28" fill="none" stroke="${K}" stroke-width="14"/><path d="M340 134v-22M326 110h28" stroke="${K}" stroke-width="7"/><path d="M368 176c12 18 18 24 18 34a18 18 0 01-36 0c0-10 6-16 18-34z" fill="${P}" stroke="${K}" stroke-width="5"/><path d="M322 250h92l-10 32h-72z" fill="${P}" stroke="${K}" stroke-width="6"/><path d="M328 262h80" stroke="${D}" stroke-width="8"/>`,
  efficiency: () => `<g transform="rotate(-5 240 160)"><path d="M34 96h232l-14 20 14 20-14 20 14 20-14 20 14 24H34z" fill="${P}" stroke="${K}" stroke-width="6"/><circle cx="108" cy="158" r="34" fill="${D}"/><path d="M92 176c2-22 30-22 32 0zM98 144a10 10 0 1020 0 10 10 0 00-20 0" fill="${P}"/><text x="158" y="140" font-size="30" font-weight="900" fill="${K}">100</text><path d="M160 164h70M160 182h54" stroke="${K}" stroke-width="6"/></g><g transform="translate(24 -12) rotate(-5 240 160)"><path d="M290 96h128v124H290l-14-24 14-20-14-20 14-20-14-20z" fill="${K}"/><text x="360" y="172" text-anchor="middle" font-size="30" font-weight="900" fill="${P}">${L('COST', 'BIAYA')}</text></g><g transform="translate(262 206) rotate(-84)"><path d="M0 0L128-26 0-14zM0 0L128 26 0 14z" fill="${P}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><circle cx="-26" cy="-22" r="18" fill="none" stroke="${K}" stroke-width="9"/><circle cx="-26" cy="22" r="18" fill="none" stroke="${K}" stroke-width="9"/><circle cx="10" r="5" fill="${K}"/></g>`,
  debt: () => `<path d="M0 280V148q22-20 44 0t44 0 44 0 44 0 30 0v132z" fill="${K}"/><path d="M0 190q22-16 44 0t44 0 44 0 44 0 40 0M0 230q22-16 44 0t44 0 44 0 44 0 50 0" fill="none" stroke="${D}" stroke-width="6"/><path d="M196 282l18-214h54l66 214z" fill="${P}" stroke="${K}" stroke-width="6"/><path d="M210 118h72M206 166h92M202 214h112M240 68v50M262 118v48M234 166v48M280 214v66" stroke="${K}" stroke-width="4"/><text x="246" y="104" text-anchor="middle" font-size="24" font-weight="900" fill="${D}">CAR</text><path d="M334 282h146" stroke="${K}" stroke-width="7"/><path d="M362 282v-40l28-22 28 22v40z" fill="${P}" stroke="${K}" stroke-width="5"/><path d="M382 282v-22h16v22" fill="${D}"/><path d="M440 282v-46" stroke="${K}" stroke-width="6"/><path d="M440 238c-24-6-22-34-4-40 24-6 34 30 4 40z" fill="${K}"/>`,
  'asset-quality': () => [0, 1, 2, 3, 4].map(i => `<g transform="translate(${96 + i % 2 * 10} ${238 - i * 34}) rotate(${[0, -1, 1, 0, -7][i]})"><path d="M0 0h86l12-12h70v44H0z" fill="${i === 4 ? K : P}" stroke="${K}" stroke-width="5"/><path d="M14 14h120" stroke="${i === 4 ? P : D}" stroke-width="5"/></g>`).join('') + `<g transform="translate(338 92) rotate(14)"><rect x="-72" y="-34" width="144" height="60" rx="6" fill="none" stroke="${P}" stroke-width="7"/><text y="10" text-anchor="middle" font-size="36" font-weight="900" fill="${P}">${L('BAD', 'MACET')}</text></g><path d="M70 274h340" stroke="${K}" stroke-width="7"/>`,
  growth: () => `<path d="M60 280V170h84v110zM160 280V112h84v168z" fill="${K}"/>${[0, 1, 2].map(r => [0, 1].map(c => `<rect x="${76 + c * 32}" y="${188 + r * 28}" width="18" height="14" fill="${P}"/>`).join('')).join('')}${[0, 1, 2, 3, 4].map(r => [0, 1].map(c => `<rect x="${176 + c * 32}" y="${130 + r * 28}" width="18" height="14" fill="${(r + c) % 3 ? P : D}"/>`).join('')).join('')}<path d="M262 280V96h84v184" fill="none" stroke="${K}" stroke-width="7"/><path d="M262 142h84M262 188h84M262 234h84M304 96v184" stroke="${K}" stroke-width="5"/><path d="M398 280V34M416 280V34M398 60l18 22-18 22 18 22-18 22 18 22-18 22 18 22-18 22 18 22" fill="none" stroke="${P}" stroke-width="5"/><path d="M448 46H240l166-26z" fill="none" stroke="${P}" stroke-width="6" stroke-linejoin="round"/><path d="M286 46v26" stroke="${P}" stroke-width="4"/><rect x="266" y="72" width="40" height="14" fill="${P}"/><path d="M40 281h410" stroke="${K}" stroke-width="7"/>`,
  market: () => `<rect x="40" y="36" width="400" height="212" rx="10" fill="${K}"/><path d="M200 248h80l10 34H190z" fill="${K}"/>${[[74, 150, 50, 1], [112, 128, 44, 1], [150, 138, 40, 0], [188, 104, 54, 1], [226, 90, 40, 0], [264, 112, 58, 0], [302, 138, 46, 0], [340, 110, 52, 1], [378, 78, 50, 1]].map(([x, y, h, u]) => `<path d="M${x + 11} ${y - 16}v${h + 32}" stroke="${u ? P : D}" stroke-width="4"/><rect x="${x}" y="${y}" width="22" height="${h}" fill="${u ? P : D}"/>`).join('')}<path d="M56 226h368" stroke="${P}" stroke-width="3" stroke-dasharray="3 7"/>`,
  'common-size': () => `<ellipse cx="236" cy="270" rx="196" ry="20" fill="${K}"/>` + [K, P, D, P, K, P, D].map((c, i) => `<path d="M86 ${248 - i * 27}h226l66-34v27l-66 34H86z" fill="${c}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>`).join('') + `<path d="M86 86l66-34h226l-66 34z" fill="${P}" stroke="${K}" stroke-width="4"/><path d="M400 40l22 150" stroke="${K}" stroke-width="12"/><path d="M392 34l-8-24M404 32l-6-26M416 30l-2-24M388 38l32-6" stroke="${K}" stroke-width="7" fill="none"/>`
};
const art = k => `<svg class="art" viewBox="0 0 480 300" aria-hidden="true">${ART[k]()}</svg>`;

/* a tower per bank: height is assets, lit windows are the score */
const tower = (b, x, w, h, base) => {
  const s = headline(b), seed = [...b.c].reduce((a, c) => a + c.charCodeAt(0), 0), shape = seed % 5, y = base - h, fill = b.k === 4 ? K : b.k === 3 ? D : b.k === 2 ? 'var(--dr2)' : 'var(--dr3)';
  const pat = shape === 0 ? `M${x} ${base}V${y + 10}h${w * .2}V${y}h${w * .6}v10h${w * .2}V${base}z` : shape === 1 ? `M${x} ${base}V${y + w * .35}L${x + w} ${y}V${base}z` : shape === 2 ? `M${x} ${base}V${y + w * .3}q${w / 2} ${-w * .6} ${w} 0V${base}z` : shape === 3 ? `M${x} ${base}V${y + h * .25}h${w * .16}V${y}h${w * .68}v${h * .25}h${w * .16}V${base}z` : `M${x} ${base}V${y}h${w}V${base}z`;
  const cw = 4, n = Math.max(2, Math.floor((w * .66) / 9)), rows = Math.max(1, Math.floor((h * .7 - 8) / 11)), tot = n * rows, lit = Math.round(tot * s / 100); let g = '';
  const x0 = x + (w - (n * 9 - 5)) / 2;
  for (let i = 0; i < tot; i++) { const on = (i * 7919 + seed) % tot < lit; g += `<rect x="${(x0 + i % n * 9).toFixed(1)}" y="${base - 12 - Math.floor(i / n) * 11}" width="${cw}" height="6" fill="${P}" opacity="${on ? 1 : .14}"/>`; }
  return `<path d="${pat}" fill="${fill}"/>${shape === 0 || shape === 3 ? `<path d="M${x + w / 2} ${y}v-14" stroke="${fill}" stroke-width="2.5"/>` : ''}${g}`;
};
const skyline = () => {
  const o = [...B].sort((a, b) => at(b.ta, NOW) - at(a.ta, NOW)), arr = []; o.forEach((b, i) => i % 2 ? arr.push(b) : arr.unshift(b));
  const mx = at(o[0].ta, NOW), base = 400; let x = 20, g = '';
  const hh = b => 26 + Math.sqrt(at(b.ta, NOW) / mx) * 262, ww = b => 24 + Math.sqrt(at(b.ta, NOW) / mx) * 42;
  const tot = arr.reduce((a, b) => a + ww(b) + 6, 0), mid = 20 + tot / 2;
  const back = Array.from({ length: 46 }, (_, i) => { const h = 50 + (i * 73 % 97), w = tot / 44; return `<rect x="${20 + i * w}" y="${base - h}" width="${w + 1}" height="${h}" fill="var(--rd2)"/>` }).join('');
  arr.forEach(b => { const w = ww(b), h = hh(b); g += `<a href="#bank-${b.c.toLowerCase()}" class="tw" aria-label="${esc(b.n)}, ${plain(tn(at(b.ta, NOW)))}, ${L('score', 'skor')} ${nf(headline(b))}"><rect x="${x}" y="${base - h - 34}" width="${w}" height="${h + 60}" fill="transparent"/>${tower(b, x, w, h, base)}<text transform="translate(${x + w / 2 + 4} ${base + 12}) rotate(-90)" text-anchor="end">${esc(b.st === 'unlisted' ? b.m : b.c)}</text></a>`; x += w + 6; });
  const VW = tot + 40;
  return `<svg class="sky" viewBox="0 0 ${VW} 470" style="--vw:${VW}"><circle cx="${VW * .87}" cy="128" r="66" fill="${P}"/>${back}<g transform="translate(${VW * .73} 0)"><path d="M-5 ${base - 14}L-2 150h4l3 ${base - 164}z" fill="${P}"/><path d="M-34 ${base - 14}l10-16h48l10 16z" fill="${P}"/><path d="M-9 150h18l-4 7h-10zM0 118c9 12 9 22 0 30-9-8-9-18 0-30z" fill="${P}"/></g>${g}<path d="M0 ${base}H${VW}" stroke="${K}" stroke-width="5"/></svg>`;
};

/* ---------- pages ---------- */
const EXP = [['profitability', ['Profitability', 'Profitabilitas']], ['liquidity', ['Liquidity', 'Likuiditas']], ['efficiency', ['Efficiency and BOPO', 'Efisiensi dan BOPO']], ['debt', ['Debt and capital', 'Utang dan modal']], ['asset-quality', ['Asset quality', 'Kualitas aset']], ['growth', ['Growth and stability', 'Pertumbuhan dan stabilitas']], ['market', ['Market ratios', 'Rasio pasar']], ['common-size', ['Common size', 'Common size']]];
const en = k => EXP.find(e => e[0] === k)[1][lang === 'id' ? 1 : 0];
const head = (h, p, pic = '', extra = '') => `<section class="hd"><div class="in${pic ? ' two' : ''}"><div><h1>${h}</h1><p>${p}</p>${extra}</div>${pic}</div></section>`;
const asof = () => `${L('Accounts to September 2026.', 'Laporan sampai September 2026.')} ${L('Prices', 'Harga')} ${esc(pxTime())}.`;
const names = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' and ', ' dan ') + a[a.length - 1];

const scoreRows = (list, basis) => `<ol class="rk">${list.map((b, i) => { const v = score(b, basis), ps = Object.keys(PIL).filter(p => basis === 'all' || p !== 'market').map(p => [p, pillar(b, p)]); return `<li><span class="no">${i + 1}</span>${bk(b)}<span class="pb">${ps.map(([p, x]) => `<i title="${pn(p)} ${x == null ? '' : nf(x)}"><b style="height:${x == null ? 0 : Math.max(3, x)}%"></b></i>`).join('')}</span><span class="sc">${nf(v)}<small>${band(v)}</small></span></li>` }).join('')}</ol>`;

/* ---------- contact ----------
   The message goes to Patriot Snark's inbox through Web3Forms, using the public access key in config.js.
   Without a valid key the button opens the reader's own email instead. */
const MAIL = 'patriot.snark1@gmail.com', FKEY = (String((window.PS_CONFIG || {}).formKey || '').match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i) || [''])[0];
/* contact links as icons; the Instagram glyph comes from Simple Icons (CC0) */
const SOC = `<p class="soc"><a href="mailto:${MAIL}" aria-label="Email: ${MAIL}" title="${MAIL}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 5h19v14h-19zM3 5.6l9 7.4 9-7.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg></a><a href="https://instagram.com/patriot.snark" target="_blank" rel="noopener" aria-label="Instagram: @patriot.snark" title="@patriot.snark"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg></a></p>`;
const sayC = () => ({ ok: [L('Message sent. Thank you for your feedback.', 'Pesan terkirim. Terima kasih atas masukannya.'), 'up'], no: [L(`The message was not sent. Check your connection and try again, or write to ${MAIL}.`, `Pesan belum terkirim. Periksa koneksi internet lalu coba lagi, atau tulis ke ${MAIL}.`), 'dn'] }[S.sent] || [FKEY ? L('Your message goes straight to Patriot Snark. It is delivered through the Web3Forms service.', 'Pesan langsung masuk ke Patriot Snark. Pengirimannya memakai layanan Web3Forms.') : '', '']);
const errC = k => S.err[k] ? { name: [L('Enter your name.', 'Isi nama terlebih dahulu.')], reach: [L('Enter an email or phone number.', 'Isi <i>email</i> atau nomor telepon.'), L('Check this. For example name@email.com or +62 812 3456 7890.', 'Periksa kembali. Contohnya nama@email.com atau 0812 3456 7890.')], text: [L('Write a message.', 'Tulis pesan terlebih dahulu.')] }[k][S.err[k] - 1] : '';
const drawC = () => { const f = $('#cf'); if (!f) return; ['name', 'reach', 'text'].forEach(k => { const p = $('#er-' + k); p.innerHTML = errC(k); p.hidden = !S.err[k]; $('#c-' + k).setAttribute('aria-invalid', !!S.err[k]) }); const b = $('#c-go'), [t, c] = sayC(); b.disabled = S.sent === 'busy'; b.textContent = S.sent === 'busy' ? L('Sending...', 'Mengirim...') : L('Send', 'Kirim'); const n = $('#c-say'); n.className = 'note ' + c; n.textContent = S.sent === 'busy' ? '' : t };
const sendC = async () => {
  if (S.sent === 'busy') return; const v = k => (S.msg[k] || '').trim(), to = v('reach'); S.err = {}; S.sent = '';
  if (!v('name')) S.err.name = 1; if (!to) S.err.reach = 1; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to) && !(/^[+()\d\s.-]+$/.test(to) && to.replace(/\D/g, '').length >= 8)) S.err.reach = 2; if (!v('text')) S.err.text = 1;
  const bad = ['name', 'reach', 'text'].find(k => S.err[k]); if (bad) { drawC(); $('#c-' + bad).focus(); return }
  const title = `PatriotSnark: ${L('message from', 'pesan dari')} ${v('name')}`;
  if (!FKEY) { drawC(); location.href = `mailto:${MAIL}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent([v('name'), v('org'), to, '', v('text')].join('\n').replace(/\r?\n/g, '\r\n'))}`; return }
  S.sent = 'busy'; drawC(); const mail = to.includes('@'), stop = new AbortController(), tm = setTimeout(() => stop.abort(), 20000); let done = false;
  try {
    if (!$('#c-web').value) { // only bots fill in the hidden field
      const q = await fetch('https://api.web3forms.com/submit', { method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: FKEY, subject: title, from_name: 'PatriotSnark', ...(mail ? { email: to } : {}), Nama: v('name'), Entitas: v('org') || '-', [mail ? 'Email Pengirim' : 'Nomor Telepon']: to, Pesan: v('text') }) });
      done = q.ok && (await q.json()).success === true;
    }
  } catch { }
  clearTimeout(tm); S.sent = done ? 'ok' : 'no'; if (done) { S.msg = {}; $$('#cf input, #cf textarea').forEach(e => { e.value = '' }) } drawC();
};

const pages = {
  contact() {
    const fd = (k, n, more, area) => `<div class="fd"><label for="c-${k}">${n}</label>${area ? `<textarea id="c-${k}" data-msg="${k}" rows="6" ${more}>${esc(S.msg[k])}</textarea>` : `<input id="c-${k}" data-msg="${k}" value="${esc(S.msg[k])}" ${more}>`}<p class="er" id="er-${k}" hidden></p></div>`;
    return head(L('Contact Us', 'Kontak Kami'), L('Questions, data corrections, criticism, or suggestions about PatriotSnark are welcome.', 'Sampaikan pertanyaan, koreksi data, kritik, atau saran untuk PatriotSnark.')) + `<section class="in sec"><div class="g2 ct"><div><h2>Patriot Snark</h2>${SOC}</div>
<form id="cf" novalidate>${fd('name', L('Name', 'Nama'), 'autocomplete="name" maxlength="100" aria-describedby="er-name"')}${fd('org', `${L('Organisation', 'Entitas')} <span>(${L('optional', 'opsional')})</span>`, 'autocomplete="organization" maxlength="120"')}${fd('reach', L('Email or phone number', '<i>Email</i> atau nomor telepon'), 'maxlength="120" aria-describedby="er-reach"')}${fd('text', L('Message, criticism, or suggestion', 'Pesan, kritik, atau saran'), 'maxlength="1500" aria-describedby="er-text"', 1)}<label class="hp" aria-hidden="true">Website<input id="c-web" tabindex="-1" autocomplete="off"></label><button class="btn" id="c-go" type="submit"></button><p class="note" id="c-say" role="status"></p></form></div></section>`;
  },
  home() {
    const top = rank(B, b => score(b)), big = B.reduce((a, b) => a + (at(b.ta, NOW) || 0), 0), lst = rank(B.filter(listed), b => score(b, 'all'));
    const best = ['profit', 'aq', 'cap', 'liq', 'eff', 'stab'].map(p => [p, rank(B.filter(b => pillar(b, p) != null), b => pillar(b, p)).slice(0, 3)]);
    return `<section class="hero"><div class="in"><h1>${L(`${esc(top[0].s)} tops our scorecard of ${B.length} Indonesian banks`, `${esc(top[0].s)} memuncaki rapor ${B.length} bank di Indonesia`)}</h1><p>${L('Every tower is a bank. Taller means bigger assets, and more lit windows mean a higher score. Tap one to open its file.', 'Setiap menara adalah satu bank. Makin tinggi berarti asetnya makin besar, makin banyak jendela menyala berarti skornya makin tinggi. Ketuk untuk membuka rapornya.')}</p></div><div class="skyw" tabindex="0">${skyline()}</div></section>
<section class="in sec"><div class="g2"><div><h2>${L('Ten strongest on fundamentals', 'Sepuluh fundamental terkuat')}</h2><p class="lead">${L('Listed and unlisted banks on one yardstick. Share prices play no part here.', 'Bank tercatat dan tidak tercatat diukur dengan penggaris yang sama. Harga saham tidak dihitung di sini.')}</p>${scoreRows(top.slice(0, 10), 'fund')}<p><a class="btn" href="#scores">${L('See all scores and set your own weights', 'Lihat semua skor dan atur bobot sendiri')}</a></p></div>
<div><h2>${L('Best listed banks once price counts', 'Bank tercatat terbaik setelah harga dihitung')}</h2><p class="lead">${L('Fundamentals plus valuation, dividends and one-year return.', 'Fundamental ditambah valuasi, dividen dan return satu tahun.')}</p>${scoreRows(lst.slice(0, 10), 'all')}<p class="note">${asof()}</p></div></div></section>
<section class="band"><div class="in"><h2>${L('Pick a ratio family', 'Pilih kelompok rasio')}</h2><div class="gal">${EXP.map(([k]) => `<a href="#${k}">${art(k)}<b>${en(k)}</b></a>`).join('')}</div></div></section>
<section class="in sec"><h2>${L('Who leads on what', 'Siapa unggul di mana')}</h2><div class="ld">${best.map(([p, r]) => `<div><h3>${pn(p)}</h3>${r.map((b, i) => `<p>${bk(b)}<b class="num">${nf(pillar(b, p))}</b></p>`).join('')}</div>`).join('')}</div>
<p class="lead">${L(`Together these ${B.length} banks hold ${plain(tn(big))} in assets.`, `Total aset ${B.length} bank ini ${plain(tn(big))}.`)} <a href="#banks">${L('Open the full directory', 'Buka direktori lengkap')}</a></p></section>`;
  },
  banks() {
    const q = S.q.toLowerCase(), l = filt().filter(b => !q || (b.n + b.s + b.c).toLowerCase().includes(q));
    return head(L('Bank directory', 'Direktori bank'), L(`${B.length} banks: all of KBMI 4 and KBMI 3, plus a cross-section of KBMI 2 and KBMI 1. Listed, unlisted, state, private, foreign and Islamic.`, `${B.length} bank: seluruh KBMI 4 dan KBMI 3, ditambah pilihan dari KBMI 2 dan KBMI 1. Tercatat, tidak tercatat, BUMN, swasta, asing dan syariah.`)) + `<section class="in sec">${filters()}<label class="sel srch"><span>${L('Find a bank', 'Cari bank')}</span><input id="q" type="search" value="${esc(S.q)}" placeholder="${L('Name or ticker', 'Nama atau kode saham')}" autocomplete="off"></label><div id="dir">${dir(l)}</div></section>`;
  },
  bank(c) {
    const b = by[c]; if (!b) return pages.banks(); const i = NOW, v = headline(b), rkF = rank(B, x => score(x)).indexOf(b) + 1, fl = b.fl || [];
    const row = (t, x) => `<tr><th scope="row">${t}</th><td>${x}</td></tr>`;
    const grp = ['profitability', 'liquidity', 'efficiency', 'debt', 'asset-quality', 'growth', ...(b.sk ? ['market'] : [])];
    const last = b.sk && b.sk.h, H = b.sk ? `<h2>${L('The share', 'Sahamnya')}</h2>${b.st === 'suspended' ? `<p class="warn">${L('IDX suspended trading on 23 November 2026 after the bank announced a plan to go private and delist. The price below is frozen, so this bank is scored like an unlisted one.', 'BEI menghentikan perdagangan sejak 23 November 2026 setelah bank mengumumkan rencana go private dan delisting. Harga di bawah ini beku, sehingga bank ini dinilai seperti bank tidak tercatat.')}</p>` : ''}
<div class="fg"><div><b>Rp${nf(price(b))}</b><span>${L('Price', 'Harga')} ${dayc(b) == null ? '' : sg(dayc(b), 2)}</span></div><div><b>${tn(price(b) * b.sk.sh / 1000)}</b><span>${L('Market value', 'Kapitalisasi pasar')}</span></div>${['pe', 'pb', 'dy', 'r1'].map(k => `<div><b>${M[k].u(M[k].get(b, i))}</b><span>${nm(k)}</span></div>`).join('')}<div><b>${sg(ret(b, 60))}</b><span>${L('5-year total return', 'Total return 5 tahun')}</span></div><div><b>${pc(mdd(b), 0)}</b><span>${L('Worst fall in 5 years', 'Penurunan terdalam 5 tahun')}</span></div></div>
${line('px', [{ n: b.c, v: last.map(r => r[1]) }], last.map(r => mon(r[0])), x => 'Rp' + nf(x, x < 100 ? 1 : 0), { a: L('Monthly closing price', 'Harga penutupan bulanan'), ax: x => nf(x) })}<p class="note">${L('Monthly close, adjusted for splits.', 'Penutupan bulanan, disesuaikan stock split.')} ${asof()}</p>` : `<h2>${L('No share price', 'Tidak ada harga saham')}</h2><p class="lead">${L('This bank does not trade on IDX, so the market pillar is left out and its weight is spread across the other seven.', 'Bank ini tidak diperdagangkan di BEI, jadi pilar pasar tidak dihitung dan bobotnya dibagi ke tujuh pilar lain.')}</p>`;
    return `<section class="hd bkh"><div class="in two"><div>${badge(b, 1)}<h1>${esc(b.n)}</h1><p>${L(b.d[0], b.d[1])}</p><p class="tags">${[b.st === 'unlisted' ? stt(b) : b.c + ', ' + stt(b).toLowerCase(), KB(b.k), ty(b), L('since ', 'sejak ') + b.f].map(x => `<span>${x}</span>`).join('')}</p></div><div class="twr"><svg viewBox="0 0 200 250" aria-hidden="true"><circle cx="150" cy="62" r="30" fill="${P}"/>${tower(b, 58, 84, 200, 244)}<path d="M0 246h200" stroke="${K}" stroke-width="5"/></svg><div class="big"><b>${nf(v)}</b><span>${band(v)}</span><small>${L(`No. ${rkF} of ${B.length} on fundamentals`, `Peringkat ${rkF} dari ${B.length} untuk fundamental`)}</small></div></div></div></section>
<section class="in sec">${fl.map(f => `<p class="warn">${L(f[0], f[1])}</p>`).join('')}<div class="g2"><div><h2>${L('Profile', 'Profil')}</h2><table class="kv"><tbody>${row(L('Founded', 'Berdiri'), b.f + (b.fn ? ` <small>${L(b.fn[0], b.fn[1])}</small>` : ''))}${row(L('Class', 'Kelompok'), KB(b.k) + (b.t1 ? ` <small>${L('core capital', 'modal inti')} ${tn(b.t1)}</small>` : ''))}${b.ceo ? row(L('President director', 'Direktur utama'), esc(b.ceo)) : ''}${b.emp ? row(L('Employees', 'Karyawan'), nf(b.emp)) : ''}${row(L('Total assets', 'Total aset'), tn(at(b.ta, i)))}${row(L('Gross loans', 'Kredit bruto'), tn(at(b.ln, i)))}${row(L('Deposits', 'Dana pihak ketiga'), tn(at(b.dp, i)))}${row(L('Equity', 'Ekuitas'), tn(at(b.eq, i)))}${row(L('Operating income, 12 months', 'Pendapatan operasional, 12 bulan'), tn(inc(b, i)))}${row(L('Net profit, 12 months', 'Laba bersih, 12 bulan'), tn(at(b.ni, i)))}${b.w ? row(L('Website', 'Situs'), `<a href="https://${esc(b.w)}" rel="noopener">${esc(b.w)}</a>`) : ''}</tbody></table></div>
<div><h2>${L('Who owns it', 'Siapa pemiliknya')}</h2>${b.own.map(([n, p]) => `<div class="ow"><span>${esc(typeof n === 'string' ? n : L(n[0], n[1]))}</span>${p == null ? '' : `<b>${pc(p, 2)}</b><i style="width:${p}%"></i>`}</div>`).join('')}<p class="note">${L(b.on ? b.on[0] : '', b.on ? b.on[1] : '')}</p><h2>${L('Score by pillar', 'Skor per pilar')}</h2>${Object.keys(PIL).map(p => { const x = pillar(b, p); return `<div class="pl"><span>${pn(p)}</span><span class="tr"><i style="width:${x ?? 0}%"></i></span><b>${x == null ? na() : nf(x)}</b></div>` }).join('')}</div></div>
<div class="g2"><div><h2>${L('Total assets', 'Total aset')}</h2>${cols(b.ta, tn)}</div><div><h2>${L('Net profit', 'Laba bersih')}</h2>${cols(b.ni, tn)}<p class="note">${L('The last bar covers the twelve months to September 2026.', 'Batang terakhir mencakup dua belas bulan sampai September 2026.')}</p></div></div>
${H}<h2>${L('Every ratio, every year', 'Semua rasio, semua tahun')}</h2><div class="scroll" tabindex="0"><table class="led yr"><thead><tr><th class="l">${L('Ratio', 'Rasio')}</th>${YR().map(y => `<th>${y}</th>`).join('')}</tr></thead>${grp.map(g => `<tbody><tr class="gp"><th class="l" colspan="7"><a href="#${g}">${en(g)}</a></th></tr>${Object.values(M).filter(m => m.g === g && !m.flat).map(m => `<tr><th scope="row" class="l">${nm(m.k)}</th>${YR().map((_, j) => `<td>${m.u(m.get(b, j))}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table></div>
<h2>${L('Balance sheet and income, common size', 'Neraca dan laba rugi, common size')}</h2>${['a', 'l', 'i'].map(v => `<h3>${{ a: L('Where the money sits, share of assets', 'Penempatan dana, porsi terhadap aset'), l: L('Where the money comes from, share of assets', 'Sumber dana, porsi terhadap aset'), i: L('Where income goes, share of operating income', 'Ke mana pendapatan pergi, porsi terhadap pendapatan operasional') }[v]}</h3>${lgd(v)}${YR().map((y, j) => stack(`<b>${y}</b>`, share(b, v, j), v)).join('')}`).join('')}
<p><a class="btn" data-act="addcmp" data-v="${b.c}" href="#compare">${L('Compare this bank', 'Bandingkan bank ini')}</a></p>${b.st === 'unlisted' ? '' : `<p><a href="https://patriotsnark.github.io/idxmetrics/saham/${b.c.toLowerCase()}/">${L(`Valuation and fair value of ${b.c} shares on IDXMetrics`, `Valuasi dan nilai wajar saham ${b.c} di IDXMetrics`)}</a></p>`}</section>`;
  },
  explore(g) {
    if (g === 'common-size') return pages.common();
    const ms = Object.values(M).filter(m => m.g === g), k = S.metric[g] && M[S.metric[g]] ? S.metric[g] : ms[0].k, m = M[k], i = m.flat ? NOW : S.yr, l = filt().filter(b => g !== 'market' || b.sk);
    const ok = l.filter(b => m.get(b, i) != null && isFinite(m.get(b, i)) && !(k === 'pe' && m.get(b, i) < 0)), s = ok.sort((a, b) => (m.d < 0 ? 1 : -1) * (m.get(a, i) - m.get(b, i))), f = s[0], z = s[s.length - 1];
    const find = f ? (m.band || !m.d ? L(`${nm(k)} runs from ${plain(m.u(m.get(z, i)))} at ${z.s} to ${plain(m.u(m.get(f, i)))} at ${f.s}.`, `${nm(k)} terentang dari ${plain(m.u(m.get(z, i)))} di ${z.s} sampai ${plain(m.u(m.get(f, i)))} di ${f.s}.`) : L(`${f.s} leads on ${nm(k)} at ${plain(m.u(m.get(f, i)))}. ${z.s} trails at ${plain(m.u(m.get(z, i)))}.`, `${f.s} terdepan di ${nm(k)} dengan ${plain(m.u(m.get(f, i)))}. ${z.s} paling belakang dengan ${plain(m.u(m.get(z, i)))}.`)) : '';
    const med = (kb, j) => { const v = B.filter(b => b.k === kb).map(b => m.get(b, j)).filter(x => x != null && isFinite(x)).sort((a, b) => a - b); return v.length > 1 ? (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2 : null };
    const yrs = YR();
    return head(en(g), find, art(g)) + `<section class="in sec">${filters()}${chips('metric', ms.map(x => [x.k, nm(x.k)]), k)}${m.flat ? '' : chips('yr', yrs.map((y, j) => [j, y]), S.yr)}
<div class="g2 wide"><div><h2>${nm(k)}${m.flat ? '' : ', ' + yrs[i]}</h2><p class="lead">${hp(k)}</p>${l.length ? bars(l, k, i) : none()}</div><div class="stick">${m.flat ? '' : `<h2>${L('Median by size class', 'Median per kelompok modal')}</h2><p class="lead">${L('Whether big banks really do better, year by year.', 'Apakah bank besar memang lebih baik, tahun demi tahun.')}</p>${line('md', [4, 3, 2, 1].map(q => ({ n: KB(q), v: yrs.map((_, j) => med(q, j)) })), yrs, m.u, { a: nm(k), ax: x => nf(x, Math.abs(x) < 10 ? 1 : 0) })}`}
<h2>${L('What the other ratios say', 'Kata rasio lainnya')}</h2><dl class="gl">${ms.filter(x => x.k !== k).map(x => `<dt>${nm(x.k)}</dt><dd>${hp(x.k)}</dd>`).join('')}</dl></div></div>
<h2>${L('Side by side', 'Berdampingan')}${', ' + yrs[S.yr]}</h2>${l.length ? table(g, l, [cBank(), ...ms.map(x => cMet(x.k, x.flat ? NOW : S.yr))], [k, m.d < 0 ? 1 : -1]) : none()}
<nav class="nx" aria-label="${L('More ratio families', 'Kelompok rasio lain')}">${EXP.filter(e => e[0] !== g).map(([e]) => `<a href="#${e}">${en(e)}</a>`).join('')}</nav></section>`;
  },
  common() {
    const v = S.csv, l = [...filt()].sort((a, b) => at(b.ta, NOW) - at(a.ta, NOW)), yrs = YR();
    return head(en('common-size'), L('Strip out size and a bank\'s character shows. Every bar below adds up to 100 percent, so a giant and a minnow can sit on the same line.', 'Hilangkan faktor ukuran, karakter bank langsung terlihat. Setiap batang berjumlah 100 persen, jadi bank raksasa dan bank kecil bisa dibandingkan sejajar.'), art('common-size')) + `<section class="in sec">${filters()}${chips('csv', [['a', L('Assets', 'Aset')], ['l', L('Funding', 'Pendanaan')], ['i', L('Income', 'Pendapatan')]], v)}${chips('yr', yrs.map((y, j) => [j, y]), S.yr)}<h2>${{ a: L('Where the money sits', 'Di mana uangnya ditempatkan'), l: L('Where the money comes from', 'Dari mana uangnya datang'), i: L('Where each Rp100 of income goes', 'Ke mana setiap Rp100 pendapatan pergi') }[v]}, ${yrs[S.yr]}</h2>${lgd(v)}<div class="srs">${l.map(b => stack(bk(b), share(b, v, S.yr), v)).join('') || none()}</div><p class="note">${v === 'i' ? L('Banks that spent more than they earned are written out as numbers.', 'Bank yang bebannya melebihi pendapatan ditulis dalam angka.') : L('Largest bank first.', 'Diurutkan dari aset terbesar.')}</p><nav class="nx">${EXP.filter(e => e[0] !== 'common-size').map(([e]) => `<a href="#${e}">${en(e)}</a>`).join('')}</nav></section>`;
  },
  compare() {
    const c = S.cmp.map(x => by[x]).filter(Boolean), m = M[S.cmpM], yrs = YR(), pick = [0, 1, 2, 3].map(i => `<label class="sel"><span>${L('Bank', 'Bank')} ${i + 1}</span><select id="cmp${i}" data-chg="cmp" data-i="${i}"><option value="">${L('None', 'Kosong')}</option>${[...B].sort((a, b) => a.s.localeCompare(b.s)).map(b => `<option value="${b.c}"${S.cmp[i] === b.c ? ' selected' : ''}>${esc(b.s)}</option>`).join('')}</select></label>`).join('');
    const ln = (t, f, cells) => `<tr><th scope="row" class="l">${t}</th>${cells}</tr>`;
    const cell = (k) => { const v = c.map(b => M[k].get(b, NOW)), ok = v.filter(x => x != null && isFinite(x) && !(k === 'pe' && x < 0)), w = M[k].d && ok.length > 1 ? (M[k].d > 0 ? Math.max(...ok) : Math.min(...ok)) : null; return c.map((b, i) => `<td${w != null && v[i] === w ? ' class="win"' : ''}>${M[k].u(v[i])}</td>`).join('') };
    return head(L('Compare banks', 'Bandingkan bank'), L('Pick up to four. The best figure in each row is marked in red.', 'Pilih sampai empat bank. Angka terbaik di tiap baris ditandai merah.')) + `<section class="in sec"><div class="pick">${pick}</div>${c.length ? `<h2>${nm(S.cmpM)}</h2><label class="sel"><span>${L('Ratio to plot', 'Rasio yang digambar')}</span><select id="cmpm" data-chg="cmpM">${EXP.filter(e => e[0] !== 'common-size').map(([g]) => `<optgroup label="${en(g)}">${Object.values(M).filter(x => x.g === g && !x.flat).map(x => `<option value="${x.k}"${x.k === S.cmpM ? ' selected' : ''}>${nm(x.k)}</option>`).join('')}</optgroup>`).join('')}</select></label>${line('cp', c.map(b => ({ n: b.s, v: yrs.map((_, j) => m.get(b, j)) })), yrs, m.u, { a: nm(S.cmpM), ax: x => nf(x, Math.abs(x) < 10 ? 1 : 0) })}<p class="note">${hp(S.cmpM)}</p>
<div class="scroll" tabindex="0"><table class="led cmp"><thead><tr><th class="l">${L('September 2026', 'September 2026')}</th>${c.map(b => `<th>${bk(b)}</th>`).join('')}</tr></thead><tbody>${ln(L('Fundamental score', 'Skor fundamental'), 0, (() => { const v = c.map(b => score(b)), w = Math.max(...v); return v.map(x => `<td${x === w && c.length > 1 ? ' class="win"' : ''}>${nf(x)}</td>`).join('') })())}${ln(L('Founded', 'Berdiri'), 0, c.map(b => `<td>${b.f}</td>`).join(''))}${ln(L('Total assets', 'Total aset'), 0, c.map(b => `<td>${tn(at(b.ta, NOW))}</td>`).join(''))}${ln(L('Net profit, 12 months', 'Laba bersih, 12 bulan'), 0, c.map(b => `<td>${tn(at(b.ni, NOW))}</td>`).join(''))}</tbody>${EXP.filter(e => e[0] !== 'common-size').map(([g]) => `<tbody><tr class="gp"><th class="l" colspan="${c.length + 1}">${en(g)}</th></tr>${Object.values(M).filter(x => x.g === g).map(x => ln(nm(x.k), 0, cell(x.k))).join('')}</tbody>`).join('')}</table></div>` : `<p class="empty">${L('Choose a bank to begin.', 'Pilih bank untuk mulai.')}</p>`}</section>`;
  },
  stocks() {
    const l = filt().filter(b => b.sk), c = S.stk.map(x => by[x]).filter(b => b && b.sk), n = S.rng;
    const hs = c.map(b => b.sk.h.slice(-n - 1)), len = Math.max(...hs.map(h => h.length), 1), ref = hs.find(h => h.length === len) || [];
    const ser = c.map((b, i) => { const h = hs[i], o = len - h.length, a = h[0] && h[0][2]; return { n: b.c, v: Array.from({ length: len }, (_, j) => j < o ? null : h[j - o][2] / a * 100) } });
    const up = l.filter(b => ret(b, 12) > 0).length, r = l.filter(b => b.st === 'listed').sort((a, b) => ret(b, 12) - ret(a, 12)).filter(b => ret(b, 12) != null);
    const rt = (k, m, t) => ({ k, t, v: b => ret(b, m), f: b => sg(ret(b, m)) });
    return head(L('Share prices', 'Harga saham'), r.length ? L(`${up} of ${l.length} bank shares made money over the past year, dividends included. ${r[0].s} did best at ${plain(sg(ret(r[0], 12)))}.`, `${up} dari ${l.length} saham bank menghasilkan untung setahun terakhir, sudah termasuk dividen. ${r[0].s} terbaik dengan ${plain(sg(ret(r[0], 12)))}.`) : '', art('market')) + `<section class="in sec"><p class="pxn"><b>${L('Prices as of', 'Harga per')} ${esc(pxTime())}</b> ${L('from', 'dari')} <a href="https://finance.yahoo.com/quote/BBCA.JK/" rel="noopener">Yahoo Finance</a>. ${L('Prices are updated every trading day at 09:10 and 16:10 WIB.', 'Harga diperbarui setiap hari bursa pukul 09.10 dan 16.10 WIB.')}</p>${filters()}${l.length ? table('stk', l, [cBank(), { k: 'px', t: L('Price', 'Harga'), v: price, f: b => 'Rp' + nf(price(b)) + (b.st === 'suspended' ? `<small>${L('suspended', 'disuspensi')}</small>` : '') }, { k: 'd', t: L('Day', 'Hari ini'), v: dayc, f: b => sg(dayc(b), 2) }, rt('m1', 1, L('1 month', '1 bulan')), rt('m6', 6, L('6 months', '6 bulan')), rt('m12', 12, L('1 year', '1 tahun')), rt('m36', 36, L('3 years', '3 tahun')), rt('m60', 60, L('5 years', '5 tahun')), { k: 'mc', t: L('Market value', 'Kapitalisasi'), v: b => price(b) * b.sk.sh, f: b => tn(price(b) * b.sk.sh / 1000) }, cMet('pe'), cMet('pb'), cMet('dy'), cMet('vol')], ['mc', -1]) : none()}
<p class="note">${L('Returns include dividends and run from month-end closes.', 'Return sudah termasuk dividen dan dihitung dari penutupan akhir bulan.')}</p><h2>${L('Rp100 invested', 'Kalau investasi Rp100')}</h2><div class="pick">${[0, 1, 2, 3].map(i => `<label class="sel"><span>${L('Share', 'Saham')} ${i + 1}</span><select id="stk${i}" data-chg="stk" data-i="${i}"><option value="">${L('None', 'Kosong')}</option>${B.filter(b => b.sk).sort((a, b) => a.c.localeCompare(b.c)).map(b => `<option value="${b.c}"${S.stk[i] === b.c ? ' selected' : ''}>${b.c} ${esc(b.s)}</option>`).join('')}</select></label>`).join('')}</div>${chips('rng', [[12, L('1 year', '1 tahun')], [36, L('3 years', '3 tahun')], [60, L('5 years', '5 tahun')]], n)}${c.length ? line('ix', ser, ref.map(h => mon(h[0])), x => 'Rp' + nf(x, 0), { h: 320, a: L('Growth of Rp100 with dividends', 'Pertumbuhan Rp100 dengan dividen') }) : ''}</section>`;
  },
  scores() {
    const a = S.basis, l = rank(a === 'all' ? B.filter(listed) : B, b => score(b, a)), ch = Object.keys(W0).some(k => W0[k] !== S.W[k]);
    return head(L('Scores', 'Skor'), L('Eight pillars, 0 to 100 each. Banks with a live share price get all eight. Banks without one are judged on seven, so nobody is punished for not being listed.', 'Delapan pilar, masing-masing 0 sampai 100. Bank dengan harga saham aktif dinilai di delapan pilar. Bank tanpa harga saham dinilai di tujuh pilar, jadi tidak ada yang dirugikan karena tidak tercatat.')) + `<section class="in sec">${chips('basis', [['fund', L(`All ${B.length} banks, fundamentals only`, `Semua ${B.length} bank, fundamental saja`)], ['all', L('Listed banks, market included', 'Bank tercatat, termasuk pasar')]], a)}<div class="g2 scw"><div><p class="lgn">${Object.keys(PIL).filter(p => a === 'all' || p !== 'market').map(p => pn(p)).join(', ')}. <span>${L('Small bars run in that order.', 'Batang kecil berurutan seperti itu.')}</span></p>${scoreRows(l, a)}</div><aside><h2>${L('Your weights', 'Bobot versi kamu')}</h2><p class="lead">${L('Care more about dividends than growth? Move the sliders and every score on the site follows.', 'Lebih peduli dividen daripada pertumbuhan? Geser saja, semua skor di situs ini ikut berubah.')}</p>${Object.keys(PIL).map(p => `<label class="sl"><span>${pn(p)}</span><output>${S.W[p]}</output><input type="range" id="w-${p}" data-w="${p}" min="0" max="40" value="${S.W[p]}"></label>`).join('')}${ch ? `<button type="button" class="btn" data-act="resetw">${L('Reset to default', 'Kembalikan ke awal')}</button>` : ''}<p class="note">${L('Weights stay in this browser tab only.', 'Bobot hanya berlaku di tab ini.')}</p><h2>${L('Reading a score', 'Cara membaca skor')}</h2><table class="kv"><tbody>${[[75, 100], [60, 74], [45, 59], [30, 44], [0, 29]].map(([x, y]) => `<tr><th>${x} ${L('to', 'sampai')} ${y}</th><td>${band(x)}</td></tr>`).join('')}</tbody></table><p><a href="#method">${L('How each number becomes points', 'Bagaimana angka jadi poin')}</a></p></aside></div></section>`;
  },
  method() {
    const f = (k, x) => plain(M[k].u(x)).replace(/([.,]0+)(?=%|x|$)/, '');
    return head(L('Method and sources', 'Metode dan sumber'), L('No black box. Every ratio is scored on a straight line between a weak mark and a strong mark, then averaged by weight.', 'Tidak ada kotak hitam. Setiap rasio dinilai pada garis lurus antara titik lemah dan titik kuat, lalu dirata-rata sesuai bobot.')) + `<section class="in sec"><div class="g2"><div><h2>${L('From ratio to points', 'Dari rasio ke poin')}</h2><div class="scroll"><table class="led"><thead><tr><th class="l">${L('Ratio', 'Rasio')}</th><th>${L('Share of pillar', 'Porsi pilar')}</th><th>0 ${L('points', 'poin')}</th><th>100 ${L('points', 'poin')}</th></tr></thead>${Object.keys(PIL).map(p => `<tbody><tr class="gp"><th class="l">${pn(p)}</th><td colspan="3">${L('weight', 'bobot')} ${W0[p]}%${p === 'market' ? '' : ', ' + L('unlisted', 'tidak tercatat') + ' ' + nf(W0[p] / .87, 1) + '%'}</td></tr>${Object.values(M).filter(m => m.p === p).map(m => `<tr><th class="l">${nm(m.k)}</th><td>${nf(m.w * 100)}%</td><td>${m.band ? `${m.lim[0]}% / ${m.lim[1]}%` : f(m.k, m.log ? Math.exp(m.a[0]) : m.a[0])}</td><td>${m.band ? `${m.band[0]}% ${L('to', 'sampai')} ${m.band[1]}%` : f(m.k, m.log ? Math.exp(m.a[1]) : m.a[1])}</td></tr>`).join('')}</tbody>`).join('')}</table></div>
<h2>${L('Banks without a share price', 'Bank tanpa harga saham')}</h2><p>${L('Valuation, dividend and return cannot be measured without a traded share. Giving zero would be unfair and guessing would be worse. So the 13 percent market weight is removed and the other seven pillars are scaled up in proportion. On the main ranking every bank, listed or not, is compared on those same seven pillars.', 'Valuasi, dividen dan return tidak bisa diukur tanpa saham yang diperdagangkan. Memberi nol tidak adil, menebak lebih buruk lagi. Karena itu bobot pasar 13 persen dihapus dan tujuh pilar lain dinaikkan secara proporsional. Di peringkat utama, semua bank dibandingkan pada tujuh pilar yang sama.')}</p><p>${L('A missing ratio is skipped, and its weight moves to the rest of the pillar. A pillar with less than half its weight available is left blank.', 'Rasio yang tidak tersedia dilewati dan bobotnya pindah ke rasio lain dalam pilar itu. Pilar dengan data kurang dari separuh bobot dikosongkan.')}</p></div>
<div><h2>${L('Sources', 'Sumber')}</h2><dl class="gl"><dt>${L('CAR, NPL, ROA, ROE, NIM, BOPO, CIR, LDR, KKR, CASA', 'KPMM, NPL, ROA, ROE, NIM, BOPO, CIR, LDR, KKR, CASA')}</dt><dd>${L('Quarterly publication reports filed with OJK, bank-only basis, December 2021 to September 2026.', 'Laporan publikasi triwulanan di OJK, basis bank saja, Desember 2021 sampai September 2026.')} <a href="https://cfs.ojk.go.id/cfs/" rel="noopener">cfs.ojk.go.id</a></dd><dt>${L('Balance sheet and profit of listed banks', 'Neraca dan laba bank tercatat')}</dt><dd>${L('Consolidated accounts via', 'Laporan konsolidasi melalui')} <a href="https://stockanalysis.com/list/indonesia-stock-exchange/" rel="noopener">stockanalysis.com</a></dd><dt>${L('Balance sheet and profit of unlisted banks', 'Neraca dan laba bank tidak tercatat')}</dt><dd>${L('OJK publication reports.', 'Laporan publikasi OJK.')}</dd><dt>${L('Share prices', 'Harga saham')}</dt><dd>${L('Latest price from', 'Harga terakhir dari')} <a href="https://finance.yahoo.com/quote/BBCA.JK/" rel="noopener">Yahoo Finance</a>${L(', updated every trading day at 09:10 and 16:10 WIB, with monthly history from the same source.', ', diperbarui setiap hari bursa pukul 09.10 dan 16.10 WIB, dengan riwayat bulanan dari sumber yang sama.')}</dd><dt>${L('Bank logos', 'Logo bank')}</dt><dd>${L('Each logo is the trademark of its bank and is shown only to identify it. Files from idn-finlogos by Hafidz Noor Fauzi (CC BY-NC 4.0, trimmed and resized). Bank Jago, KB Bank and OCBC from Wikimedia Commons.', 'Setiap logo adalah merek milik bank yang bersangkutan dan hanya dipakai sebagai penanda. Berkas dari idn-finlogos oleh Hafidz Noor Fauzi (CC BY-NC 4.0, dipangkas dan diubah ukurannya). Bank Jago, KB Bank, dan OCBC dari Wikimedia Commons.')} <a href="https://github.com/hafidznoor/idn-finlogos" rel="noopener">idn-finlogos</a>, <a href="https://creativecommons.org/licenses/by-nc/4.0/" rel="noopener">CC BY-NC 4.0</a>, <a href="https://commons.wikimedia.org/" rel="noopener">Wikimedia Commons</a></dd></dl>
<h2>${L('KBMI in one glance', 'KBMI sekilas')}</h2><table class="kv"><tbody><tr><th>KBMI 4</th><td>${L('core capital above Rp70tn', 'modal inti di atas Rp70 T')}</td></tr><tr><th>KBMI 3</th><td>${L('above Rp14tn to Rp70tn', 'di atas Rp14 T sampai Rp70 T')}</td></tr><tr><th>KBMI 2</th><td>${L('above Rp6tn to Rp14tn', 'di atas Rp6 T sampai Rp14 T')}</td></tr><tr><th>KBMI 1</th><td>${L('up to Rp6tn', 'sampai Rp6 T')}</td></tr></tbody></table><p class="note">${META.kn ? L(META.kn[0], META.kn[1]) : ''}</p>
<h2>${L('Read with care', 'Baca dengan hati-hati')}</h2><ul>${META.care.map(x => `<li>${L(x[0], x[1])}</li>`).join('')}</ul></div></div><h2>${L('Glossary', 'Glosarium')}</h2><dl class="gl dbl">${Object.values(M).map(m => `<dt>${nm(m.k)}</dt><dd>${hp(m.k)}</dd>`).join('')}</dl></section>`;
  }
};
const mon = ym => { const [y, m] = ym.split('-'); return L('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', 'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des').split(' ')[+m - 1] + ' ' + y.slice(2) };
const dir = l => l.length ? table('dir', l, [cBank(), { k: 'f', t: L('Founded', 'Berdiri'), v: b => b.f, f: b => b.f }, { k: 'ow', t: L('Main shareholder', 'Pemegang saham utama'), l: 1, v: b => { const n = b.own[0][0]; return typeof n === 'string' ? n : L(n[0], n[1]) }, f: b => { const [n, p] = b.own[0]; return `<span class="ownr">${esc(typeof n === 'string' ? n : L(n[0], n[1]))}${p == null ? '' : ' ' + pc(p, 1)}</span>` } }, { k: 'ta', t: L('Total assets', 'Total aset'), v: b => at(b.ta, NOW), f: b => tn(at(b.ta, NOW)) }, { k: 'inc', t: L('Operating income', 'Pendapatan operasional'), v: b => inc(b, NOW), f: b => tn(inc(b, NOW)) }, { k: 'ni', t: L('Net profit', 'Laba bersih'), v: b => at(b.ni, NOW), f: b => tn(at(b.ni, NOW)) }, { k: 'st', t: L('Status', 'Status'), l: 1, v: stt, f: stt }, { k: 'sc', t: L('Fundamental score', 'Skor fundamental'), v: b => score(b), f: b => `<b>${nf(score(b))}</b>` }], ['ta', -1]) + `<p class="note">${L('Income and profit cover the twelve months to September 2026.', 'Pendapatan dan laba mencakup dua belas bulan sampai September 2026.')}</p>` : none();

/* page titles and descriptions, for the browser tab and for search results */
const about = (p, a) => {
  const n = B.length, x = {
    home: ['', L(`Compare ${n} Indonesian banks on profitability, liquidity, efficiency, capital, asset quality and share performance. Free, in English and Indonesian.`, `Bandingkan kinerja ${n} bank di Indonesia: ROA, ROE, NIM, NPL, CAR, BOPO, skor kesehatan keuangan dan harga saham. Gratis dan diperbarui setiap hari bursa.`)],
    banks: [L(`List of ${n} banks in Indonesia by assets`, `Daftar ${n} bank di Indonesia berdasarkan aset`), L('KBMI 1 to 4 banks with their assets, income, net profit, owners and fundamental score.', 'Daftar bank KBMI 1 sampai 4 beserta total aset, pendapatan, laba bersih, pemegang saham dan skor fundamental.')],
    compare: [L('Compare Indonesian banks side by side', 'Bandingkan bank di Indonesia'), L('Put up to four Indonesian banks side by side on every ratio from 2021 to September 2026.', 'Bandingkan sampai empat bank di Indonesia untuk setiap rasio keuangan dari 2021 sampai September 2026.')],
    stocks: [L('Indonesian bank shares: price, return and valuation', 'Saham bank di Indonesia: harga, return dan valuasi'), L('Share prices, returns, P/E, P/B and dividends of banks listed on the Indonesia Stock Exchange.', 'Harga saham, return, PER, PBV dan dividen bank yang tercatat di Bursa Efek Indonesia.')],
    scores: [L('Indonesian bank ranking by financial strength', 'Peringkat bank di Indonesia berdasarkan kinerja keuangan'), L(`${n} Indonesian banks ranked on profitability, asset quality, capital, liquidity, efficiency, growth and stability.`, `Peringkat ${n} bank di Indonesia dari profitabilitas, kualitas aset, modal, likuiditas, efisiensi, pertumbuhan dan stabilitas.`)],
    method: [L('How bank scores are calculated', 'Cara menghitung skor bank'), L('The ratios, weights, thresholds and data sources behind every PatriotSnark bank score.', 'Rasio, bobot, batas nilai dan sumber data di balik setiap skor bank PatriotSnark.')],
    contact: [L('Contact Us', 'Kontak Kami'), L('Send questions, data corrections, or suggestions to Patriot Snark.', 'Kirim pertanyaan, koreksi data, kritik, atau saran ke Patriot Snark.')]
  };
  let t, d;
  if (p === 'bank' && by[a]) {
    const b = by[a], v = k => { const y = M[k].get(b, NOW); return y == null || !isFinite(y) ? null : `${k === 'npln' ? 'NPL net' : k === 'nplg' ? L('gross NPL', 'NPL gross') : k.toUpperCase()} ${plain(M[k].u(y))}` }, own = b.n.includes(b.s.replace(/^Bank /, '')), tick = b.st === 'unlisted' ? '' : b.c, full = own ? b.n + (tick ? ` (${tick})` : '') : `${b.s} (${b.n}${tick ? ', ' + tick : ''})`;
    t = L(`${full}: ROA, NPL, CAR, BOPO and score`, `Kinerja ${full}: ROA, NPL, CAR, BOPO dan skor`);
    d = L(`${b.n} as of September 2026: assets of `, `Kinerja keuangan ${b.n} per September 2026: total aset `) + names([plain(tn(at(b.ta, NOW))), ...['roa', 'roe', 'nim', 'nplg', 'car', 'bopo', 'ldr'].map(v), L(`score ${nf(headline(b))} out of 100`, `skor ${nf(headline(b))} dari 100`)].filter(Boolean)) + '.';
  } else if (p === 'explore') {
    const ks = Object.values(M).filter(m => m.g === a).map(m => plain(nm(m.k)));
    t = a === 'common-size' ? L('Common-size accounts of Indonesian banks', 'Laporan keuangan common size bank di Indonesia') : L(`${en(a)} of Indonesian banks compared`, `${en(a)} bank di Indonesia`);
    d = ks.length ? L(`${n} Indonesian banks compared on ${names(ks)}, 2021 to September 2026.`, `Perbandingan ${n} bank di Indonesia untuk ${names(ks)}, dari 2021 sampai September 2026.`) : L(`Balance sheets and income of ${n} Indonesian banks as percentages, 2021 to September 2026.`, `Neraca dan laba rugi ${n} bank di Indonesia dalam persentase, dari 2021 sampai September 2026.`);
  } else [t, d] = x[p] || x.home;
  return [t ? t + ' | PatriotSnark' : L(`PatriotSnark: ${n} Indonesian banks compared`, `PatriotSnark: perbandingan ${n} bank di Indonesia`), d];
};

/* ---------- router ---------- */
const main = $('#main');
const route = () => { const h = here(); if (!h) return ['home']; if (h.startsWith('bank-')) return ['bank', h.slice(5).toUpperCase()]; if (EXP.some(e => e[0] === h)) return ['explore', h]; return pages[h] && !['bank', 'explore', 'common'].includes(h) ? [h] : ['home'] };
let lastKey = '';
const render = (keep) => {
  if (!B.length) return;
  if (PATHS) { /* id/ addresses are always Indonesian; old # links move to their page */
    const h = here() || 'home', x = parse(location), old = location.hash.length > 1; if (x && x.id) lang = 'id';
    if (addr(h) !== location.href.split(/[?#]/)[0] || old) history.replaceState(0, '', addr(h));
  }
  fixLinks(); render.at = location.href; const [p, a] = route(), key = p + (a || ''), fid = document.activeElement && document.activeElement.id, sx = $$('.scroll,.skyw', main).map(e => e.scrollLeft); charts = [];
  main.innerHTML = pages[p](a); document.documentElement.lang = lang; document.title = about(p, a)[0];
  $$('[data-en]').forEach(e => { e.textContent = e.dataset[lang] }); $$('[data-lang]').forEach(e => e.setAttribute('aria-pressed', e.dataset.lang === lang));
  $$('#nav a').forEach(e => { const on = (e.dataset.k ||= e.getAttribute('href').slice(1)) === (p === 'explore' ? a : p === 'bank' ? 'banks' : p); on ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current') });
  $('#exp').classList.toggle('on', p === 'explore'); 
  if (p === 'contact') { if (key !== lastKey && S.sent !== 'busy') { S.sent = ''; S.err = {} } drawC() }
  drawAll();
  if (key !== lastKey && !keep) { $('#exp').open = false; $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); window.scrollTo(0, 0); if (p === 'home') { const s = $('.skyw'); s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2 } }
  else { $$('.scroll,.skyw', main).forEach((e, i) => { if (sx[i] != null) e.scrollLeft = sx[i] }); if (fid) { const f = document.getElementById(fid); f && f.focus({ preventScroll: true }) } }
  lastKey = key;
};
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawAll, 120) }); 
for (const t of ['popstate', 'hashchange']) addEventListener(t, () => { if (render.at !== location.href) render() });
new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(relink))).observe(document.body, { childList: true, subtree: true });

/* ---------- actions ---------- */
const num = s => { s = String(s).trim().replace(/%$/, ''); if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); else s = s.replace(',', '.'); return s === '' ? NaN : Number(s) };
document.addEventListener('click', async e => {
  const x = e.target.closest('[data-act],[data-lang],#burger'); const d = $('#exp'); if (d.open && !e.target.closest('#exp')) d.open = false; if (!x) return;
  if (x.id === 'burger') { const o = $('#nav').classList.toggle('open'); x.setAttribute('aria-expanded', o); return }
  if (x.dataset.lang) { const h = here() || 'home'; lang = x.dataset.lang; store.set('lang', lang); if (PATHS) { history.replaceState(0, '', addr(h)) } render(1); return }
  const v = x.dataset.v, a = x.dataset.act;
  if (a === 'kb') S.kb = +v; else if (a === 'metric') S.metric[route()[1]] = v; else if (a === 'yr') S.yr = +v; else if (a === 'csv') S.csv = v; else if (a === 'basis') S.basis = v; else if (a === 'rng') S.rng = +v; else if (a === 'resetw') S.W = { ...W0 };
  else if (a === 'sort') { const t = x.dataset.t, cur = $(`#t-${t} [aria-sort]:not([aria-sort=none]) button`), was = cur && cur.dataset.v === v ? cur.closest('th').getAttribute('aria-sort') : null; S.sort[t] = [v, was ? (was === 'ascending' ? -1 : 1) : (v === 'n' || v === 'ow' || v === 'st' ? 1 : -1)] }
  else if (a === 'addcmp') { if (!S.cmp.includes(v)) S.cmp = [v, ...S.cmp].filter(Boolean).slice(0, 4); return }
  const foc = [a, v, x.dataset.t]; render(1); const again = $$(`[data-act="${foc[0]}"]`).find(n => n.dataset.v === foc[1] && n.dataset.t === foc[2]); again && again.focus({ preventScroll: true });
});
/* links between pages load without a full refresh */
const fixLinks = () => { for (const a of $$('header a, footer a')) if (a.dataset.k) a.setAttribute('href', addr(a.dataset.k)) };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!PATHS || !a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.getAttribute('target')) return;
  const u = new URL(a.getAttribute('href'), document.baseURI); if (u.hash || !parse(u)) return;
  e.preventDefault(); if (u.href !== location.href) history.pushState(0, '', u.href); render();
});
document.addEventListener('change', e => { const k = e.target.dataset.chg; if (!k) return; if (k === 'own') S.own = e.target.value; else if (k === 'cmpM') S.cmpM = e.target.value; else if (k === 'cmp' || k === 'stk') { const i = +e.target.dataset.i, v = e.target.value, j = v ? S[k].indexOf(v) : -1; if (j >= 0 && j !== i) S[k][j] = S[k][i]; S[k][i] = v } render(1) });
document.addEventListener('submit', e => { if (e.target.id === 'cf') { e.preventDefault(); sendC() } });
document.addEventListener('input', e => { const t = e.target; if (t.dataset.msg) S.msg[t.dataset.msg] = t.value; else if (t.id === 'q') { S.q = t.value; const q = t.value.toLowerCase(); $('#dir').innerHTML = dir(filt().filter(b => (b.n + b.s + b.c).toLowerCase().includes(q))); } else if (t.dataset.w) { S.W[t.dataset.w] = +t.value; t.previousElementSibling.textContent = t.value; clearTimeout(rz); rz = setTimeout(() => render(1), 160) } });
addEventListener('keydown', e => { if (e.key === 'Escape') { $('#exp').open = false; $('#nav').classList.remove('open') } });

/* ---------- prices ---------- */
const CFG = { feed: 'prices.json', pollSeconds: 60, ...(window.PS_CONFIG || {}) };
const base = {}; // month-end closes, before today's price is laid on top
const ymNow = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit' }).format(new Date(t * 1000)).slice(0, 7);
const lay = () => B.forEach(b => { // today's price is the last point of every chart and return
  if (!b.sk) return; const h = (base[b.c] || b.sk.h).map(r => [...r]), r = live && live.rows[b.c], p = r && Number(r.p);
  if (p > 0 && Number(r.t)) { const m = ymNow(Number(r.t)), z = h[h.length - 1]; if (z[0] === m) { z[1] = p; z[2] = p } else if (m > z[0]) h.push([m, p, p]) }
  b.sk.h = h.slice(-61);
});
const getJson = async u => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json() };
const usable = j => j && j.rows && Object.values(j.rows).some(r => Number(r.p) > 0);
let busy = false;
const poll = async () => {
  if (busy || document.hidden) return; busy = true;
  try {
    let j = null; try { j = await getJson(CFG.feed) } catch { }
    if (!usable(j) && CFG.feed !== 'prices.json') { try { j = await getJson('prices.json') } catch { } }
    if (usable(j) && (!live || JSON.stringify(j.rows) !== JSON.stringify(live.rows))) {
      live = { ...j, rows: { ...(live ? live.rows : {}), ...j.rows } }; lay();
      const e = document.activeElement, typing = e && (/^(TEXTAREA|SELECT)$/.test(e.tagName) || (e.tagName === 'INPUT' && e.type !== 'range')); if (!typing) render(1);
    }
  } finally { busy = false }
};

/* ---------- boot ---------- */
const setData = d => { B = d.filter(x => x.c); META = d.find(x => x.meta); B.forEach(b => { by[b.c] = b; if (b.sk) base[b.c] = b.sk.h }) };
const start = async () => {
  const d = window.PS_DATA; if (!d) { main.innerHTML = `<section class="in sec"><p class="warn">${L('The bank data did not load. Refresh the page to try again.', 'Data bank gagal dimuat. Segarkan halaman untuk mencoba lagi.')}</p></section>`; return }
  setData(d); $$('header a, footer a').forEach(e => { if (e.getAttribute('href')[0] === '#') e.dataset.k = e.getAttribute('href').slice(1) || 'home' }); render();
  const [h, l] = await Promise.all([getJson('history.json').catch(() => null), getJson('logos/index.json').catch(() => null)]);
  if (h) for (const c in h) if (by[c] && by[c].sk && Array.isArray(h[c]) && h[c].length > 1) base[c] = h[c];
  if (l) for (const c in l) if (by[c] && /^[\w-]+\.(png|svg|webp|jpe?g)$/i.test(l[c])) logos[c] = 'logos/' + l[c];
  lay(); await poll(); render(1);
  setInterval(poll, Math.max(30, CFG.pollSeconds) * 1000); document.addEventListener('visibilitychange', poll);
};
start(); /* start */
}
