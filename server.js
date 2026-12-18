// Adopt Me + Murder Mystery 2 price lists from Eldorado.gg Items page (Recommended order): "name price".
// One file, Node 18+, no packages.
const http = require('http');
const PORT = process.env.PORT || 3000;
const PRODUCTS = 'https://www.eldorado.gg/api/v2/item-management/products';
const HEADERS = { accept: 'application/json', 'user-agent': 'Mozilla/5.0 adoptme-price-list' };
const cache = new Map();
// Games on Eldorado. Add another game here (and a route at the bottom) to get another list.
const GAMES = {
  adoptme: { id: '201', name: 'Adopt Me', icon: '&#128062;', pic: '/picture.html' },
  mm2: { id: '204', name: 'Murder Mystery 2', icon: '&#128298;', pic: '/mm2-picture.html' }
};
const gameOf = q => GAMES[q] || GAMES.adoptme;

async function getPage(game, page) {
  const key = game.id + ':' + page;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < 300000) return hit.v;
  const p = new URLSearchParams({ gameId: game.id, category: 'CustomItem', pageIndex: page, pageSize: 24, useOfferAttributeSearch: 'true', includeDeliveryMedians: 'true', useAutoDeliveryScores: 'true' });
  const r = await fetch(PRODUCTS + '?' + p, { headers: HEADERS });
  if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status);
  const j = await r.json();
  const v = { totalPages: j.totalPages || 1, items: (j.results || []).map(x => ({ name: x.name, amt: x.fromPrice && x.fromPrice.amount, cur: (x.fromPrice && x.fromPrice.currency) || 'USD', rarity: x.rarity && x.rarity.name })) };
  cache.set(key, { t: Date.now(), v });
  return v;
}

const PAGE_TPL = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>%%NAME%% price list</title>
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
</style></head><body><main>
<h1>%%ICON%% %%NAME%% Price List</h1>
<p class="sub">Eldorado prices &middot; less discount &middot; in PHP</p>
<p class="sub"><a href="/">Adopt Me</a> &middot; <a href="/mm2">Murder Mystery 2</a> &middot; <a href="%%PIC%%">Make a price picture</a></p>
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
var $=function(i){return document.getElementById(i)},items=[];
function fmt(n){return String(+n.toFixed(8))}
function show(){
  var d=parseFloat($("d").value)||0,x=parseFloat($("x").value)||0;
  $("o").value=items.map(function(p){
    var usd=p.amt;
    return p.name+" "+fmt(usd*(1-d/100)*x)
  }).join("\\n");
}
$("go").onclick=function(){
  $("s").textContent="Loading from Eldorado...";$("o").value="";
  var f=parseInt($("pf").value)||1,t=parseInt($("pt").value)||f;
  fetch("/api/items?game=%%GAME%%&from="+f+"&to="+t)
   .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"Failed");return j})})
   .then(function(j){items=j.items;$("s").textContent=items.length+" items, pages "+j.from+" to "+j.to+" of "+j.totalPages+", in Eldorado's Recommended order. Price = Eldorado USD price minus discount, times PHP rate."+(items.some(function(p){return p.cur!=="USD"})?" WARNING: Eldorado sent "+items[0].cur+" not USD. Deploy this service in a US region.":"");show()})
   .catch(function(e){$("s").textContent="Error: "+e.message});
};
$("d").oninput=$("x").oninput=show;
$("cp").onclick=function(){$("o").select();document.execCommand("copy");$("s").textContent="Copied."};
</script></main></body></html>`;
const pageFor = key => PAGE_TPL.replace(/%%NAME%%/g, GAMES[key].name).replace(/%%ICON%%/g, GAMES[key].icon).replace(/%%PIC%%/g, GAMES[key].pic).replace(/%%GAME%%/g, key);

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
      res.end(JSON.stringify({ from, to: Math.min(to, total), totalPages: total, items }));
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
        const r = await fetch(PRODUCTS + '?' + p, { headers: HEADERS });
        if (!r.ok) throw new Error('Eldorado answered HTTP ' + r.status + ' on page ' + page);
        const j = await r.json(); total = j.totalPages || 1;
        (j.results || []).forEach(x => { if (q && String(x.name || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(q)) out.push({ foundOnPage: page, name: x.name, fromPrice: x.fromPrice, rarity: x.rarity && x.rarity.name }); });
      }
      res.end(JSON.stringify({ search: q, pagesScanned: page - 1, totalPages: total, matches: out }, null, 1));
    } catch (e) { res.statusCode = 502; res.end(JSON.stringify({ error: e.message })); }
    return;
  }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  if (u.pathname === '/picture.html') return res.end(require('fs').readFileSync(__dirname + '/picture.html'));
  if (u.pathname === '/mm2-picture.html') return res.end(require('fs').readFileSync(__dirname + '/mm2-picture.html'));
  if (u.pathname === '/mm2') return res.end(pageFor('mm2'));
  res.end(pageFor('adoptme'));
}).listen(PORT, '0.0.0.0', () => console.log('Open http://localhost:' + PORT));
