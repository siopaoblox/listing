// The look of the buttons and boxes, the same on every picture page.
{
  const css = document.createElement('style');
  css.textContent = `
button,label.b{min-height:42px;box-sizing:border-box;padding:0 16px;border:1px solid #3d3d5c;border-radius:12px;background:#28283f;color:#f2f2ff;font:600 14px/1.2 system-ui,sans-serif;transition:background .15s,border-color .15s}
label.b{display:inline-flex;align-items:center}
button:hover,label.b:hover{background:#34344f;border-color:#55557a}
button:disabled{opacity:.55;cursor:default}
button:focus-visible,label.b:focus-within,input:focus-visible,textarea:focus-visible{outline:2px solid #c4a6ff;outline-offset:2px}
input:not([type=checkbox]):not([type=range]):not([type=color]){min-height:42px;box-sizing:border-box;border:1px solid #3d3d5c;border-radius:12px;background:#1b1b2b}
input[type=checkbox]{width:18px;height:18px;accent-color:#7c3aed;vertical-align:-4px}
textarea{background:#1b1b2b;color:#f2f2ff;border:1px solid #3d3d5c}
.bar{align-items:center;padding:10px 0}#q{flex:1 1 180px;max-width:280px}#m{flex-basis:100%}#m:empty{display:none}
#dl,#ap-make{background:#7c3aed;border-color:#7c3aed;color:#fff}#dl:hover,#ap-make:hover{background:#8b4ff5;border-color:#8b4ff5}
#ap-make~#dl{background:transparent;border-color:#9b6bff;color:#d9c7ff}#ap-make~#dl:hover{background:#2f2450}
.bar #ap-open,#ap #ap-go{background:#1d3b3a;border-color:#2f6f69;color:#8ff0dc}.bar #ap-open:hover,#ap #ap-go:hover{background:#25504d;border-color:#3f8d86}
form#ap{border:1px solid #2f6f69}.st-panel{border:1px solid #3d3d5c}
.c{border:1px solid #34344f;border-radius:14px}.c input[type=text]{min-height:36px}.c label{display:block;margin-top:8px}
.c button{min-height:36px;background:transparent;border-color:#5a3040;color:#ff9aa8}.c button:hover{background:#3a1f2a;border-color:#8a4458}`;
  document.head.append(css);
}

