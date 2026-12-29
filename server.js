// Adopt Me + Murder Mystery 2 + Steal a Brainrot price lists from Eldorado.gg Items page (Recommended order): "name price".
// One file, Node 18+, no packages.
const http = require('http');
const PORT = process.env.PORT || 3000;
const PRODUCTS = 'https://www.eldorado.gg/api/v2/item-management/products';
const HEADERS = { accept: 'application/json', 'user-agent': 'Mozilla/5.0 adoptme-price-list' };
const cache = new Map();

// ---- One paced line for every Eldorado request, so it does not answer "429 too many requests" ----
const GAP = 400;      // ms between requests. Raise it if 429 errors come back.
const TRIES = 5;      // how many times to ask again after a 429
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nextAt = 0;       // earliest time the next request may start
async function eldo(url) {
  for (let n = 1; ; n++) {
    for (;;) {
      const now = Date.now();
      if (now >= nextAt) { nextAt = now + GAP; break; }
      await sleep(nextAt - now);
    }
    const r = await fetch(url, { headers: HEADERS });
    if (r.status !== 429 || n >= TRIES) return r;
    // Too many requests: everyone waits, for as long as Eldorado says or 3, 6, 12, 24 seconds.
    const wait = Math.min((parseInt(r.headers.get('retry-after')) || 1.5 * 2 ** n) * 1000, 60000);
    nextAt = Math.max(nextAt, Date.now() + wait);
  }
}
// Saved answer for 5 minutes. If the same thing is already being fetched, wait for that instead of asking twice.
const pending = new Map();
function cached(key, load, ttl = 300000) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ttl) return Promise.resolve(hit.v);
  if (!pending.has(key)) pending.set(key, load().then(v => { cache.set(key, { t: Date.now(), v }); return v; }).finally(() => pending.delete(key)));
  return pending.get(key);
}
// Games on Eldorado. Add another game here (and a route at the bottom) to get another list.
const GAMES = {
  adoptme: { id: '201', name: 'Adopt Me', icon: '&#128062;', pic: '/picture.html' },
  mm2: { id: '204', name: 'Murder Mystery 2', icon: '&#128298;', pic: '/mm2-picture.html' },
  sab: { id: '259', name: 'Steal a Brainrot', icon: '&#129504;', pic: '/sab-picture.html' }
};
const gameOf = q => GAMES[q] || GAMES.adoptme;

// ---- "Buying List" home-screen icon (PNG made in code, no packages) ----
const zlib = require('zlib');
const GLYPH = {
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  I: ['01110','00100','00100','00100','00100','00100','01110'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  G: ['01110','10001','10000','10111','10001','10001','01111'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100']
};
function makeIcon() {
  const S = 360, buf = Buffer.alloc(S * S * 4);
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= S || y >= S) return; const i = (y * S + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255; };
  const shape = (test, c) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (test(x, y)) put(x, y, c); };
  for (let y = 0; y < S; y++) { const t = y / S; for (let x = 0; x < S; x++) put(x, y, [127 + 89 * t, 212 + 43 * t, 255 - 47 * t]); }
  const rr = (x0, y0, w, h, r) => (x, y) => { if (x < x0 || x >= x0 + w || y < y0 || y >= y0 + h) return false; const cx = Math.min(Math.max(x, x0 + r), x0 + w - r - 1), cy = Math.min(Math.max(y, y0 + r), y0 + h - r - 1); return (x - cx) ** 2 + (y - cy) ** 2 <= r * r; };
  const DARK = [59, 58, 90], PINK = [255, 95, 168], WHITE = [255, 255, 255];
  shape((x, y) => { const d = Math.hypot(x - 180, y - 80); return y < 84 && d >= 26 && d <= 44; }, DARK);   // handle
  shape(rr(94, 74, 180, 104, 24), [255, 224, 240]);                                                         // bag shadow
  shape(rr(90, 70, 180, 104, 24), DARK);                                                                    // bag outline
  shape(rr(98, 78, 164, 88, 17), PINK);                                                                     // bag body
  const seg = (ax, ay, bx, by, w) => (x, y) => { const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy))); return Math.hypot(x - (ax + t * vx), y - (ay + t * vy)) <= w / 2; };
  shape(seg(138, 124, 166, 150, 14), WHITE); shape(seg(166, 150, 224, 100, 14), WHITE);                     // check mark
  const text = (str, y0) => {
    const sc = 8, adv = 6 * sc, x0 = Math.round((S - (str.length * adv - sc)) / 2);
    [[4, PINK], [0, DARK]].forEach(([off, col]) => {
      [...str].forEach((ch, n) => GLYPH[ch].forEach((row, r) => [...row].forEach((bit, c) => {
        if (bit === '1') for (let dy = 0; dy < sc; dy++) for (let dx = 0; dx < sc; dx++) put(x0 + n * adv + c * sc + dx + off, y0 + r * sc + dy + off, col);
      })));
    });
  };
  text('BUYING', 186); text('LIST', 256);
  const raw = Buffer.alloc((S * 4 + 1) * S);
  for (let y = 0; y < S; y++) { raw[y * (S * 4 + 1)] = 0; buf.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4); }
  const T = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; T[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const ICON = makeIcon();

// ---- Shared head tags (iOS "Add to Home Screen" icon + name) and nav buttons ----
const HEAD = '<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="icon" type="image/png" href="/apple-touch-icon.png">' +
  '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">' +
  '<meta name="apple-mobile-web-app-title" content="Buying List"><meta name="theme-color" content="#7fd4ff">';
// Menu: two rows, price lists and pictures.
const NAV_LINKS = [
  ['Price lists', [['/', 'Adopt Me', '&#128062;'], ['/petwear', 'Pet Wear', '&#127913;'], ['/toys', 'Toys', '&#129528;'], ['/mm2', 'Murder Mystery 2', '&#128298;'], ['/sab', 'Steal a Brainrot', '&#129504;']]],
  ['Pictures', [['/picture.html', 'Adopt Me', '&#128062;'], ['/neon-mega.html', 'Neon + Mega', '&#10024;'], ['/hot-picture.html', 'Pet Wear', '&#127913;'], ['/toys-picture.html', 'Toys', '&#129528;'], ['/mm2-picture.html', 'MM2', '&#128298;'], ['/sab-picture.html', 'Brainrot', '&#129504;']]]
];
const NAV = cur => '<style>.bl{max-width:1100px;box-sizing:border-box;margin:0 auto 16px;padding:12px 14px;border-radius:18px;background:#1e1e30;border:1px solid #34344f;box-shadow:0 6px 20px rgba(0,0,0,.18);font:600 14px/1.2 system-ui,sans-serif}' +
  '.bl div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.bl div+div{margin-top:8px;padding-top:8px;border-top:1px solid #34344f}.bl b{width:84px;font-size:12px;font-weight:600;color:#a9a9c8}' +
  '.bl a{display:inline-flex;align-items:center;gap:6px;min-height:40px;box-sizing:border-box;padding:0 13px;border-radius:12px;color:#e6e6f5;text-decoration:none;transition:background .15s}' +
  '.bl a:hover{background:#2e2e48}.bl a:focus-visible{outline:2px solid #c4a6ff;outline-offset:2px}.bl a.on{background:#7c3aed;color:#fff}@media(max-width:600px){.bl b{width:100%}}</style><nav class="bl" aria-label="Menu">' +
  NAV_LINKS.map(([title, links]) => '<div><b>' + title + '</b>' + links.map(l => '<a href="' + l[0] + '"' + (l[0] === cur ? ' class="on" aria-current="page"' : '') + '>' + l[2] + ' ' + l[1] + '</a>').join('') + '</div>').join('') + '</nav>';
// ---- Every person has their own lists, pictures and design ----
// Runs first on every picture page. What a browser remembers is kept apart for each person; the owner ("main") keeps the old names.
const WHO_JS = `{
  const S = Storage.prototype, get = S.getItem, set = S.setItem, del = S.removeItem, SHARED = ['who', 'who-name', 'websave-code', 'fx'];
  let who = ''; try { who = get.call(localStorage, 'who') || ''; } catch (e) {}
  window.WHO = who;
  window.whoKey = k => who === 'main' || SHARED.includes(k) ? k : (who || 'guest') + '|' + k;   // signed out is a separate corner too, so nobody edits the owner's list there
  const key = (s, k) => s === localStorage ? whoKey(k) : k;
  S.getItem = function (k) { return get.call(this, key(this, k)); };
  S.setItem = function (k, v) { return set.call(this, key(this, k), v); };
  S.removeItem = function (k) { return del.call(this, key(this, k)); };
  // A new person's lists start as they chose, without the automatic first items.
  if (who && who !== 'main') try { ['neonstart', 'megastart', 'sabtop', 'mm2usdfix'].forEach(k => localStorage.getItem(k) || localStorage.setItem(k, '1')); } catch (e) {}
}`;
const withWho = html => html.replace(/<head[^>]*>/i, m => m + '<script src="/who.js"></script>');
const inject = (html, cur) => withWho(html).replace(/<head[^>]*>/i, m => m + HEAD).replace(/<body[^>]*>/i, m => m + NAV(cur));

const getPage = (game, page) => cached(game.id + ':' + page, async () => {
  const p = new URLSearchParams({ gameId: game.id, category: 'CustomItem', pageIndex: page, pageSize: 24, useOfferAttributeSearch: 'true', includeDeliveryMedians: 'true', useAutoDeliveryScores: 'true' });
  const r = await eldo(PRODUCTS + '?' + p);
  if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
  const j = JSON.parse((await r.text()).replace(/([:\[,]\s*)(\d{15,})(?=\s*[,}\]])/g, '$1"$2"'));
  return { totalPages: j.totalPages || 1, raw: j.results || [], items: (j.results || []).map(x => ({ slug: slugOf(x), name: x.name, img: (x.image && x.image.name) || '', amt: x.fromPrice && x.fromPrice.amount, cur: (x.fromPrice && x.fromPrice.currency) || 'USD', rarity: x.rarity && x.rarity.name })) };
});

