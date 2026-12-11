// Adopt Me pet list from Eldorado.gg -> "name price". One file, Node 18+, no packages.
const http = require('http');
const PORT = process.env.PORT || 3000;
const OFFERS = 'https://www.eldorado.gg/api/v1/item-management/offers';
const STATS = 'https://www.eldorado.gg/api/v1/orders/users/';
const HEADERS = { accept: 'application/json', swagger: 'true', 'user-agent': 'Mozilla/5.0 adoptme-pet-list' };
const statsCache = new Map(), listCache = new Map();

async function sellerReviews(id) {
  const hit = statsCache.get(id);
  if (hit && Date.now() - hit.t < 21600000) return hit.v;
  let v = null;
  try {
    const r = await fetch(STATS + encodeURIComponent(id), { headers: HEADERS });
    if (r.ok) { const j = await r.json(); if (typeof j.ratingCount === 'number') v = j.ratingCount; }
  } catch (e) {}
  statsCache.set(id, { t: v === null ? Date.now() - 21600000 + 60000 : Date.now(), v });
  return v;
}
async function pool(items, size, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

async function petList(from, to, minRev) {
  const key = from + '|' + to + '|' + minRev, hit = listCache.get(key);
  if (hit && Date.now() - hit.t < 300000) return hit.v;
  let raw = [];
  for (let page = from; page <= to; page++) {
    const p = new URLSearchParams({ gameId: '201', category: 'CustomItem', searchQuery: '', pageIndex: page, pageSize: 24, includeProduct: 'true' });
    const r = await fetch(OFFERS + '?' + p, { headers: HEADERS });
    if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
    const j = await r.json();
    for (const x of j.results || []) {
      const o = x.offer || {}, u = x.user || {};
      const tr = (o.attributes || []).find(a => a.id === 'adopt-me-traits');
      const t = ((tr && tr.values && tr.values[0] && tr.values[0].id) || '').toUpperCase();
      const price = (o.pricePerUnitInUSD || o.pricePerUnit || {}).amount;
      if (o.offerTitle && price > 0)
        raw.push({ name: o.offerTitle, traits: t === 'NONE' ? '' : t, price, uid: u.id, seller: u.username });
    }
    if (page >= (j.totalPages || 1)) break;
  }
  if (minRev > 0) await pool([...new Set(raw.map(o => o.uid).filter(Boolean))], 8, sellerReviews);
  // Keep every listing in Eldorado's own order (24 per page, like the website).
  const v = [];
  for (const o of raw) {
    if (minRev > 0 && !((statsCache.get(o.uid) || {}).v >= minRev)) continue;
    v.push({ name: o.name, traits: o.traits, usd: o.price, seller: o.seller });
  }
  listCache.set(key, { t: Date.now(), v });
  return v;
}

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pet price list</title>
<style>
body{font:16px/1.4 system-ui,sans-serif;margin:0;padding:16px;background:#0f1016;color:#f0f0fa}
main{max-width:640px;margin:0 auto}
h1{font-size:24px;margin:0 0 12px}
.c{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
label{font-size:12px;color:#9a9ab8}
input{width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:1px solid #2c2c44;background:#181824;color:#f0f0fa;font:inherit}
button{padding:11px 16px;border:0;border-radius:8px;background:#9d86ff;color:#0f1016;font:inherit;font-weight:700;margin:0 6px 10px 0}
textarea{width:100%;box-sizing:border-box;height:60vh;padding:10px;border-radius:8px;border:1px solid #2c2c44;background:#181824;color:#f0f0fa;font:15px/1.5 ui-monospace,Menlo,monospace}
#s{color:#9a9ab8;font-size:13px;margin-bottom:8px}
</style></head><body><main>
<h1>Adopt Me pet list (Eldorado)</h1>
<div class="c">
<label>From page<input id="pf" type="number" value="1" min="1"></label>
<label>To page (max 10 pages at a time)<input id="pt" type="number" value="1" min="1"></label>
<label>Hide sellers under this many reviews (0 = show all)<input id="mr" type="number" value="0" min="0"></label>
<label>Discount %<input id="d" type="number" value="20"></label>
<label>PHP rate<input id="x" type="number" value="61" step="0.01"></label>
</div>
<button id="go">Make list</button><button id="cp">Copy</button>
<div id="s"></div>
<textarea id="o" readonly placeholder="Name Price"></textarea>
<script>
var items=[],$=function(i){return document.getElementById(i)};
function show(){
  var d=parseFloat($("d").value)||0,x=parseFloat($("x").value)||0;
  $("o").value=items.map(function(p){
    var n=p.name+(p.traits?" "+p.traits:"");
    return n+" "+Math.round(p.usd*(1-d/100)*x);
  }).join("\\n");
}
$("go").onclick=function(){
  $("s").textContent="Loading from Eldorado, this can take a minute...";$("o").value="";
  fetch("/api/list?from="+($("pf").value||1)+"&to="+($("pt").value||$("pf").value||1)+"&min="+($("mr").value||0))
   .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"Failed");return j})})
   .then(function(j){items=j.items;$("s").textContent=items.length+" listings, in the same order as Eldorado. Price = Eldorado price minus discount, times PHP rate.";show()})
   .catch(function(e){$("s").textContent="Error: "+e.message});
};
$("d").oninput=$("x").oninput=show;
$("cp").onclick=function(){$("o").select();document.execCommand("copy");$("s").textContent="Copied."};
</script></main></body></html>`;

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/list') {
    res.setHeader('content-type', 'application/json');
    const from = Math.max(parseInt(u.searchParams.get('from')) || 1, 1);
    const to = Math.min(Math.max(parseInt(u.searchParams.get('to')) || from, from), from + 9);
    const min = Math.max(parseInt(u.searchParams.get('min')) || 0, 0);
    try { res.end(JSON.stringify({ items: await petList(from, to, min) })); }
    catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(PAGE);
}).listen(PORT, '0.0.0.0', () => console.log('Open http://localhost:' + PORT));