// Design buttons for every picture page: background, watermark, prices and lines, see-through photos.
// At the end of this file: the Add pet button.
// Loaded after sync.js. Uses the page's pets, imgs, load, list, draw, save, norm. The design is the same on all pages and devices.
{
  const PAGE = document.querySelector('script[data-page]').dataset.page, KEY = 'studio';
  const PLAIN = { bg: '#e7e0d5', clear: false, pic: '', cut: true, wm: true, wmText: 'siopaoblox', wmSize: 46, wmStrong: 22, wmColor: '#000000', price: '#1b00aa', priceSize: 100, lines: true, lineColor: '#000000', names: false };
  let st = { ...PLAIN }, sync = { rev: 0, dirty: false }, connected = false;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { Object.assign(st, s.st); Object.assign(sync, s.sync); } } catch (e) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ st, sync })); } catch (e) { say('This background is too big to remember here, but you can still download.'); } };

  // ---------- the buttons ----------
  const box = document.createElement('div');
  box.innerHTML = `<style>
.st-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
.st-row button[aria-expanded=true]{border-color:#b26bff;background:#3a2a5c}
.st-panel{border:2px solid #444466;border-radius:12px;padding:10px 12px;margin:8px 0;background:#1b1b2b}
.st-panel label{display:inline-flex;gap:6px;align-items:center}
.st-sw{width:38px;height:38px;padding:0!important}
.st-panel input[type=color]{width:52px;height:40px;padding:3px}
.st-panel input[type=range]{padding:0;width:140px;accent-color:#b26bff}
.st-see{background:repeating-conic-gradient(#bbb 0 25%,#fff 0 50%) 0/18px 18px!important}
</style>
<div class="st-row"><button type="button" data-p="bg" aria-expanded="false">Background</button><button type="button" data-p="wm" aria-expanded="false">Watermark</button><button type="button" data-p="more" aria-expanded="false">Prices and lines</button><span id="st-say" role="status"></span></div>
<div class="st-panel" data-panel="bg" hidden>
 <div class="st-row" id="st-sws"></div>
 <div class="st-row"><label>Any color <input type="color" data-k="bg"></label>
 <label class="b">Upload my background<input type="file" id="st-file" accept="image/*" hidden></label>
 <button type="button" id="st-clear">No background (see-through PNG)</button></div>
 <div class="st-row"><label><input type="checkbox" data-k="cut"> Remove the background from my photos</label></div></div>
<div class="st-panel" data-panel="wm" hidden>
 <div class="st-row"><label><input type="checkbox" data-k="wm"> Show watermark</label><label>Text <input type="text" data-k="wmText" maxlength="40" placeholder="siopaoblox"></label><label>Color <input type="color" data-k="wmColor"></label></div>
 <div class="st-row"><label>Size <input type="range" data-k="wmSize" min="20" max="120"></label><label>Strength <input type="range" data-k="wmStrong" min="5" max="100"></label></div></div>
<div class="st-panel" data-panel="more" hidden>
 <div class="st-row"><label>Price color <input type="color" data-k="price"></label><label>Price size <input type="range" data-k="priceSize" min="50" max="160"></label></div>
 <div class="st-row"><label><input type="checkbox" data-k="lines"> Show lines</label><label>Line color <input type="color" data-k="lineColor"></label><label><input type="checkbox" data-k="names"> Show names</label></div>
 <div class="st-row"><button type="button" id="st-reset">Back to the original design</button></div></div>`;
  $('cv').before(box);
  const say = t => { $('st-say').textContent = t; };
  const field = [...box.querySelectorAll('[data-k]')];
  const paint = () => field.forEach(f => { if (f.type === 'checkbox') f.checked = st[f.dataset.k]; else if (f !== document.activeElement || f.type !== 'text') f.value = st[f.dataset.k]; });
  const change = c => { Object.assign(st, c); sync.dirty = true; keep(); paint(); draw(); later(); };
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => box.querySelectorAll('[data-p]').forEach(o => {
    const open = o === b && o.getAttribute('aria-expanded') !== 'true';
    o.setAttribute('aria-expanded', open); box.querySelector('[data-panel=' + o.dataset.p + ']').hidden = !open;
  }));
  field.forEach(f => f.oninput = () => {
    const k = f.dataset.k, v = f.type === 'checkbox' ? f.checked : f.type === 'range' ? +f.value : f.value;
    change(k === 'bg' ? { bg: v, clear: false, pic: '' } : { [k]: v });
  });
  [['Original', '#e7e0d5'], ['White', '#ffffff'], ['Black', '#101014'], ['Pink', '#ffc2dd'], ['Sky blue', '#a9dcff'], ['Mint', '#b9f2d0'], ['Yellow', '#ffe58a'], ['Purple', '#cdb4ff'], ['Red', '#c8102e'], ['Green', '#0f6b3c']].forEach(([n, c]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'st-sw'; b.style.background = c; b.title = n; b.setAttribute('aria-label', n + ' background');
    b.onclick = () => change({ bg: c, clear: false, pic: '' }); $('st-sws').append(b);
  });
  $('st-clear').onclick = () => change({ clear: true, pic: '' });
  $('st-reset').onclick = () => change({ ...PLAIN });
  $('st-file').onchange = async () => {
    const f = $('st-file').files[0]; $('st-file').value = ''; if (!f) return;
    const i = new Image(); i.src = URL.createObjectURL(f);
    try { await i.decode(); } catch (e) { return say('Could not open ' + f.name); }
    const k = Math.min(1, 1920 / i.width, 1920 / i.height), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
    let q = .85, d; do { d = c.toDataURL('image/jpeg', q); q -= .15; } while (d.length > 9e5 && q > .2);
    say(''); change({ pic: d, clear: false });
  };

  // ---------- see-through photos: remove a plain background, starting from the edges ----------
  const cuts = new WeakMap();
  function cutOut(im) {
    if (cuts.has(im)) return cuts.get(im);
    const c = document.createElement('canvas'), W = c.width = im.width, H = c.height = im.height, g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, W, H), d = D.data, N = W * H;
    const edge = []; for (let x = 0; x < W; x++) edge.push(x, N - W + x); for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
    const mid = o => { const v = edge.map(i => d[i * 4 + o]).sort((a, b) => a - b); return v[v.length >> 1]; }, R = mid(0), G = mid(1), B = mid(2);
    let far = i => Math.max(Math.abs(d[i * 4] - R), Math.abs(d[i * 4 + 1] - G), Math.abs(d[i * 4 + 2] - B));
    // Already see-through, or not a plain background (a real scene): leave it alone.
    if (edge.some(i => d[i * 4 + 3] < 200) || edge.filter(i => far(i) < 22).length < edge.length * .75) { cuts.set(im, im); return im; }
    // The old background gets slowly darker from side to side. Follow that, so white and cream pets are not taken for background.
    const back = edge.filter(i => far(i) < 22), mean = f => back.reduce((s, i) => s + f(i), 0) / back.length;
    const mx = mean(i => i % W), my = mean(i => i / W | 0), xx = mean(i => (i % W - mx) ** 2) || 1, yy = mean(i => ((i / W | 0) - my) ** 2) || 1;
    const slope = [0, 1, 2].map(o => { const m = mean(i => d[i * 4 + o]); return [m, mean(i => (i % W - mx) * (d[i * 4 + o] - m)) / xx, mean(i => ((i / W | 0) - my) * (d[i * 4 + o] - m)) / yy]; });
    const dist = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i % W - mx, y = (i / W | 0) - my; for (let o = 0; o < 3; o++) dist[i] = Math.max(dist[i], Math.abs(d[i * 4 + o] - slope[o][0] - slope[o][1] * x - slope[o][2] * y)); }
    far = i => dist[i];
    const gone = new Uint8Array(N), fill = (from, limit) => {
      const s = [], got = []; from.forEach(i => { if (!gone[i] && far(i) < limit) { gone[i] = 1; s.push(i); } });
      while (s.length) { const i = s.pop(), x = i % W; got.push(i); for (const n of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (n >= 0 && n < N && !gone[n] && far(n) < limit) { gone[n] = 1; s.push(n); } }
      return got;
    };
    fill(edge, 6);
    // Holes inside the item (a handle, a bow): only when they are exactly the background color.
    for (let i = 0; i < N; i++) if (!gone[i] && far(i) < 7) { const h = fill([i], 7); if (h.length < N / 700) h.forEach(n => { gone[n] = 2; }); }
    for (let i = 0; i < N; i++) {
      if (gone[i] === 1) { d[i * 4 + 3] = 0; continue; }
      const x = i % W;   // soft edge: a border pixel that is a mix with the old background becomes partly see-through
      if ((x && gone[i - 1] === 1) || (x < W - 1 && gone[i + 1] === 1) || gone[i - W] === 1 || gone[i + W] === 1) {
        const a = Math.min(1, Math.max(.15, far(i) / 70)); [R, G, B].forEach((b, o) => { d[i * 4 + o] = (d[i * 4 + o] - b * (1 - a)) / a; }); d[i * 4 + 3] = 255 * a;
      }
    }
    g.putImageData(D, 0, 0); cuts.set(im, c); return c;
  }

  // ---------- the picture ----------
  const bgs = {}, bgImage = () => st.pic ? bgs[st.pic] || (bgs[st.pic] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete bgs[st.pic]; r(null); }; i.src = st.pic; })) : null;
  const light = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) > 128; };
  // Paint at once with the photos that are here already, then again when the rest have arrived.
  const here = new WeakMap(); let last = Promise.resolve();
  draw = () => last = (async () => {
    const t = ++turn, on = pets.filter(p => p.on), all = [bgImage(), ...on.map(load)];
    all.forEach(q => { if (q && !here.has(q)) q.then(i => here.set(q, i)); });
    if (all.some(q => q && !here.has(q))) { const [b, ...g] = all.map(q => q && here.get(q)); render(on, b, g, true); }
    const [back, ...got] = await Promise.all(all); if (t === turn) render(on, back, got);
  })();
  // Download waits until every photo is in the picture.
  const PART = new URLSearchParams(location.search).has('part');   // shown inside neon-mega.html
  const download = $('dl').onclick, finished = async () => { let w; do { w = last; await w; } while (w !== last); };
  $('dl').onclick = async e => { await finished(); download.call($('dl'), e); };
  window.pictureReady = async () => { await finished(); return $('cv'); };
  // How many items go in each row. The rows share them evenly and each row is as wide as the picture, so nothing stays empty.
  function rowsFor(n, W, H) {
    const size = r => Math.min(W / Math.ceil(n / r) / 155, H / r / 128); let best = 1;
    for (let r = 2; r <= n; r++) if (size(r) > size(best)) best = r;
    let even = 0; for (let r = 1; r <= n; r++) if (n % r === 0 && size(r) >= size(best) * .9 && (!even || size(r) > size(even))) even = r;   // a grid that comes out even looks neater
    return even || best;
  }
  const spread = (n, r) => Array.from({ length: r }, (_, i) => Math.floor(n / r) + (i < n % r ? 1 : 0));
  function render(on, back, got, early) {
    const cv = $('cv'), g = cv.getContext('2d'), W = 1920; let H = 1080, rows = rowsFor(on.length, W - 24, H - 24);
    if (PART) { const cols = Math.max(Math.ceil(on.length / rows), 3); rows = Math.ceil(on.length / cols); H = Math.round(rows * 128 * (W - 24) / cols / 155 + 24); cv.dataset.count = on.length; }
    cv.width = W; cv.height = H; cv.classList.toggle('st-see', st.clear);
    if (!st.clear) { g.fillStyle = st.bg; g.fillRect(0, 0, W, H); }
    if (back && !st.clear) { const k = Math.max(W / back.width, H / back.height); g.drawImage(back, (W - back.width * k) / 2, (H - back.height * k) / 2, back.width * k, back.height * k); }
    if (!on.length) return;
    const cells = [], h = (H - 24) / rows, counts = spread(on.length, rows), s = Math.min((W - 24) / counts[0] / 155, h / 128);   // s: one size of text for all
    counts.forEach((c, r) => { for (let i = 0; i < c; i++) cells.push([12 + i * (W - 24) / c, 12 + r * h, (W - 24) / c]); });
    const plain = st.bg === PLAIN.bg && !st.pic && !st.clear;   // the original background: photos stay exactly as they are
    const halo = plain && !light(st.price) ? PLAIN.bg : light(st.price) ? '#000000' : '#ffffff';
    const words = (text, x, y, size, room) => { g.font = 'bold ' + Math.round(size) + 'px Arial,sans-serif'; g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = halo; g.fillStyle = st.price; g.strokeText(text, x, y, room); g.fillText(text, x, y, room); };
    on.forEach((p, i) => {
      const [x, y, w] = cells[i], raw = got[i], ps = 32 * s * st.priceSize / 100;
      if (raw) { const im = st.cut && !plain ? cutOut(raw) : raw, k = Math.min(w * .96 / im.width, h * .96 / im.height); g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k); }
      if ((!raw && !early) || st.names) { g.textAlign = 'center'; words(p.name, x + w / 2, raw ? y + 17 * s : y + h / 2, (raw ? 13 : 16) * s, w - 8 * s); g.textAlign = 'left'; }
      const icons = { neon: [['N', '#5fbf1f']], mega: [['M', '#8b2be2']] }[PAGE];
      if (icons) [...icons, ['F', '#2fa3d6'], ['R', '#ea2f6b']].forEach(([letter, color], n) => {   // N or M in a square, F and R in circles, bottom right
        const r = 10 * s, cx = x + w - (57 - n * 22) * s, cy = y + h - 17 * s;
        g.beginPath(); if (n) g.arc(cx, cy, r, 0, 7); else g.rect(cx - r, cy - r, 2 * r, 2 * r); g.fillStyle = color; g.fill();
        g.font = 'bold ' + Math.round(14 * s) + 'px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(letter, cx, cy + s); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      });
      if (st.lines) { g.strokeStyle = st.lineColor; g.lineWidth = 4; g.strokeRect(x, y, w, h); }
      words(p.price, x + 7 * s, y + h - 9 * s, ps, w - (icons ? 80 : 14) * s);
    });
    const mark = st.wmText.trim();
    if (st.wm && mark) {   // repeated so it can't simply be cropped off
      g.save(); g.font = 'bold ' + st.wmSize + 'px Arial,sans-serif'; const fit = Math.min(1, W / 4 * .92 / g.measureText(mark).width);
      g.font = 'bold ' + st.wmSize * fit + 'px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = st.wmStrong / 100; g.lineWidth = 3; g.strokeStyle = light(st.wmColor) ? '#000' : '#fff'; g.fillStyle = st.wmColor;
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.save(); g.translate(W * (k + .3 + (r % 2) * .4) / 4, H * (r + .5) / 4); g.rotate(-.35); g.strokeText(mark, 0, 0); g.fillText(mark, 0, 0); g.restore(); }
      g.restore();
    }
  }

  // ---------- Adopt Me used StarPets photos for a short time: put your own photos back where one is still in use ----------
  if (PAGE === 'adm') {
    const OLD = 'myphotos-adm', tidy = () => {
      let old = {}, n = 0; try { old = JSON.parse(localStorage.getItem(OLD)) || {}; } catch (e) {}
      pets.forEach(p => {
        const star = String(p.img || '').startsWith('/api/pic?'), o = old[norm(p.name)], b = !p.own && BASE.find(q => q.id === p.id);
        if (p.img && !star || !star && !o) return;
        p.img = b ? b.img : o ? o.img : ''; if (o) p.own = o.own; delete imgs[p.id]; n++;
      });
      try { localStorage.removeItem(OLD); } catch (e) {}
      if (n) { save(); list(); draw(); }
    };
    if (localStorage.getItem('websave-code')) document.addEventListener('websaved', tidy, { once: true }); else tidy();
  }
  // ---------- the same design on every device ----------
  let timer, busySync = false;
  const later = () => { if (connected) { clearTimeout(timer); timer = setTimeout(share, 1500); } };
  async function call(body) {
    let code = ''; try { code = JSON.parse(localStorage.getItem('websave-code')) || ''; } catch (e) {}
    const r = await fetch('/api/saved?page=style&who=' + WHO, { method: body ? 'POST' : 'GET', headers: { 'x-code': encodeURIComponent(code) }, body: body && JSON.stringify(body) });
    const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status }); return j;
  }
  async function share() {
    if (busySync) return later(); busySync = true;
    try {
      const web = await call();
      if (web.rev && (!sync.dirty || !sync.rev)) {   // take the design from the web, also the first time on a new device
        if (web.rev !== sync.rev) { Object.assign(st, PLAIN, JSON.parse(web.mine || '{}'), { pic: (web.items[0] || {}).img || '' }); sync = { rev: web.rev, dirty: false }; keep(); paint(); draw(); }
      } else if (sync.dirty) {
        const was = st.pic, sent = JSON.stringify(st), { pic, ...rest } = st;
        const j = await call({ rev: web.rev, mine: JSON.stringify(rest), items: pic ? [{ name: 'background', on: true, img: pic }] : [] });
        const more = JSON.stringify(st) !== sent;
        if (j.urls[0] && st.pic === was) st.pic = j.urls[0];
        sync = { rev: j.rev, dirty: more }; keep(); if (more) later();
      }
    } catch (e) { if (e.status === 409) later(); else say('The design is saved in this browser only: ' + e.message); }
    busySync = false;
  }
  document.addEventListener('websaved', () => { if (!connected || sync.dirty) { connected = true; share(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) later(); });
  // Neon and Mega are shown together: a design change in one is drawn in the other at once.
  if (PAGE === 'neon' || PAGE === 'mega') addEventListener('storage', e => { if (e.key !== whoKey(KEY) || !e.newValue) return; try { const s = JSON.parse(e.newValue); Object.assign(st, s.st); sync = { ...sync, ...s.sync }; paint(); draw(); } catch (x) {} });
  paint(); draw();
}