// ---- Exact price: the cheapest offer on each item's own Eldorado page ----
const nm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
// The item page address ends in "<name>-<long number>"; look for it in the list data.
function slugOf(x) {
  let slug = '', id = '';
  (function walk(o, k) {
    if (o && typeof o === 'object') return Object.entries(o).forEach(e => walk(e[1], e[0]));
    const v = String(o);
    if (/^[a-z0-9-]+-\d{15,}$/.test(v)) slug = slug || v;
    else if (/^\d{15,}$/.test(v) && /id|key|alias|slug/i.test(k)) id = id || v;
  })(x, '');
  return slug || (id && String(x.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + id) || '';
}
async function offersFor(item) {
  if (!item.slug) throw new Error('no item page address in the list data');
  return cached('o:' + item.slug, async () => {
  const q = new URLSearchParams({ pageIndex: 1, pageSize: 50, offerSortingCriterion: 'Price', isAscending: true, useAutoDeliveryScores: true });
  const r = await eldo('https://www.eldorado.gg/api/v1/item-management/products/' + item.slug + '?' + q);
  if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
  return ((await r.json()).results || []).map(o => {
    const f = o.offer || {}, n = (f.tradeEnvironmentValues || []).find(t => t.name === 'Item name' || t.name === 'Brainrot');
    return { title: (n && n.value) || f.offerTitle, price: f.pricePerUnitInUSD && f.pricePerUnitInUSD.amount, ratings: (o.userOrderInfo && o.userOrderInfo.ratingCount) || 0 };
  }).filter(o => o.price > 0 && nm(o.title) === nm(item.name));
  });
}
// Neon and Mega: Eldorado cannot filter an item page by trait, so read all its offers and keep only the NFR or the MFR ones.
async function traitOffers(item, trait) {
  if (!item.slug) throw new Error('no item page address in the list data');
  const all = await cached('t:' + item.slug, async () => {
    const out = [];
    for (let page = 1, pages = 1; page <= pages && page <= 12; page++) {
      const q = new URLSearchParams({ pageIndex: page, pageSize: 50, offerSortingCriterion: 'Price', isAscending: true, useAutoDeliveryScores: true });
      const r = await eldo('https://www.eldorado.gg/api/v1/item-management/products/' + item.slug + '?' + q);
      if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
      const j = await r.json(); pages = j.totalPages || 1;
      (j.results || []).forEach(o => {
        const f = o.offer || {}, n = (f.tradeEnvironmentValues || []).find(t => t.name === 'Item name');
        const ids = (f.attributes || []).filter(a => /^adopt-me-traits/.test(a.id)).flatMap(a => a.values || []).map(v => String(v.id)).filter(v => v !== 'none').join('');
        out.push({ title: (n && n.value) || f.offerTitle, price: f.pricePerUnitInUSD && f.pricePerUnitInUSD.amount, ratings: (o.userOrderInfo && o.userOrderInfo.ratingCount) || 0, trait: !/f/.test(ids) || !/r/.test(ids) ? '' : ids.includes('m') ? 'mega' : ids.includes('n') ? 'neon' : '' });   // only Fly Ride ones: MFR and NFR
      });
    }
    return out.filter(o => o.price > 0 && nm(o.title) === nm(item.name));
  });
  return all.filter(o => o.trait === trait);
}
const fx = {};   // last known local-currency-per-USD rate, by currency
async function exactPrices(items) {
  const out = items.map(x => Object.assign({}, x, { exact: false }));
  let next = 0, why = '', limited = false;
  const ratios = {};
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (next < out.length) {
      const it = out[next++], hit = cache.get('o:' + it.slug);
      if (limited && !(hit && Date.now() - hit.t < 300000)) continue;   // Eldorado said "too many requests": stop asking, use only saved answers
      try {
        const o = await offersFor(it);
        if (o.length) {
          const usd = Math.min(...o.map(a => a.price));
          if (it.cur !== 'USD') (ratios[it.cur] = ratios[it.cur] || []).push(it.amt / usd);
          it.amt = usd; it.cur = 'USD'; it.exact = true;
        }
      } catch (e) { why = e.message; if (/429/.test(why)) limited = true; }
    }
  }));
  // List prices can come in the server's local currency (PHP). Turn them into USD with the rate Eldorado used on the items priced above.
  for (const c in ratios) fx[c] = ratios[c].sort((a, b) => a - b)[ratios[c].length >> 1];
  out.forEach(it => { if (it.cur !== 'USD' && fx[it.cur]) { it.amt = Math.max(Math.round(it.amt / fx[it.cur] * 100) / 100, 0.01); it.cur = 'USD'; } });
  return { items: out, why };
}

