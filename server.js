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
function cached(key, load) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < 300000) return Promise.resolve(hit.v);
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
const NAV_LINKS = [['/', 'Adopt Me', '&#128062;'], ['/mm2', 'Murder Mystery 2', '&#128298;'], ['/sab', 'Steal a Brainrot', '&#129504;'], ['/picture.html', 'Adopt Me Picture', '&#128247;'], ['/mm2-picture.html', 'MM2 Picture', '&#128247;'], ['/sab-picture.html', 'Brainrot Picture', '&#128247;']];
const NAV = cur => '<style>.bl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 12px;font:700 14px Fredoka,"Trebuchet MS",system-ui,sans-serif}' +
  '.bl a{display:inline-block;padding:9px 14px;border:3px solid #3b3a5a;border-radius:14px;background:#fff;color:#3b3a5a;text-decoration:none;box-shadow:0 4px 0 #3b3a5a;transition:transform .08s,box-shadow .08s}' +
  '.bl a:active{transform:translateY(3px);box-shadow:0 1px 0 #3b3a5a}.bl a.on{background:#ff5fa8;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.25)}</style><nav class="bl">' +
  NAV_LINKS.map(l => '<a href="' + l[0] + '"' + (l[0] === cur ? ' class="on"' : '') + '>' + l[2] + ' ' + l[1] + '</a>').join('') + '</nav>';
const inject = (html, cur) => html.replace(/<head[^>]*>/i, m => m + HEAD).replace(/<body[^>]*>/i, m => m + NAV(cur));

const getPage = (game, page) => cached(game.id + ':' + page, async () => {
  const p = new URLSearchParams({ gameId: game.id, category: 'CustomItem', pageIndex: page, pageSize: 24, useOfferAttributeSearch: 'true', includeDeliveryMedians: 'true', useAutoDeliveryScores: 'true' });
  const r = await eldo(PRODUCTS + '?' + p);
  if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
  const j = JSON.parse((await r.text()).replace(/([:\[,]\s*)(\d{15,})(?=\s*[,}\]])/g, '$1"$2"'));
  return { totalPages: j.totalPages || 1, raw: j.results || [], items: (j.results || []).map(x => ({ slug: slugOf(x), name: x.name, amt: x.fromPrice && x.fromPrice.amount, cur: (x.fromPrice && x.fromPrice.currency) || 'USD', rarity: x.rarity && x.rarity.name })) };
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
  const q = new URLSearchParams({ pageIndex: 1, pageSize: 10, offerSortingCriterion: 'Price', isAscending: true, useAutoDeliveryScores: true });
  const r = await eldo('https://www.eldorado.gg/api/v1/item-management/products/' + item.slug + '?' + q);
  if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
  return ((await r.json()).results || []).map(o => {
    const f = o.offer || {}, n = (f.tradeEnvironmentValues || []).find(t => t.name === 'Item name' || t.name === 'Brainrot');
    return { title: (n && n.value) || f.offerTitle, price: f.pricePerUnitInUSD && f.pricePerUnitInUSD.amount, ratings: (o.userOrderInfo && o.userOrderInfo.ratingCount) || 0 };
  }).filter(o => o.price > 0 && nm(o.title) === nm(item.name));
  });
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
      res.end(JSON.stringify({ offers: found ? await offersFor(found.item) : [] }));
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
  if (u.pathname === '/mm2-picture.html') return res.end(inject(require('fs').readFileSync(__dirname + '/mm2-picture.html', 'utf8'), '/mm2-picture.html'));
  if (u.pathname === '/sab-picture.html') return res.end(inject(require('fs').readFileSync(__dirname + '/sab-picture.html', 'utf8'), '/sab-picture.html'));
  if (u.pathname === '/mm2') return res.end(pageFor('mm2'));
  if (u.pathname === '/sab') return res.end(pageFor('sab'));
  res.end(pageFor('adoptme'));
}).listen(PORT, '0.0.0.0', () => console.log('Open http://localhost:' + PORT));