// ---------- Add pet button: type a name, tap it, and the photo and price go into the picture by themselves ----------
{
  const PAGE = document.querySelector('script[data-page]').dataset.page, GAME = { adm: 'adoptme', neon: 'adoptme', mega: 'adoptme', mm2: 'mm2', sab: 'sab' }[PAGE];   // Pet Wear and Toys use their own hot list
  const WHAT = GAME === 'adoptme' ? 'pet' : 'item';
  const open = document.createElement('button'); open.type = 'button'; open.id = 'ap-open'; open.textContent = '+ Add ' + WHAT; open.setAttribute('aria-expanded', 'false');
  $('all').before(open);
  const box = document.createElement('form'); box.id = 'ap'; box.hidden = true; box.autocomplete = 'off';
  box.innerHTML = `<style>
#ap-open,#ap-go{background:#3cf0c5;color:#000;border-color:#3cf0c5}
#ap{border:2px solid #3cf0c5;border-radius:12px;padding:10px 12px;margin:8px 0;background:#1b1b2b}
#ap[hidden]{display:none}
.ap-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#ap-name{flex:1 1 200px;min-width:0}#ap-price{width:150px}
#ap-hits{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:8px}
#ap-hits button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;font-size:13px}
#ap-hits img{width:100%;height:70px;object-fit:contain;background:#e7e0d5;border-radius:8px}
#ap-say{display:block;margin-top:8px;color:#3cf0c5}
</style><div class="ap-row"><input type="text" id="ap-name" placeholder="${WHAT === 'pet' ? 'Pet' : 'Item'} name" aria-label="${WHAT === 'pet' ? 'Pet' : 'Item'} name"><input type="text" id="ap-price" inputmode="decimal" placeholder="Price (optional)" aria-label="Price, optional"><button id="ap-go">Add</button></div><div id="ap-hits"></div><span id="ap-say" role="status"></span>`;
  document.querySelector('.bar').after(box);
  const field = $('ap-name'), price = $('ap-price'), say = t => { $('ap-say').textContent = t; };

  // ----- every name and photo there is -----
  let all = [], loading = null, complete = false;
  function names() {
    if (complete) return Promise.resolve();
    return loading = loading || (async () => {
      if (!GAME) { if (!HOT.length) await loadHot(); all = HOT.map(x => ({ name: x.name, rank: x.rank, src: x.img ? pic(x) : '' })); }
      else for (let from = 1, total = 1, got = []; from <= total;) {
        const r = await fetch('/api/items?game=' + GAME + '&from=' + from + '&to=' + (from + 2)), j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Request failed');
        j.items.forEach(i => got.push({ name: i.name, rank: got.length + 1, src: i.img ? '/api/itempic?game=' + GAME + '&f=' + encodeURIComponent(i.img) : '' }));
        all = got; from = j.to + 1; total = j.totalPages; hits();
      }
      complete = true;
    })().finally(() => { loading = null; });
  }
  const exact = q => all.find(x => norm(x.name) === norm(q));
  // Names that start with what you typed first, then names that have it anywhere; for a typing mistake, names with one of the words.
  function search(q) {
    const k = norm(q); if (!k) return [];
    const found = all.filter(x => norm(x.name).includes(k)).sort((a, b) => (norm(b.name) === k) - (norm(a.name) === k) || norm(b.name).startsWith(k) - norm(a.name).startsWith(k));
    if (found.length || !complete) return found.slice(0, 8);
    const w = q.toLowerCase().split(/[^a-z0-9]+/).filter(s => s.length > 2), score = x => w.filter(s => norm(x.name).includes(s)).length;
    return all.filter(score).sort((a, b) => score(b) - score(a)).slice(0, 8);
  }
  function hits() {
    $('ap-hits').replaceChildren(...search(field.value).map(x => {
      const b = document.createElement('button'), im = document.createElement('img'), t = document.createElement('span');
      b.type = 'button'; im.alt = ''; im.loading = 'lazy'; if (x.src) im.src = x.src; t.textContent = x.name; b.append(im, t); b.onclick = () => add(x); return b;
    }));
  }

  // ----- put it in the picture -----
  // Eldorado photo, made small and kept with your items like an uploaded one, so every device gets it.
  async function photo(src) {
    const i = new Image(); i.src = src; await i.decode();
    const k = Math.min(1, 200 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k;
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .85);
  }
  const idle = async () => { while (busy) await new Promise(r => setTimeout(r, 300)); };   // a price check may be running already
  async function add(x) {
    const typed = price.value.trim(), same = () => pets.find(p => norm(p.name) === norm(x.name));
    field.value = price.value = ''; hits(); field.focus(); say('Adding ' + x.name + '...');
    let img = '', noPhoto = false; const had = same();
    if (!(had && had.img) && x.src) try { img = GAME ? await photo(x.src) : x.src; } catch (e) { noPhoto = true; }
    let p = same(); const old = !!p;
    if (!p) { p = { id: nid(), name: x.name, price: '', on: true, img: '' }; pets.push(p); }
    p.on = true; if (!p.rank && x.rank) p.rank = x.rank;
    if (img && !p.img) { p.img = img; if (GAME) p.own = true; delete imgs[p.id]; }
    if (typed) { p.price = typed; p.usd = 0; p.hand = true; }
    // Keep "My items and prices" the same as the picture, when you use that list.
    const mine = $('mine'), lines = mine.value.split('\n').map(l => norm(l.replace(/[\s,:=]+\d[\d.,]*k?\s*$/i, '')));
    if (mine.value.trim() && !lines.includes(norm(x.name))) { mine.value = mine.value.trimEnd() + '\n' + x.name + (typed ? ' ' + typed : ''); mine.dispatchEvent(new Event('input')); }
    $('q').value = ''; applyPrices(); refresh();
    const done = x.name + (old ? ' was already in your list. It is in the picture now.' : ' is in the picture now.') + (noPhoto ? ' Its photo did not load: add one with the "Add ' + WHAT + ' pictures" button.' : '');
    if (!needs(p)) return say(done);
    say(done + ' Getting its price from Eldorado...');
    await idle(); if (needs(p)) await getEldorado();
    const now = same(); if (now) say(done + (needs(now) ? ' Eldorado has no price for it: type one in its price box.' : ' Price: ' + now.price + '.'));
  }

  // ----- Steal a Brainrot: the first 60 brainrots of Eldorado's Recommended list, in that order -----
  if (PAGE === 'sab') {
    const TOP = 60, top = document.createElement('button'); top.type = 'button'; top.id = 'ap-top'; top.textContent = 'Show top ' + TOP; open.after(top);
    const tell = t => { $('m').textContent = t; };
    const showTop = async () => {
      top.disabled = true; tell('Loading the top ' + TOP + ' from Eldorado...');
      try {
        const want = [];
        for (let from = 1, total = 1, pos = 0; want.length < TOP && from <= total; from += 3) {
          const r = await fetch('/api/items?game=sab&from=' + from + '&to=' + (from + 2)), j = await r.json();
          if (!r.ok) throw new Error(j.error || 'Request failed');
          total = j.totalPages;
          j.items.forEach(i => { pos++; if (want.length < TOP && !/lucky block/i.test(i.name) && !want.some(w => norm(w.name) === norm(i.name))) want.push({ name: i.name, rank: pos, file: i.img }); });   // a lucky block is not a brainrot
        }
        const mine = w => pets.find(p => norm(p.name) === norm(w.name)), todo = want.filter(w => w.file && !(mine(w) || {}).img), n = todo.length; let done = 0, bad = 0;
        await Promise.all(Array.from({ length: 6 }, async () => {
          for (let w; (w = todo.shift());) { try { w.img = await photo('/api/itempic?game=sab&f=' + encodeURIComponent(w.file)); } catch (e) { bad++; } tell('Loading photos... ' + (++done) + ' of ' + n); }
        }));
        await idle();
        // All at once: tick these, untick the rest. Your own photos and prices stay.
        pets.forEach(p => { p.on = false; });
        want.forEach(w => {
          let p = mine(w); if (!p) { p = { id: nid(), name: w.name, price: '', on: true, img: '' }; pets.push(p); }
          p.on = true; p.rank = w.rank; if (w.img && !p.img) { p.img = w.img; p.own = true; delete imgs[p.id]; }
        });
        try { localStorage.setItem('sabtop', '1'); } catch (e) {}
        $('q').value = ''; applyPrices(); refresh(); tell(bad ? bad + ' photos did not load. Click Show top ' + TOP + ' again.' : '');
        await getEldorado();
      } catch (e) { tell('Could not load the top ' + TOP + ': ' + e.message + '. Try again in a minute.'); }
      top.disabled = false;
    };
    top.onclick = showTop;
    // Nothing saved yet, here or on the web: start with the top 60.
    document.addEventListener('websaved', () => { let seen = ''; try { seen = localStorage.getItem('sabtop'); } catch (e) {} if (!pets.length && !seen && !top.disabled) showTop(); }, { once: true });
  }
  // ----- Adopt Me, Murder Mystery 2 and Steal a Brainrot: everything on the first 10 pages of Eldorado's Recommended list, only when you click Generate picture -----
  if (['adm', 'mm2', 'sab'].includes(PAGE)) {
    const PAGES = 10, make = document.createElement('button'); make.type = 'button'; make.id = 'ap-make'; make.textContent = 'Generate picture'; $('dl').before(make);
    const tell = t => { $('m').textContent = t; };
    let ready = false;
    // Names that were added before, kept on the web for all devices, so an item you delete does not come back.
    async function seenApi(body) {
      let code = ''; try { code = JSON.parse(localStorage.getItem('websave-code')) || ''; } catch (e) {}
      const r = await fetch('/api/saved?page=' + PAGE + 'top&who=' + WHO, { method: body ? 'POST' : 'GET', headers: { 'x-code': encodeURIComponent(code) }, body: body && JSON.stringify(body) });
      const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status }); return j;
    }
    const split = j => new Set(String(j.mine || '').split('\n').filter(Boolean));
    make.onclick = async () => {
      if (!ready) return tell('Your saved list is not here yet. Wait a moment, or sign in first.');
      make.disabled = true; tell('Looking for new items on Eldorado...');
      try {
        let web = await seenApi(), seen = split(web);
        const r = await fetch('/api/items?game=' + GAME + '&from=1&to=' + PAGES), j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Request failed');
        const top = new Map(); j.items.forEach((i, n) => { const k = norm(i.name); if (k && !top.has(k)) top.set(k, { name: i.name, rank: n + 1, file: i.img }); });   // two items with the same name: the first one
        const has = k => pets.find(p => norm(p.name) === k), fresh = [...top].filter(([k]) => !seen.has(k) && !has(k)).map(([, x]) => x);
        const todo = [...top].filter(([k, x]) => x.file && (has(k) ? !has(k).img : !seen.has(k))).map(([, x]) => x), n = todo.length; let done = 0, bad = 0;
        await Promise.all(Array.from({ length: 6 }, async () => {
          for (let x; (x = todo.shift());) { try { x.img = await photo('/api/itempic?game=' + GAME + '&f=' + encodeURIComponent(x.file)); } catch (e) { bad++; } tell('Loading photos from Eldorado... ' + (++done) + ' of ' + n); }
        }));
        await idle();
        // Your own photos, prices and ticks stay as they are.
        fresh.forEach(x => { if (!has(norm(x.name))) pets.push({ id: nid(), name: x.name, price: '', on: true, img: '' }); });
        top.forEach((x, k) => { const p = has(k); if (!p) return; p.rank = x.rank; if (x.img && !p.img) { p.img = x.img; p.own = true; delete imgs[p.id]; } });
        if (fresh.length || n) { applyPrices(); refresh(); }
        tell((fresh.length ? fresh.length + ' new from Eldorado: ' + fresh.slice(0, 5).map(x => x.name).join(', ') + (fresh.length > 5 ? ' and more.' : '.') : 'Up to date with Eldorado\'s first ' + PAGES + ' pages.') + (bad ? ' ' + bad + ' photos did not load. Click Generate picture again to retry.' : ''));
        if (pets.some(needs)) await getEldorado();
        // Remember them last, so closing the page halfway never makes another device miss them.
        for (let t = 0; [...top.keys()].some(k => !seen.has(k)); t++) {
          try { top.forEach((x, k) => seen.add(k)); await seenApi({ rev: web.rev, items: [], mine: [...seen].join('\n') }); break; }
          catch (e) { if (e.status !== 409 || t >= 4) throw e; web = await seenApi(); seen = split(web); }   // another device saved at the same time
        }
      } catch (e) { tell('Could not check Eldorado for new items: ' + e.message + '. Your list was kept. Try again in a minute.'); }
      make.disabled = false;
    };
    document.addEventListener('websaved', () => { ready = true; }, { once: true });   // first your saved list; nothing is added until you click
  }
  // ----- Neon and Mega: photos come from Eldorado by themselves, and the first time the page starts with pets that sell well -----
  if (PAGE === 'neon' || PAGE === 'mega') {
    const START = { neon: ['Unicorn', 'Strawberry Hatchlings', 'Kangaroo', 'Turtle', 'Candicorn', 'Cow', 'Munchkin Cat', 'Strawberry Shortcake Bat Dragon'],
      mega: ['Unicorn', 'Bunny Swirl', 'Pupcake', 'Harp Seal', 'Chocolate Dutch Guinea Pig', 'Dango Penguins', 'Dragonfruit Fox', 'Munchkin Cat', 'Kangaroo', 'Candicorn'] }[PAGE];
    const tell = t => { $('m').textContent = t; }; let filling = false;
    const bare = () => pets.filter(p => p.on && !p.img && norm(p.name));
    async function fill() {
      if (filling || !bare().length) return; filling = true; tell('Loading photos from Eldorado...');
      let end = false, error = ''; const tried = new Set(); names().catch(e => { error = e.message; }).finally(() => { end = true; });
      for (;;) {   // each photo as soon as its name is there
        const last = end, todo = bare().filter(p => !tried.has(norm(p.name)) && (exact(p.name) || {}).src);
        for (const p of todo) {
          const k = norm(p.name); tried.add(k); let img = ''; try { img = await photo(exact(p.name).src); } catch (e) {}
          const now = pets.find(q => norm(q.name) === k); if (img && now && !now.img) { now.img = img; now.own = true; delete imgs[now.id]; refresh(); }
        }
        if (!bare().some(p => !tried.has(norm(p.name))) || last) break;
        if (!todo.length) await new Promise(r => setTimeout(r, 300));
      }
      const left = bare().map(p => p.name); filling = false;
      tell(left.length ? 'No photo for: ' + left.join(', ') + (error ? ' (' + error + ')' : '') + '. Check the spelling, or add your own.' : '');
    }
    $('use').addEventListener('click', fill);
    document.addEventListener('websaved', async () => {
      let seen = ''; try { seen = localStorage.getItem(PAGE + 'start'); localStorage.setItem(PAGE + 'start', '1'); } catch (e) {}
      if (!pets.length && !seen) { START.forEach((name, i) => pets.push({ id: nid(), name, price: '', on: true, img: '', rank: i + 1 })); refresh(); fill(); await idle(); getEldorado(); } else fill();
    }, { once: true });
  }
  open.onclick = () => { box.hidden = !box.hidden; open.setAttribute('aria-expanded', !box.hidden); if (!box.hidden) { field.focus(); ready(); } };
  const ready = async () => { try { if (!complete) { say('Loading names from Eldorado...'); await names(); if ($('ap-say').textContent.startsWith('Loading names')) say('Type a name, then tap the photo to add it.'); hits(); } return true; } catch (e) { say('Could not load the names: ' + e.message + '. Try again in a minute.'); return false; } };
  let wait; field.oninput = () => { clearTimeout(wait); wait = setTimeout(hits, 200); };
  box.onsubmit = async e => {
    e.preventDefault(); const q = field.value.trim(); if (!q) return say('Type a name first.');
    let x = exact(q), ok; if (!x) { const all = ready().then(v => { ok = v; }); while (!x && ok === undefined) { await Promise.race([all, new Promise(r => setTimeout(r, 200))]); x = exact(q); } if (!x && !ok) return; }   // go on as soon as this name is there
    if (field.value.trim() !== q) return;   // you typed something else, or tapped a photo, while the names were loading
    if (x) return add(x);
    const f = search(q); hits();
    if (f.length === 1) return add(f[0]);
    say(f.length ? 'Which one? Tap its photo.' : 'Nothing on Eldorado is called "' + q + '". Check the spelling.');
  };
}