// ---- Pet Wear + Toys: order = how many StarPets sold this week, price = Eldorado ----
const KINDS = {
  petwear: { name: 'Pet Wear', icon: '&#127913;', sp: 'petwear', el: 'Pet Wear' },
  toys: { name: 'Toys', icon: '&#129528;', sp: 'toy', el: 'Toys' },
  hot: { both: ['petwear', 'toys'] }   // the two lists in one, used by the picture page
};
const HALF_HOUR = 1800000;
const words = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/['\u2019`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Words sellers add to a title that do not change which item it is. Any other extra word means it may be another item, so the offer is skipped.
const EXTRA = new Set(('adopt me roblox pet pets wear wears petwear toy toys item items hats accessory accessories exclusive clothing fast fastest delivery deliver express instant quick ' +
  'safe cheap cheapest affordable best price trusted seller rare ultra uncommon common legendary legend normal online on market 24 7 in stock and reliable the a new sale hot cute very service ' +
  'trade trading only limited from for of x1 1x 1 off gg eldorado game buy now today all secure clean max').split(' '));
async function starpets(type) {
  const out = [];
  for (let page = 1, pages = 1; page <= pages && page <= 30; page++) {
    const r = await fetch('https://market.apineural.com/api/v4/goods', {
      method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, HEADERS),
      body: JSON.stringify({ game: 0, features: [{ key: 'type', values: [type] }], price: { currency: 'usd' }, sorting: { field: 'popularity', direction: 'desc' }, limit: 72, page })
    });
    if (!r.ok) throw new Error('StarPets answered HTTP ' + r.status);
    const d = (await r.json()).data; pages = d.pages || 1;
    d.items.forEach(x => out.push({ name: x.display_name, sold: x.week_sales || 0, star: x.has_offers ? parseFloat(x.min_price) || 0 : 0, img: String(x.image_url || '').split('/').pop() }));
    await sleep(200);
  }
  return out;
}
async function eldoradoOffers(type) {
  const get = async page => {
    const q = new URLSearchParams({ gameId: '201', category: 'CustomItem', tradeEnvironmentValue0: type, pageIndex: page, pageSize: 50, offerSortingCriterion: 'Price', isAscending: 'true' });
    const r = await eldo('https://www.eldorado.gg/api/v1/item-management/offers?' + q);
    if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
    return r.json();
  };
  let out;
  for (let tries = 1; ; tries++) {
    const first = await get(1); let next = 2;
    out = [first];
    await Promise.all(Array.from({ length: 4 }, async () => { while (next <= first.totalPages && next <= 80) out.push(await get(next++)); }));
    // When a big seller goes on or off while we read, the pages move and offers get skipped. Then read it all again.
    if (tries >= 3 || out.every(j => Math.abs(j.recordCount - first.recordCount) <= 10)) break;
  }
  return out.flatMap(j => j.results || []).map(o => ({ title: o.offer.offerTitle, usd: (o.offer.pricePerUnitInUSD || {}).amount, seller: (o.user || {}).username })).filter(o => o.usd > 0);
}
const kindList = key => KINDS[key].both ? Promise.all(KINDS[key].both.map(kindList)).then(l => l.flat().sort((a, b) => b.sold - a.sold)) : cached('kind:' + key, async () => {
  const k = KINDS[key], [items, offers] = await Promise.all([starpets(k.sp), eldoradoOffers(k.el)]);
  // Longest name first, so "Birthday Party Hat" is never counted as "Hat".
  const names = items.map(x => [' ' + words(x.name) + ' ', x]).sort((a, b) => b[0].length - a[0].length);
  offers.forEach(o => {
    const t = ' ' + words(o.title) + ' ', hit = names.find(n => t.includes(n[0]));
    if (!hit || t.replace(hit[0], ' ').split(' ').some(w => w && !EXTRA.has(w))) return;
    const x = hit[1]; x.eldo = Math.min(x.eldo || Infinity, o.usd); (x.who = x.who || new Set()).add(o.seller);
  });
  return items.sort((a, b) => b.sold - a.sold).map(x => ({ name: x.name, sold: x.sold, star: x.star, eldo: x.eldo || 0, img: x.img, sellers: x.who ? x.who.size : 0 }));
}, HALF_HOUR);

