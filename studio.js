// Design buttons for every picture page: background, watermark, prices and lines, see-through photos, StarPets photos.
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
<div class="st-row"><button type="button" data-p="bg" aria-expanded="false">Background</button><button type="button" data-p="wm" aria-expanded="false">Watermark</button><button type="button" data-p="more" aria-expanded="false">Prices and lines</button><button type="button" id="st-star" hidden></button><span id="st-say" role="status"></span></div>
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
    const far = i => Math.max(Math.abs(d[i * 4] - R), Math.abs(d[i * 4 + 1] - G), Math.abs(d[i * 4 + 2] - B));
    // Already see-through, or not a plain background (a real scene): leave it alone.
    if (edge.some(i => d[i * 4 + 3] < 200) || edge.filter(i => far(i) < 22).length < edge.length * .75) { cuts.set(im, im); return im; }
    const gone = new Uint8Array(N), fill = (from, limit) => {
      const s = [], got = []; from.forEach(i => { if (!gone[i] && far(i) < limit) { gone[i] = 1; s.push(i); } });
      while (s.length) { const i = s.pop(), x = i % W; got.push(i); for (const n of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (n >= 0 && n < N && !gone[n] && far(n) < limit) { gone[n] = 1; s.push(n); } }
      return got;
    };
    fill(edge, 20);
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
    fillStar();
    const t = ++turn, on = pets.filter(p => p.on), all = [bgImage(), ...on.map(load)];
    all.forEach(q => { if (q && !here.has(q)) q.then(i => here.set(q, i)); });
    if (all.some(q => q && !here.has(q))) { const [b, ...g] = all.map(q => q && here.get(q)); render(on, b, g, true); }
    const [back, ...got] = await Promise.all(all); if (t === turn) render(on, back, got);
  })();
  // Download waits until every photo is in the picture.
  const download = $('dl').onclick;
  $('dl').onclick = async e => { let w; do { w = last; await w; } while (w !== last); download.call($('dl'), e); };
  function render(on, back, got, early) {
    const cv = $('cv'), g = cv.getContext('2d'), W = 1920, H = 1080; cv.width = W; cv.height = H; cv.classList.toggle('st-see', st.clear);
    if (!st.clear) { g.fillStyle = st.bg; g.fillRect(0, 0, W, H); }
    if (back && !st.clear) { const k = Math.max(W / back.width, H / back.height); g.drawImage(back, (W - back.width * k) / 2, (H - back.height * k) / 2, back.width * k, back.height * k); }
    if (!on.length) return;
    let cols = 1, s = 0; for (let c = 1; c <= on.length; c++) { const k = Math.min((W - 24) / c / 155, (H - 24) / Math.ceil(on.length / c) / 128); if (k > s) { s = k; cols = c; } }
    const rows = Math.ceil(on.length / cols), same = PAGE === 'adm', w = same ? 155 * s : (W - 24) / cols, h = same ? 128 * s : (H - 24) / rows, x0 = (W - cols * w) / 2, y0 = (H - rows * h) / 2;
    s = Math.min(w / 155, h / 128);
    const halo = st.bg === PLAIN.bg && !st.pic && !st.clear && !light(st.price) ? PLAIN.bg : light(st.price) ? '#000000' : '#ffffff';
    const words = (text, x, y, size, room) => { g.font = 'bold ' + Math.round(size) + 'px Arial,sans-serif'; g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = halo; g.fillStyle = st.price; g.strokeText(text, x, y, room); g.fillText(text, x, y, room); };
    on.forEach((p, i) => {
      const x = x0 + (i % cols) * w, y = y0 + Math.floor(i / cols) * h, raw = got[i], ps = 32 * s * st.priceSize / 100;
      if (raw) { const im = st.cut ? cutOut(raw) : raw, k = Math.min(w * .96 / im.width, h * .96 / im.height); g.drawImage(im, x + (w - im.width * k) / 2, y + (h - im.height * k) / 2, im.width * k, im.height * k); }
      if ((!raw && !early) || st.names) { g.textAlign = 'center'; words(p.name, x + w / 2, raw ? y + 17 * s : y + h / 2, (raw ? 13 : 16) * s, w - 8 * s); g.textAlign = 'left'; }
      if (st.lines) { g.strokeStyle = st.lineColor; g.lineWidth = 4; g.strokeRect(x, y, w, h); }
      words(p.price, x + 7 * s, y + h - 9 * s, ps, w - 14 * s);
    });
    const mark = st.wmText.trim();
    if (st.wm && mark) {   // repeated so it can't simply be cropped off
      g.save(); g.font = 'bold ' + st.wmSize + 'px Arial,sans-serif'; const fit = Math.min(1, W / 4 * .92 / g.measureText(mark).width);
      g.font = 'bold ' + st.wmSize * fit + 'px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = st.wmStrong / 100; g.lineWidth = 3; g.strokeStyle = light(st.wmColor) ? '#000' : '#fff'; g.fillStyle = st.wmColor;
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { g.save(); g.translate(W * (k + .3 + (r % 2) * .4) / 4, H * (r + .5) / 4); g.rotate(-.35); g.strokeText(mark, 0, 0); g.fillText(mark, 0, 0); g.restore(); }
      g.restore();
    }
  }

  // ---------- StarPets photos on the Adopt Me page (Pet Wear and Toys already have them; StarPets has no MM2 or Brainrot) ----------
  const SP = new Map(), OLD = 'myphotos-' + PAGE, fromStar = p => String(p.img || '').startsWith('/api/pic?'), builtIn = p => p.id < BASE.length && !p.own;
  function fillStar() {
    if (!SP.size) return;
    pets.forEach(p => {
      const f = SP.get(norm(p.name)), u = f ? '/api/pic?f=' + encodeURIComponent(f) : '';
      if (u ? (!p.img || fromStar(p) || builtIn(p)) && p.img !== u : fromStar(p)) { p.img = u; delete imgs[p.id]; }
    });
  }
  const backup = () => { try { return JSON.parse(localStorage.getItem(OLD)); } catch (e) { return null; } };
  const starName = () => { $('st-star').textContent = backup() ? 'Back to my own photos' : 'Use StarPets photos'; };
  if (PAGE === 'adm') {
    const list0 = list; list = function () { fillStar(); list0(); };
    fetch('/api/photos').then(r => r.json()).then(j => {
      if (!j.items) throw new Error(j.error);
      j.items.forEach(x => SP.set(norm(x.name), x.img)); starName(); $('st-star').hidden = false; list(); draw();
    }).catch(() => say('StarPets photos are not available right now.'));
    $('st-star').onclick = () => {
      const old = backup(); let n = 0;
      if (old) {
        pets.forEach(p => { const o = old[norm(p.name)]; if (o && (!p.img || fromStar(p))) { p.img = o.img; p.own = o.own; delete imgs[p.id]; n++; } });
        localStorage.removeItem(OLD); say('Your own photos are back: ' + n + '.');
      } else {
        const mine = {}, swap = pets.filter(p => SP.has(norm(p.name)) && p.img && !fromStar(p) && !builtIn(p));
        swap.forEach(p => { mine[norm(p.name)] = { img: p.img, own: !!p.own }; });
        try { localStorage.setItem(OLD, JSON.stringify(mine)); } catch (e) { return say('Type your save code first, so your own photos are kept on the web.'); }
        swap.forEach(p => { p.img = ''; p.own = false; delete imgs[p.id]; });
        const none = pets.filter(p => !SP.has(norm(p.name))).map(p => p.name);
        say(swap.length + ' photos changed to StarPets.' + (none.length ? ' Not on StarPets: ' + none.join(', ') + '.' : ''));
      }
      starName(); fillStar(); save(); list(); draw();
    };
  }

  // ---------- the same design on every device ----------
  let timer, busySync = false;
  const later = () => { if (connected) { clearTimeout(timer); timer = setTimeout(share, 1500); } };
  async function call(body) {
    let code = ''; try { code = JSON.parse(localStorage.getItem('websave-code')) || ''; } catch (e) {}
    const r = await fetch('/api/saved?page=style', { method: body ? 'POST' : 'GET', headers: { 'x-code': encodeURIComponent(code) }, body: body && JSON.stringify(body) });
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
  paint(); draw();
}