// ---------- Undo and Redo: ticks, prices, names, photos, added and deleted items. Kept until this tab is closed ----------
{
  const PAGE = document.querySelector('script[data-page]').dataset.page, KEY = 'undo|' + WHO + '|' + PAGE, MAX = 30, WORD = ['adm', 'neon', 'mega'].includes(PAGE) ? 'pet' : 'item';
  const undo = document.createElement('button'), redo = document.createElement('button');
  undo.type = redo.type = 'button'; undo.id = 'un-do'; redo.id = 're-do'; undo.textContent = '\u21b6 Undo'; redo.textContent = 'Redo \u21b7'; undo.title = 'Take back your last change'; redo.title = 'Do it again';
  $('none').after(undo, redo);
  let back = [], forth = [], held = false, run = null;
  try { back = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) {}
  const FIELDS = ['name', 'price', 'on', 'hand', 'img'], val = (p, f) => f === 'on' || f === 'hand' ? !!p[f] : String(p[f] || '');
  const snap = () => new Map(pets.map((p, i) => [p.id, { ...p, at: i }]));
  let cur = snap();
  const paint = () => { undo.disabled = !back.length; redo.hidden = !forth.length; };
  const keep = () => { back = back.slice(-MAX); for (;;) { try { sessionStorage.setItem(KEY, JSON.stringify(back)); break; } catch (e) { if (!back.length) break; back = back.slice(Math.ceil(back.length / 2)); } } paint(); };

  // How to get from "now" back to "old": set = old values, put = deleted items, cut = added items.
  function compare(old, now, all) {
    const e = { t: Date.now(), set: [], put: [], cut: [] };
    old.forEach((p, id) => {
      const q = now.get(id); if (!q) return e.put.push(p);
      let f = FIELDS.filter(k => val(p, k) !== val(q, k));
      if (!all && !val(p, 'price') && !q.hand) f = f.filter(k => k !== 'price' && k !== 'hand');   // the first price or photo came by itself
      if (!all && !val(p, 'img')) f = f.filter(k => k !== 'img');
      if (!f.length) return;
      const was = {}; f.forEach(k => { was[k] = p[k]; }); if ('price' in was || 'hand' in was) Object.assign(was, { price: p.price, usd: p.usd, hand: p.hand }); if ('img' in was) was.own = p.own;
      e.set.push([id, q.name, was]);
    });
    now.forEach((q, id) => { if (!old.has(id)) e.cut.push([id, q.name]); });
    return e.set.length || e.put.length || e.cut.length ? e : null;
  }
  // One click can save many times (a price update): keep that as one step.
  function join(a, b) {
    b.set.forEach(([id, name, was]) => { if (a.cut.some(c => c[0] === id)) return; const s = a.set.find(x => x[0] === id); if (s) { s[1] = name; s[2] = { ...was, ...s[2] }; } else a.set.push([id, name, was]); });
    b.put.forEach(p => { const c = a.cut.findIndex(x => x[0] === p.id); if (c >= 0) return a.cut.splice(c, 1); const s = a.set.find(x => x[0] === p.id); a.set = a.set.filter(x => x !== s); a.put.push({ ...p, ...(s ? s[2] : {}) }); });
    a.cut.push(...b.cut); a.t = b.t;
  }
  function record() {
    if (held) return;
    const now = snap(), e = compare(cur, now); cur = now; if (!e) return;
    const last = back[back.length - 1], one = x => x && x.set.length === 1 && !x.put.length && !x.cut.length ? x.set[0][0] + Object.keys(x.set[0][2]).sort().join() : '';
    const update = busy && !e.put.length && !e.cut.length && e.set.every(([id, , was]) => !now.get(id).hand && Object.keys(was).every(k => ['price', 'usd', 'hand'].includes(k)));   // the running price update, not you
    if (update && run && back.includes(run)) { join(run, e); return keep(); }
    if (update) { back.push(run = e); const w = setInterval(() => { if (!busy) { clearInterval(w); run = null; } }, 300); return keep(); }
    if (last && one(last) && one(last) === one(e) && !('on' in e.set[0][2]) && e.t - last.t < 2000) join(last, e);   // still typing
    else back.push(e);
    forth = []; keep();
  }
  function apply(e) {
    const old = snap(), same = (id, name) => pets.find(p => p.id === id && norm(p.name) === norm(name)) || pets.find(p => norm(p.name) === norm(name)) || pets.find(p => p.id === id);
    const out = new Set(e.cut.map(([id, name]) => same(id, name))); pets = pets.filter(p => !out.has(p)); out.forEach(p => { if (p) { delete imgs[p.id]; if (p.id < BASE.length) gone.push(p.id); } });
    [...e.put].sort((a, b) => a.at - b.at).forEach(({ at, ...p }) => { if (pets.some(q => q.id === p.id)) p.id = nid(); delete imgs[p.id]; gone = gone.filter(i => i !== p.id); pets.splice(at, 0, p); });
    e.set.forEach(([id, name, was]) => { const p = same(id, name); if (!p) return; Object.assign(p, was); if ('img' in was) delete imgs[p.id]; });
    try { localStorage.setItem(PAGE === 'adm' ? 'maker3del' : PAGE + 'del', JSON.stringify(gone)); } catch (x) {}
    $('q').value = ''; held = true; try { save(); list(); draw(); } finally { held = false; }
    cur = snap(); return compare(old, cur, true);
  }
  const say = (first, e) => {
    const n = (x, one, many) => x ? x + ' ' + (x === 1 ? one : many) : '', on = e.set.filter(s => 'on' in s[2]), pr = e.set.filter(s => 'price' in s[2]), other = e.set.filter(s => !('on' in s[2]) && !('price' in s[2]));
    $('m').textContent = first + [n(e.put.length, WORD + ' put back', WORD + 's put back'), n(e.cut.length, WORD + ' taken out', WORD + 's taken out'), n(on.length, 'tick changed back', 'ticks changed back'), n(pr.length, 'price changed back', 'prices changed back'), n(other.length, WORD + ' changed back', WORD + 's changed back')].filter(Boolean).join(', ') + '.';
  };
  const step = (from, to, first) => {
    if (busy && run && from[from.length - 1] === run) { $('m').textContent = 'Prices are still loading. Try again when they are done.'; return; }
    const e = from.pop(); if (!e) return; const other = apply(e); if (other) to.push(other); say(first, e); keep();
  };
  undo.onclick = () => step(back, forth, 'Undone: '); redo.onclick = () => step(forth, back, 'Done again: ');
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); undo.click(); } });
  document.addEventListener('fromweb', () => { cur = snap(); });
  const saved = save; save = function () { saved(); record(); };
  paint();
}