const PAGE_TPL = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%%NAME%% price list</title>%%HEAD%%
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
body{font:16px/1.4 Fredoka,"Trebuchet MS",system-ui,sans-serif;margin:0;padding:16px;color:#3b3a5a;min-height:100vh;
background:radial-gradient(circle at 15% 10%,#fff 0 40px,transparent 41px),radial-gradient(circle at 25% 12%,#fff 0 30px,transparent 31px),radial-gradient(circle at 80% 6%,#fff 0 36px,transparent 37px),radial-gradient(circle at 90% 9%,#fff 0 26px,transparent 27px),linear-gradient(#7fd4ff,#c9f0ff 60%,#d8ffd0)}
main{max-width:680px;margin:0 auto;background:#fff;border:4px solid #3b3a5a;border-radius:24px;padding:16px;box-shadow:0 8px 0 #3b3a5a}
h1{font-size:26px;margin:0 0 4px;text-align:center;color:#ff5fa8;text-shadow:2px 2px 0 #ffe0f0}
.sub{text-align:center;font-size:13px;color:#7a79a0;margin:0 0 14px}
.c{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
label{font-size:13px;font-weight:600;color:#6b6a95}
input{width:100%;margin-top:3px;padding:10px;border-radius:14px;border:3px solid #b9e6ff;background:#f4fbff;color:#3b3a5a;font:inherit;font-weight:600}
input:focus,textarea:focus{outline:0;border-color:#ff8cc6}
textarea{width:100%;height:55vh;padding:12px;border-radius:16px;border:3px solid #ffd3ea;background:#fff8fc;color:#3b3a5a;font:15px/1.6 ui-monospace,Menlo,monospace}
button{padding:12px 20px;border:3px solid #3b3a5a;border-radius:16px;color:#fff;font:inherit;font-weight:700;font-size:17px;margin:0 6px 12px 0;cursor:pointer;text-shadow:0 2px 0 rgba(0,0,0,.25);transition:transform .08s,box-shadow .08s}
#go{background:#2fd45e;box-shadow:0 5px 0 #17863a}
#cp{background:#3fb6ff;box-shadow:0 5px 0 #1b78b8}
button:active{transform:translateY(4px);box-shadow:0 1px 0 #3b3a5a}
#s{color:#6b6a95;font-size:13px;margin-bottom:10px;padding:8px 12px;border-radius:12px;background:#fff6c9;border:2px dashed #ffd23f}
</style></head><body>%%NAV%%<main>
<h1>%%ICON%% %%NAME%% Price List</h1>
<p class="sub">Eldorado prices &middot; less discount &middot; in PHP</p>
<div class="c">
<label>From page<input id="pf" type="number" value="1" min="1"></label>
<label>To page<input id="pt" type="number" value="10" min="1"></label>
<label>Discount %<input id="d" type="number" value="20"></label>
<label>PHP rate<input id="x" type="number" value="61" step="0.01"></label>
</div>
<label>Fix wrong prices (one per line: name then USD price)<textarea id="fx" style="height:90px;margin-bottom:12px" placeholder="Fairy Bat Dragon 8.34"></textarea></label>
<button id="go">Make list</button><button id="cp">Copy</button>
<div id="s"></div>
<textarea id="o" readonly placeholder="Name Price"></textarea>
<script>
var $=function(i){return document.getElementById(i)},items=[];
function fmt(n){return String(+n.toFixed(8))}
function show(){
  var d=parseFloat($("d").value)||0,x=parseFloat($("x").value)||0;
  var own={},nm=function(s){return s.toLowerCase().replace(/[^a-z0-9]/g,"")};
  $("fx").value.split("\\n").forEach(function(l){var m=l.trim().match(/^(.+?)[\\s:=]+\\$?(\\d+(?:\\.\\d+)?)\\$?$/);if(m)own[nm(m[1])]=parseFloat(m[2])});
  $("o").value=items.map(function(p){
    var usd=own[nm(p.name)]||p.amt;
    return p.name+" "+fmt(usd*(1-d/100)*x)
  }).join("\\n");
}
$("go").onclick=function(){
  $("s").textContent="Loading from Eldorado...";$("o").value="";
  var f=parseInt($("pf").value)||1,t=parseInt($("pt").value)||f;
  fetch("/api/items?exact=1&game=%%GAME%%&from="+f+"&to="+t)
   .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"Failed");return j})})
   .then(function(j){items=j.items;$("s").textContent=items.length+" items, pages "+j.from+" to "+j.to+" of "+j.totalPages+", in Eldorado's Recommended order. "+items.filter(function(p){return p.exact}).length+" priced from the cheapest offer"+(items.some(function(p){return !p.exact})?"; the rest use the old list price"+(j.why?" ("+j.why+")":""):"")+"."+(items.some(function(p){return p.cur!=="USD"})?" WARNING: Eldorado sent "+items.filter(function(p){return p.cur!=="USD"})[0].cur+" not USD. Deploy this service in a US region.":"");show()})
   .catch(function(e){$("s").textContent="Error: "+e.message});
};
try{$("fx").value=localStorage.getItem("fx")||""}catch(e){}
$("d").oninput=$("x").oninput=show;
$("fx").oninput=function(){try{localStorage.setItem("fx",$("fx").value)}catch(e){}show()};
$("cp").onclick=function(){$("o").select();document.execCommand("copy");$("s").textContent="Copied."};
</script></main></body></html>`;
const pageFor = key => PAGE_TPL.replace(/%%HEAD%%/g, HEAD).replace(/%%NAV%%/g, NAV(key === 'adoptme' ? '/' : '/' + key)).replace(/%%NAME%%/g, GAMES[key].name).replace(/%%ICON%%/g, GAMES[key].icon).replace(/%%GAME%%/g, key);

const KIND_TPL = PAGE_TPL.split('<p class="sub">')[0] + `<p class="sub">Hot sale on StarPets &middot; price from Eldorado &middot; in PHP</p>
<style>.tw{overflow-x:auto;margin-top:14px}table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:7px 6px;border-bottom:2px solid #eef;text-align:right}th:nth-child(2),td:nth-child(2){text-align:left}td:last-child{font-weight:700;color:#17863a}</style>
<div class="c">
<label>How many items<input id="n" type="number" value="100" min="1"></label>
<label>Discount %<input id="d" type="number" value="20"></label>
<label>PHP rate<input id="x" type="number" value="61" step="0.01"></label>
<label>Hide below PHP<input id="m" type="number" value="10" min="0"></label>
</div>
<button id="go">Make list</button><button id="cp">Copy</button>
<div id="s"></div>
<textarea id="o" readonly placeholder="Name Price"></textarea>
<div class="tw"><table><thead><tr><th>#</th><th>Item</th><th>Sold / week</th><th>StarPets</th><th>Eldorado</th><th>PHP</th></tr></thead><tbody id="t"></tbody></table></div>
<script>
var $=function(i){return document.getElementById(i)},items=[];
function val(i){return parseFloat($(i).value)||0}
function show(){
  var both=items.filter(function(p){return p.eldo>0});
  var rows=both.map(function(p){
    return {p:p,php:Math.floor(p.eldo*(1-val("d")/100)*val("x")+1e-9)};
  }).filter(function(r){return r.php>=Math.max(val("m"),1)});
  var all=rows.length;rows=rows.slice(0,val("n"));
  $("o").value=rows.map(function(r){return r.p.name+" "+r.php}).join("\\n");
  $("t").replaceChildren.apply($("t"),rows.map(function(r,i){
    var tr=document.createElement("tr");
    [i+1,r.p.name,r.p.sold,"$"+r.p.star.toFixed(2),"$"+r.p.eldo.toFixed(2),r.php].forEach(function(v){var td=document.createElement("td");td.textContent=v;tr.appendChild(td)});
    return tr}));
  $("s").textContent="Showing "+rows.length+" of "+all+" items. Hidden: "+(items.length-both.length)+" not on Eldorado, "+(both.length-all)+" too cheap.";
}
$("go").onclick=function(){
  $("go").disabled=true;$("s").textContent="Loading from StarPets and Eldorado... about 30 seconds.";$("o").value="";$("t").replaceChildren();
  fetch("/api/kind?kind=%%GAME%%")
   .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"Failed");return j})})
   .then(function(j){items=j.items;show()})
   .catch(function(e){items=[];$("s").textContent="Error: "+e.message})
   .then(function(){$("go").disabled=false});
};
["n","d","x","m"].forEach(function(i){$(i).oninput=function(){if(items.length)show()}});
$("cp").onclick=function(){$("o").select();document.execCommand("copy");$("s").textContent="Copied."};
</script></main></body></html>`;
const kindPage = key => KIND_TPL.replace(/%%HEAD%%/g, HEAD).replace(/%%NAV%%/g, NAV('/' + key)).replace(/%%NAME%%/g, KINDS[key].name).replace(/%%ICON%%/g, KINDS[key].icon).replace(/%%GAME%%/g, key);

// ---- Saved on the web: the picture pages keep their items and photos here, so every device shows the same ones ----
// On Render the disk is wiped at every restart, so they are kept in your own GitHub repository, on the separate branch "saved-pictures".
// Needs three Environment values on Render: GITHUB_TOKEN, OWNER_PASSWORD (opens the main list, only for the owner)
// and SAVE_CODE (the family code: only needed to sign up). On your PC, without them, the folder "saved" is used.
const crypto = require('crypto'), fs = require('fs');
const TOKEN = process.env.GITHUB_TOKEN, REPO = process.env.GITHUB_REPO || process.env.RENDER_GIT_REPO_SLUG, CODE = process.env.SAVE_CODE || '', OWNER = process.env.OWNER_PASSWORD || '';
const GITHUB = process.env.GITHUB_API || 'https://api.github.com', BRANCH = 'saved-pictures', SAVE_PAGES = ['adm', 'neon', 'mega', 'mm2', 'sab', 'hot', 'toy', 'style', 'admtop', 'mm2top', 'sabtop'];
const online = !!(process.env.RENDER || TOKEN);
const setupError = !online ? '' : !TOKEN ? 'GITHUB_TOKEN is missing on Render' : !REPO ? 'GITHUB_REPO is missing on Render' : CODE.length < 8 ? 'SAVE_CODE is missing on Render, or shorter than 8 characters' : '';
async function gh(path, body, method) {
  const r = await fetch(GITHUB + '/repos/' + REPO + path, {
    method: method || (body ? 'POST' : 'GET'), body: body && JSON.stringify(body),
    headers: { authorization: 'Bearer ' + TOKEN, accept: path.startsWith('/contents/') ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'user-agent': 'price-list-site', 'x-github-api-version': '2022-11-28' }
  });
  if (r.status === 404 && !body) return null;
  if (!r.ok) throw new Error('GitHub answered HTTP ' + r.status + (r.status === 401 || r.status === 403 || r.status === 404 ? ' (check GITHUB_TOKEN: it needs Contents read and write on this repository)' : ''));
  return path.startsWith('/contents/') ? r.text() : r.json();
}
// Right after a save GitHub can still answer with the older version, so our own last save counts for one minute.
let newest = { sha: "", t: 0 };
const headCommit = async () => { if (Date.now() - newest.t < 60000) return newest.sha; const j = await gh('/git/ref/heads/' + BRANCH); return j && j.object.sha; };
const DISK = __dirname + '/saved/';
const readSaved = async (file, head) => {
  if (!online) { try { return fs.readFileSync(DISK + file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }
  return head ? gh('/contents/' + file + '?ref=' + head) : null;
};
// files: [[name, text]]. On GitHub it is one commit for everything.
async function writeSaved(files, head, message) {
  if (!online) {
    fs.mkdirSync(DISK + 'img', { recursive: true });
    for (const [name, text] of files) { fs.writeFileSync(DISK + name + '.tmp', text); fs.renameSync(DISK + name + '.tmp', DISK + name); }
    return;
  }
  let tree = head && (await gh('/git/commits/' + head)).tree.sha;
  while (files.length) {   // about 4 MB at a time
    const part = []; let size = 0;
    while (files.length && (!part.length || size + files[0][1].length < 4e6)) { const [path, content] = files.shift(); size += content.length; part.push({ path, mode: '100644', type: 'blob', content }); }
    tree = (await gh('/git/trees', Object.assign({ tree: part }, tree ? { base_tree: tree } : {}))).sha;
  }
  const c = await gh('/git/commits', { message, tree, parents: head ? [head] : [] });
  if (head) await gh('/git/refs/heads/' + BRANCH, { sha: c.sha }, 'PATCH');
  else await gh('/git/refs', { ref: 'refs/heads/' + BRANCH, sha: c.sha });
  newest = { sha: c.sha, t: Date.now() };
}
const fail = (status, message) => Object.assign(new Error(message), { status });
const same = (a, b) => { const h = x => crypto.createHash('sha256').update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };
function readBody(req, max) {
  return new Promise((ok, no) => {
    const parts = []; let size = 0;
    req.on('data', d => { size += d.length; if (size > max) { no(fail(413, 'Too many pictures at once')); req.destroy(); } else parts.push(d); });
    req.on('end', () => ok(Buffer.concat(parts).toString('utf8'))); req.on('error', no);
  });
}
let saving = Promise.resolve();   // one save at a time
// ---- Accounts ----
// people.json: everyone besides the owner, { id, name, salt, hash }. Their files are called u1-adm.json, u2-adm.json and so on; the owner's keep the old names.
// The repository is public, so passwords are only kept as slow scrypt hashes mixed with SAVE_CODE. The owner's password is never written anywhere.
const ownerError = !online || !OWNER ? '' : OWNER.length < 8 ? 'OWNER_PASSWORD on Render is shorter than 8 characters' : OWNER === CODE ? 'OWNER_PASSWORD on Render must be different from SAVE_CODE' : '';
const loadPeople = async head => JSON.parse(await readSaved('people.json', head) || '{"people":[]}').people;
const hashOf = (password, salt) => new Promise((ok, no) => crypto.scrypt(crypto.createHmac('sha256', 'pw|' + CODE).update(password).digest(), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 67108864 }, (e, k) => e ? no(e) : ok(k.toString('hex'))));
const newPass = async password => { const salt = crypto.randomBytes(16).toString('hex'); return { salt, hash: await hashOf(password, salt) }; };
// What a signed-in device keeps instead of the password. It stops working when that password changes.
const passOf = (id, secret) => id + '.' + crypto.createHmac('sha256', 'pass|' + (TOKEN || 'pc')).update(id + '|' + secret).digest('hex');
const ownerPass = () => passOf('main', OWNER || CODE);
const given = req => { try { return decodeURIComponent(req.headers['x-code'] || ''); } catch (e) { return ''; } };
async function checkPass(req, who) {
  if (setupError) throw fail(503, setupError);
  if (req.headers['x-code'] === undefined) throw fail(401, 'Sign in first');
  if (!online) return;   // your own PC
  const g = given(req);
  if (who === 'main') {
    if (ownerError) throw fail(503, ownerError);
    if (same(g, ownerPass()) || !OWNER && same(g, CODE)) return;   // until OWNER_PASSWORD is set, the save code opens the main list as before
  } else {
    const p = (await loadPeople(await headCommit())).find(p => p.id === who);
    if (p && p.hash && same(g, passOf(p.id, p.hash))) return;
  }
  await sleep(500); throw fail(401, 'Sign in first');
}
const tries = new Map();   // 10 wrong passwords per name, then wait 10 minutes
function attempt(key) {
  const now = Date.now(); if (tries.size > 5000) tries.clear();
  let t = tries.get(key); if (!t || now - t.t > 600000) tries.set(key, t = { t: now, n: 0 });
  if (++t.n > 10) throw fail(429, 'Too many wrong tries. Wait 10 minutes');
  return () => tries.delete(key);
}
const clean = s => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 30);
const nameKey = s => clean(s).toLowerCase();
async function accountApi(req) {
  if (setupError) throw fail(503, setupError);
  if (req.method === 'GET') {
    const out = { pc: !online, locked: !!OWNER };
    if (req.headers['x-code'] && online) { await checkPass(req, 'main'); out.names = (await loadPeople(await headCommit())).map(p => p.name); }
    return out;
  }
  if (req.method !== 'POST') throw fail(405, 'Not allowed');
  let b; const text = await readBody(req, 1e4);
  try { b = JSON.parse(text); } catch (e) { throw fail(400, 'Bad data'); }
  const word = String((b && b.password) || '').slice(0, 200), name = clean(b && b.name);
  if (b && b.do === 'owner') {
    if (ownerError) throw fail(503, ownerError);
    if (online) { const ok = attempt('owner'); if (!same(word, OWNER || CODE)) throw fail(401, 'Wrong password'); ok(); }
    return { id: 'main', name: 'Main list', pass: ownerPass() };
  }
  if (!name) throw fail(400, 'Type a name first');
  if (b.do === 'in') {
    const ok = attempt('in|' + nameKey(name)), p = (await loadPeople(online && await headCommit())).find(p => nameKey(p.name) === nameKey(name));
    if (!p || !p.hash || !same(await hashOf(word, p.salt), p.hash)) throw fail(401, 'Wrong name or password');
    ok(); return { id: p.id, name: p.name, pass: passOf(p.id, p.hash) };
  }
  if (b.do !== 'up' && b.do !== 'reset') throw fail(400, 'Bad data');
  if (b.do === 'reset') await checkPass(req, 'main');
  else if (online) { const ok = attempt('code'); if (!same(b.code || '', CODE)) throw fail(401, 'Wrong family code. Ask the owner'); ok(); }
  if (word.length < 8) throw fail(400, 'Use a password of at least 8 characters');
  if (OWNER && same(word, OWNER) || CODE && same(word, CODE)) throw fail(400, 'Choose a different password');
  const secret = await newPass(word);
  const job = saving.then(async () => {
    const head = online && await headCommit(), people = await loadPeople(head), files = [];
    let me = people.find(p => nameKey(p.name) === nameKey(name));
    if (b.do === 'reset') { if (!me) throw fail(400, 'Nobody has that name'); }
    else {
      if (['main', 'main list', 'owner'].includes(nameKey(name)) || me && me.hash) throw fail(400, 'That name is taken. Choose another, or sign in');
      if (!me) {
        if (people.length >= 20) throw fail(400, 'There are 20 people already');
        people.push(me = { id: 'u' + (Math.max(0, ...people.map(p => +p.id.slice(1))) + 1), name });
        if (b.copy) for (const p of SAVE_PAGES) { const t = await readSaved(p + '.json', head); if (t) files.push([me.id + '-' + p + '.json', t]); }   // photos are shared, so only the lists are copied
      }
    }
    Object.assign(me, secret);
    files.push(['people.json', JSON.stringify({ people }, null, 1)]);
    await writeSaved(files, head, b.do === 'reset' ? 'New password' : 'Add a person');
    return b.do === 'reset' ? { name: me.name } : { id: me.id, name: me.name, pass: passOf(me.id, me.hash) };
  });
  saving = job.catch(() => {});
  return job;
}
async function savedApi(req, name, who) {
  if (!SAVE_PAGES.includes(name)) throw fail(400, 'Unknown page');
  if (who !== 'main' && !/^u\d{1,3}$/.test(who || '')) throw fail(400, 'This page is an old version. Refresh it');   // never guess whose list it is
  await checkPass(req, who);
  const page = who === 'main' ? name : who + '-' + name;
  const load = async head => JSON.parse(await readSaved(page + '.json', head) || '{"rev":0,"items":[],"mine":""}');
  if (req.method === 'GET') return load(online && await headCommit());
  if (req.method !== 'POST') throw fail(405, 'Not allowed');
  let b; const text = await readBody(req, 40e6);
  try { b = JSON.parse(text); } catch (e) { throw fail(400, 'Bad data'); }
  if (!b || !Array.isArray(b.items) || b.items.length > 2000) throw fail(400, 'Bad data');
  const photos = new Map(), urls = [];
  const items = b.items.map(p => {
    let img = String(p.img || '');
    if (img.startsWith('data:')) {
      if (!/^data:image\/(?:webp|png|jpeg|gif);base64,[A-Za-z0-9+/]+=*$/.test(img) || img.length > 1e6) throw fail(400, 'This picture cannot be saved: ' + String(p.name).slice(0, 60));
      const h = crypto.createHash('sha256').update(img).digest('hex'); photos.set(h, img); img = '/api/saved/pic?h=' + h;
    } else if (!/^\/api\/saved\/pic\?h=[0-9a-f]{64}$/.test(img)) img = '';
    urls.push(img);
    return { name: String(p.name || '').slice(0, 200), price: String(p.price || '').slice(0, 40), on: !!p.on, usd: +p.usd || 0, rank: +p.rank || 0, own: !!p.own, hand: !!p.hand, img };
  });
  const job = saving.then(async () => {
    const head = online && await headCommit(), now = await load(head);
    if (now.rev !== b.rev) throw fail(409, 'Changed on another device');
    const rev = now.rev + 1;
    await writeSaved([...[...photos].map(([h, img]) => ['img/' + h + '.txt', img]), [page + '.json', JSON.stringify({ rev, saved: new Date().toISOString(), items, mine: String(b.mine || '').slice(0, 50000) }, null, 1)]], head, 'Save ' + page + ' pictures');
    return { rev, urls };
  });
  saving = job.catch(() => {});
  return job;
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/items') {
    res.setHeader('content-type', 'application/json');
    const game = gameOf(u.searchParams.get('game'));
    const from = Math.max(parseInt(u.searchParams.get('from')) || 1, 1);
    const to = Math.min(Math.max(parseInt(u.searchParams.get('to')) || from, from), from + 11);
    try {
      let items = [], total = 1;
      for (let page = from; page <= to; page++) {
        const v = await getPage(game, page);
        total = v.totalPages;
        items = items.concat(v.items.filter(x => x.name && x.amt > 0));
        if (page >= total) break;
      }
      let why = '';
      if (u.searchParams.get('exact')) ({ items, why } = await exactPrices(items));
      res.end(JSON.stringify({ from, to: Math.min(to, total), totalPages: total, why, items }));
    } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  if (u.pathname === '/api/pic') {
    // StarPets item photo, passed through this site so the picture page is allowed to save it.
    const f = u.searchParams.get('f') || '';
    if (!/^\w(?:[\w.-]|%20)*\.(?:webp|png)$/.test(f)) { res.statusCode = 400; return res.end('bad name'); }
    try {
      const b = await cached('pic:' + f, async () => {
        for (const size of ['350x350', '110x110']) {
          const r = await fetch('https://cdn.starpets.gg/AM/' + size + '/' + f, { headers: { 'user-agent': HEADERS['user-agent'] } });
          if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) return { type: r.headers.get('content-type'), data: Buffer.from(await r.arrayBuffer()) };
        }
        throw new Error('no photo');
      }, 86400000);
      res.setHeader('content-type', b.type); res.setHeader('cache-control', 'public, max-age=86400'); res.end(b.data);
    } catch (e) { res.statusCode = 502; res.end('no photo'); }
    return;
  }
  if (u.pathname === '/api/itempic') {
    // Eldorado item photo for the "Add pet" button, passed through this site so the picture page is allowed to save it.
    const f = u.searchParams.get('f') || '', game = gameOf(u.searchParams.get('game'));
    if (!/^[^\/\\]{1,150}\.(?:png|webp|jpe?g)$/i.test(f)) { res.statusCode = 400; return res.end('bad name'); }
    try {
      const b = await cached('item:' + game.id + ':' + f, async () => {
        for (const v of ['v10', 'v11', 'v12', 'v9']) {   // Eldorado's photo folder; the number goes up now and then
          const r = await fetch('https://assetsdelivery.eldorado.gg/v7/_assets_/items/' + v + '/' + game.id + '/products/' + encodeURIComponent(f) + '?w=300', { headers: { 'user-agent': HEADERS['user-agent'] } });
          if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) return { type: r.headers.get('content-type'), data: Buffer.from(await r.arrayBuffer()) };
        }
        throw new Error('no photo');
      }, 86400000);
      res.setHeader('content-type', b.type); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('cache-control', 'public, max-age=86400'); res.end(b.data);
    } catch (e) { res.statusCode = 502; res.end('no photo'); }
    return;
  }
  if (u.pathname === '/api/saved') {
    res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store');
    try { res.end(JSON.stringify(await savedApi(req, u.searchParams.get('page'), u.searchParams.get('who')))); }
    catch (e) { res.statusCode = e.status || 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  if (u.pathname === '/api/account') {
    res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store');
    try { res.end(JSON.stringify(await accountApi(req))); }
    catch (e) { res.statusCode = e.status || 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  if (u.pathname === '/who.js') { res.setHeader('content-type', 'text/javascript; charset=utf-8'); res.setHeader('cache-control', 'no-cache'); return res.end(WHO_JS); }
  if (u.pathname === '/api/saved/pic') {
    const h = u.searchParams.get('h') || '';
    if (setupError || !/^[0-9a-f]{64}$/.test(h)) { res.statusCode = 400; return res.end('bad name'); }
    try {
      const b = await cached('saved:' + h, async () => {
        const m = /^data:(image\/(?:webp|png|jpeg|gif));base64,(.+)$/.exec(await readSaved('img/' + h + '.txt', BRANCH) || '');
        if (!m) throw new Error('no photo');
        return { type: m[1], data: Buffer.from(m[2], 'base64') };
      }, 86400000);
      res.setHeader('content-type', b.type); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('cache-control', 'public, max-age=31536000, immutable'); res.end(b.data);
    } catch (e) { res.statusCode = 502; res.end('no photo'); }
    return;
  }
  if (u.pathname === '/studio.js') { res.setHeader('content-type', 'text/javascript; charset=utf-8'); res.setHeader('cache-control', 'no-cache'); return res.end(fs.readFileSync(__dirname + '/studio.js', 'utf8')); }
  if (u.pathname === '/sync.js') { res.setHeader('content-type', 'text/javascript; charset=utf-8'); res.setHeader('cache-control', 'no-cache'); return res.end(fs.readFileSync(__dirname + '/sync.js', 'utf8')); }
  if (u.pathname === '/api/kind') {
    res.setHeader('content-type', 'application/json');
    const kind = u.searchParams.get('kind'), key = Object.keys(KINDS).includes(kind) ? kind : 'petwear';
    try { res.end(JSON.stringify({ items: await kindList(key) })); }
    catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  if (u.pathname === '/api/offers' || u.pathname === '/api/raw') {
    res.setHeader('content-type', 'application/json');
    const game = gameOf(u.searchParams.get('game')), q = nm(u.searchParams.get('q'));
    try {
      let found, total = 1;
      for (let page = 1; !found && page <= total && page <= 40; page++) {
        const v = await getPage(game, page); total = v.totalPages;
        const i = v.items.findIndex(x => nm(x.name) === q);
        if (i >= 0) found = { item: v.items[i], raw: v.raw[i] };
      }
      if (u.pathname === '/api/raw') return res.end(JSON.stringify(found || {}, null, 1));
      const trait = u.searchParams.get('trait');   // neon or mega
      res.end(JSON.stringify({ offers: !found ? [] : trait ? await traitOffers(found.item, trait) : await offersFor(found.item) }));
    } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  if (u.pathname === '/api/find') {
    // Debug: scan every Eldorado page and show the raw products whose name contains ?q=
    res.setHeader('content-type', 'application/json');
    const game = gameOf(u.searchParams.get('game'));
    const q = (u.searchParams.get('q') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    try {
      const out = []; let total = 1, page = 1;
      for (; page <= total && page <= 80 && out.length < 8; page++) {
        const p = new URLSearchParams({ gameId: game.id, category: 'CustomItem', pageIndex: page, pageSize: 24, useOfferAttributeSearch: 'true', includeDeliveryMedians: 'true', useAutoDeliveryScores: 'true' });
        const r = await eldo(PRODUCTS + '?' + p);
        if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status + ' on page ' + page);
        const j = await r.json(); total = j.totalPages || 1;
        (j.results || []).forEach(x => { if (q && String(x.name || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(q)) out.push({ foundOnPage: page, name: x.name, fromPrice: x.fromPrice, rarity: x.rarity && x.rarity.name }); });
      }
      res.end(JSON.stringify({ search: q, pagesScanned: page - 1, totalPages: total, matches: out }, null, 1));
    } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  if (u.pathname === '/apple-touch-icon.png' || u.pathname === '/apple-touch-icon-precomposed.png' || u.pathname === '/favicon.ico') { res.setHeader('content-type', 'image/png'); res.setHeader('cache-control', 'public, max-age=86400'); return res.end(ICON); }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  if (u.pathname === '/picture.html') return res.end(inject(require('fs').readFileSync(__dirname + '/picture.html', 'utf8'), '/picture.html'));
  if (u.pathname === '/neon-picture.html' || u.pathname === '/mega-picture.html') {   // one file for both
    const kind = u.pathname.slice(1, 5);
    const html = fs.readFileSync(__dirname + '/neon-picture.html', 'utf8').replace(/%%KIND%%/g, kind).replace(/%%NAME%%/g, kind === 'mega' ? 'Mega' : 'Neon');
    return res.end(u.searchParams.has('part') ? withWho(html) : inject(html, '/neon-mega.html'));   // part: shown inside neon-mega.html, without the menu
  }
  if (u.pathname === '/neon-mega.html') return res.end(inject(fs.readFileSync(__dirname + '/neon-mega.html', 'utf8'), '/neon-mega.html'));
  if (u.pathname === '/hot-picture.html') return res.end(inject(require('fs').readFileSync(__dirname + '/hot-picture.html', 'utf8'), '/hot-picture.html'));
  if (u.pathname === '/toys-picture.html') return res.end(inject(require('fs').readFileSync(__dirname + '/toys-picture.html', 'utf8'), '/toys-picture.html'));
  if (u.pathname === '/mm2-picture.html') return res.end(inject(require('fs').readFileSync(__dirname + '/mm2-picture.html', 'utf8'), '/mm2-picture.html'));
  if (u.pathname === '/sab-picture.html') return res.end(inject(require('fs').readFileSync(__dirname + '/sab-picture.html', 'utf8'), '/sab-picture.html'));
  if (u.pathname === '/petwear') return res.end(kindPage('petwear'));
  if (u.pathname === '/toys') return res.end(kindPage('toys'));
  if (u.pathname === '/mm2') return res.end(pageFor('mm2'));
  if (u.pathname === '/sab') return res.end(pageFor('sab'));
  res.end(pageFor('adoptme'));
}).listen(PORT, '0.0.0.0', () => console.log('Open http://localhost:' + PORT));
