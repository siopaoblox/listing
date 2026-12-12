// Adopt Me price list from Eldorado.gg Items page (Recommended order): "name price".
// One file, Node 18+, no packages.
const http = require('http');
const PORT = process.env.PORT || 3000;
const PRODUCTS = 'https://www.eldorado.gg/api/v2/item-management/products';
const HEADERS = { accept: 'application/json', 'user-agent': 'Mozilla/5.0 adoptme-price-list' };
const cache = new Map();

async function getPage(page) {
  const hit = cache.get(page);
  if (hit && Date.now() - hit.t < 300000) return hit.v;
  const p = new URLSearchParams({ gameId: '201', category: 'CustomItem', pageIndex: page, pageSize: 24, useOfferAttributeSearch: 'true', includeDeliveryMedians: 'true', useAutoDeliveryScores: 'true' });
  const r = await fetch(PRODUCTS + '?' + p, { headers: HEADERS });
  if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
  const j = await r.json();
  const v = { totalPages: j.totalPages || 1, items: (j.results || []).map(x => ({ name: x.name, amt: x.fromPrice && x.fromPrice.amount, cur: (x.fromPrice && x.fromPrice.currency) || 'USD', rarity: x.rarity && x.rarity.name })) };
  cache.set(page, { t: Date.now(), v });
  return v;
}

// Exchange rates (base USD). Eldorado's API answers in the currency of the server's country,
// so every price is converted back to USD in the page before discount and PHP rate.
let ratesCache = null;
async function getRates() {
  if (ratesCache && Date.now() - ratesCache.t < 3600000) return ratesCache.v;
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD');
    const j = await r.json();
    if (j.rates) { ratesCache = { t: Date.now(), v: j.rates }; return j.rates; }
  } catch (e) {}
  return ratesCache ? ratesCache.v : { USD: 1, SGD: 1.29 };
}

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Adopt Me price list</title>
<style>
body{font:16px/1.4 system-ui,sans-serif;margin:0;padding:16px;background:#0f1016;color:#f0f0fa}
main{max-width:680px;margin:0 auto}
h1{font-size:24px;margin:0 0 12px}
.c{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
label{font-size:12px;color:#9a9ab8}
input{width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:1px solid #2c2c44;background:#181824;color:#f0f0fa;font:inherit}
textarea{width:100%;box-sizing:border-box;height:55vh;padding:10px;border-radius:8px;border:1px solid #2c2c44;background:#181824;color:#f0f0fa;font:15px/1.5 ui-monospace,Menlo,monospace}
button{padding:11px 16px;border:0;border-radius:8px;background:#9d86ff;color:#0f1016;font:inherit;font-weight:700;margin:0 6px 10px 0}
#s{color:#9a9ab8;font-size:13px;margin-bottom:8px}
</style></head><body><main>
<h1>Adopt Me price list (Eldorado)</h1>
<div class="c">
<label>From page<input id="pf" type="number" value="1" min="1"></label>
<label>To page<input id="pt" type="number" value="10" min="1"></label>
<label>Discount %<input id="d" type="number" value="20"></label>
<label>PHP rate<input id="x" type="number" value="61" step="0.01"></label>
</div>
<button id="go">Make list</button><button id="cp">Copy</button>
<div id="s"></div>
<textarea id="o" readonly placeholder="Name Price"></textarea>
<script>
var $=function(i){return document.getElementById(i)},items=[],rates={USD:1};
function fmt(n){return n>=100?String(Math.round(n)):n>=10?String(Math.round(n*10)/10):n.toFixed(2)}
function show(){
  var d=parseFloat($("d").value)||0,x=parseFloat($("x").value)||0;
  $("o").value=items.map(function(p){
    var usd=p.amt/(rates[p.cur]||1);
    return p.name+" "+fmt(usd*(1-d/100)*x)
  }).join("\\n");
}
$("go").onclick=function(){
  $("s").textContent="Loading from Eldorado...";$("o").value="";
  var f=parseInt($("pf").value)||1,t=parseInt($("pt").value)||f;
  fetch("/api/items?from="+f+"&to="+t)
   .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"Failed");return j})})
   .then(function(j){items=j.items;rates=j.rates||{USD:1};$("s").textContent=items.length+" items, pages "+j.from+" to "+j.to+" of "+j.totalPages+", in Eldorado's Recommended order. Price = Eldorado price minus discount, times PHP rate.";show()})
   .catch(function(e){$("s").textContent="Error: "+e.message});
};
$("d").oninput=$("x").oninput=show;
$("cp").onclick=function(){$("o").select();document.execCommand("copy");$("s").textContent="Copied."};
</script></main></body></html>`;

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/items') {
    res.setHeader('content-type', 'application/json');
    const from = Math.max(parseInt(u.searchParams.get('from')) || 1, 1);
    const to = Math.min(Math.max(parseInt(u.searchParams.get('to')) || from, from), from + 11);
    try {
      let items = [], total = 1;
      for (let page = from; page <= to; page++) {
        const v = await getPage(page);
        total = v.totalPages;
        items = items.concat(v.items.filter(x => x.name && x.amt > 0));
        if (page >= total) break;
      }
      res.end(JSON.stringify({ from, to: Math.min(to, total), totalPages: total, items, rates: await getRates() }));
    } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(PAGE);
}).listen(PORT, '0.0.0.0', () => console.log('Open http://localhost:' + PORT));
