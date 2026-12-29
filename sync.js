// Keeps the items and photos of a picture page saved on the web, so every device shows the same ones.
// Loaded at the end of every picture page. Uses their pets, imgs, save, list, draw, getEldorado.
{
  const PAGE = document.currentScript.dataset.page, BASEKEY = 'websave-' + PAGE, CODEKEY = 'websave-code';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let code = get(CODEKEY, null);
  // What this device had at the last sync: { rev, sigs: {key: signature}, mine }. del = items deleted here and not sent yet.
  let last = get(BASEKEY, null), del = new Set(get(BASEKEY + '-del', []));

  const box = document.createElement('form');
  box.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0';
  box.innerHTML = '<input type="password" placeholder="Your save code" aria-label="Your save code" autocomplete="current-password"><button>Save on web</button><span role="status"></span><button type="button">Disconnect this device</button>';
  document.querySelector('.bar').after(box);
  const [field, connect, note, leave] = box.children;
  const paint = () => { field.hidden = connect.hidden = code !== null; leave.hidden = !code; };
  const say = (t, bad) => { note.textContent = t; note.style.color = bad ? '#ffd23f' : '#3cf0c5'; };

  // An item is recognised by its name; a second one with the same name gets #2.
  const keyed = items => { const m = new Map(); items.forEach(p => { const n = norm(p.name) || '-'; let k = n; for (let i = 2; m.has(k); i++) k = n + '#' + i; m.set(k, p); }); return m; };
  const builtIn = p => p.id !== undefined && p.id < BASE.length && !p.own;
  // StarPets photos (/api/pic) are not saved: every device loads those by itself.
  const imgOf = p => builtIn(p) || String(p.img).startsWith('/api/pic?') ? '' : p.img || '';
  // Pet Wear and Toys put their own top 50 on a new device; those are not items you added.
  const fromTop = (p, k) => typeof place !== 'undefined' && place.has(k) && !p.own;
  // Prices only change when you type one or click the button, so every price change is shared.
  const sig = p => JSON.stringify([p.name, !!p.on, imgOf(p), String(p.price || ''), p.hand ? 1 : 0]);
  // Devices that last synced before that (no v:2) are compared the old way once: then Eldorado prices did not count.
  const sigOld = p => JSON.stringify([p.name, !!p.on, imgOf(p), p.usd > 0 ? '' : String(p.price || ''), ...(p.hand ? [1] : [])]);
  const same = (p, k) => (last.v === 2 ? sig : sigOld)(p) === last.sigs[k];
  const mine = $('mine');
  const changed = () => !last || del.size > 0 || mine.value !== last.mine || [...keyed(pets)].some(([k, p]) => !same(p, k));
  const setLast = (rev, sigs, text) => { last = { v: 2, rev, sigs, mine: text }; put(BASEKEY, last); };

  let known = new Set(keyed(pets).keys()), timer;
  const later = () => { clearTimeout(timer); timer = setTimeout(() => busy ? later() : sync(), 1500); };   // wait for a running price update, then save once
  const saveHere = save;
  save = function () {
    saveHere();
    const keys = new Set(keyed(pets).keys());
    known.forEach(k => { if (!keys.has(k)) del.add(k); });
    keys.forEach(k => del.delete(k));
    known = keys; put(BASEKEY + '-del', [...del]);
    if (code !== null && changed()) later();
  };
  mine.addEventListener('input', () => { if (code !== null) later(); });

  async function call(body) {
    const r = await fetch('/api/saved?page=' + PAGE + '&who=' + WHO, { method: body ? 'POST' : 'GET', headers: { 'x-code': encodeURIComponent(code || '') }, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'HTTP ' + r.status), { status: r.status });
    return j;
  }

  // ---------- whose lists are these? Asked once on every device ----------
  async function people(body) {
    const r = await fetch('/api/people', { method: body ? 'POST' : 'GET', headers: { 'x-code': encodeURIComponent(code || '') }, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'HTTP ' + r.status), { status: r.status });
    return j;
  }
  function choose(all) {
    const D = window.top.document; if (D.getElementById('who-box')) return;   // neon and mega are one page: ask once
    const wrap = D.createElement('div'); wrap.id = 'who-box'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'Whose list is this?');
    wrap.innerHTML = `<style>
#who-box{position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,8,16,.82);font:500 15px/1.45 system-ui,sans-serif;color:#f2f2ff}
#who-box form{box-sizing:border-box;width:100%;max-width:420px;max-height:100%;overflow:auto;padding:22px;border-radius:18px;background:#1e1e30;border:1px solid #3d3d5c}
#who-box h2{margin:0 0 4px;padding:0;font-size:20px;background:none;color:#fff}#who-box p{margin:0 0 14px;color:#b9b9d6}
#who-box button{display:block;width:100%;min-height:46px;margin:0 0 8px;padding:0 16px;border:1px solid #3d3d5c;border-radius:12px;background:#28283f;color:#f2f2ff;font:600 15px/1.2 system-ui,sans-serif;text-align:left;cursor:pointer}
#who-box button:hover{background:#34344f}#who-box button:focus-visible,#who-box input:focus-visible{outline:2px solid #c4a6ff;outline-offset:2px}
#who-box button.go{margin:12px 0 0;background:#7c3aed;border-color:#7c3aed;text-align:center}#who-box button.no{margin:8px 0 0;background:transparent;text-align:center}
#who-box hr{border:0;border-top:1px solid #3d3d5c;margin:16px 0}#who-box label{display:flex;gap:8px;align-items:center;margin-top:10px}
#who-box input[type=text]{box-sizing:border-box;width:100%;min-height:44px;padding:0 12px;border:1px solid #3d3d5c;border-radius:12px;background:#14141f;color:#fff;font:inherit}
#who-box input[type=checkbox]{width:18px;height:18px;accent-color:#7c3aed}#who-box [hidden]{display:none!important}#who-box span[role=status]{display:block;margin-top:10px;color:#ffd23f}
</style><form><h2>Whose list is this?</h2><p>Everyone has their own pictures, prices and design. This device remembers your choice.</p><div></div><hr><b>New person</b><input type="text" maxlength="30" placeholder="Your name" aria-label="Your name" style="margin-top:8px"><label><input type="checkbox" checked> Start with a copy of the main list</label><button class="go">Add me</button><button type="button" class="no" hidden>Cancel</button><span role="status"></span></form>`;
    const form = wrap.querySelector('form'), rows = wrap.querySelector('div'), name = wrap.querySelector('input[type=text]'), copy = wrap.querySelector('input[type=checkbox]'), msg = wrap.querySelector('span'), go = wrap.querySelector('.go'), no = wrap.querySelector('.no');
    const pick = p => { try { localStorage.setItem('who', p.id); localStorage.setItem('who-name', p.name); } catch (e) { msg.textContent = 'This browser cannot remember your choice: its storage is full or off.'; return; } window.top.location.reload(); };
    [{ id: 'main', name: 'Main list' }, ...all].forEach(p => {
      const b = D.createElement('button'); b.type = 'button'; b.textContent = p.name + (p.id === 'main' ? ' (owner only)' : '') + (p.id === WHO ? ' - open now' : '');
      b.onclick = () => { if (p.id !== 'main' || WHO === 'main' || window.top.confirm('The main list belongs to the owner. Are you the owner?')) pick(p); }; rows.append(b);
    });
    form.onsubmit = async e => { e.preventDefault(); if (go.disabled) return; go.disabled = true; msg.textContent = 'Making your lists...'; try { pick(await people({ name: name.value, copy: copy.checked })); } catch (x) { msg.textContent = x.message; } go.disabled = false; };
    if (WHO) { no.hidden = false; no.onclick = () => wrap.remove(); }
    D.body.append(wrap); (rows.querySelector('button') || name).focus();
  }
  const whose = document.createElement('button'); whose.type = 'button'; whose.id = 'who-open'; whose.hidden = !WHO;
  let whoName = ''; try { whoName = localStorage.getItem('who-name') || ''; } catch (e) {}
  whose.textContent = 'List: ' + (WHO === 'main' ? 'Main list' : whoName) + ' (switch)'; box.append(whose);
  whose.onclick = async () => { try { choose((await people()).people); } catch (e) { say('Could not open the names: ' + e.message, true); } };

  // Put the web copy together with whatever was changed on this device.
  function merge(web) {
    const here = keyed(pets), there = keyed(web.items), out = [], sigs = {};
    let next = Math.max(BASE.length - 1, ...pets.map(p => p.id)) + 1;
    there.forEach((w, k) => {
      const orig = !w.own && !w.img && BASE.find(b => norm(b.name) === k);
      sigs[k] = sig(w);
      if (del.has(k)) return;
      const p = here.get(k);
      if (p && last && !same(p, k)) return out.push(p);          // changed here: keep mine
      if (!p) return out.push(orig ? { ...orig, ...w, id: orig.id, img: orig.img } : { ...w, id: next++ });
      const img = orig ? orig.img : w.img || (!last || String(p.img).startsWith('/api/pic?') ? p.img : '');
      if (img !== p.img) delete imgs[p.id];
      out.push(Object.assign(p, { name: w.name, on: w.on, own: w.own || !last && p.own, hand: !!w.hand, img, price: w.price, usd: w.usd }));
    });
    here.forEach((p, k) => {
      if (there.has(k)) return;
      if (last ? !same(p, k) : !web.rev || !builtIn(p) && !fromTop(p, k)) out.push(p);   // new here; otherwise it was deleted on another device
    });
    pets = out;
    if (last ? mine.value === last.mine : web.mine) mine.value = web.mine;
    try { localStorage.setItem(PAGE === 'adm' ? 'mine' : PAGE + 'mine', mine.value); } catch (e) {}
    BASE.forEach(b => { const has = pets.some(p => p.id === b.id); gone = gone.filter(i => i !== b.id); if (!has) gone.push(b.id); });
    try { localStorage.setItem(PAGE === 'adm' ? 'maker3del' : PAGE + 'del', JSON.stringify(gone)); } catch (e) {}
    known = new Set(keyed(pets).keys());
    setLast(web.rev, sigs, web.mine);
    saveHere(); list(); draw(); priceNew();
  }
  // Items that just arrived need an Eldorado price; wait for the running price check first.
  function priceNew() { const t = setInterval(() => { if (busy) return; clearInterval(t); if (typeof missing === 'undefined' || pets.some(needs)) getEldorado(); }, 1000); }

  async function push() {
    const sent = keyed(pets), text = mine.value, gone1 = [...del];
    const items = [...sent.values()].map(p => ({ name: p.name, price: p.price, on: !!p.on, usd: p.usd || 0, rank: p.rank || 0, own: !!p.own, hand: !!p.hand, img: imgOf(p) }));
    const j = await call({ rev: last.rev, items, mine: text }), sigs = {};
    let i = 0;
    sent.forEach((p, k) => {
      const was = items[i], url = j.urls[i++];
      if (url && was.img !== url && p.img === was.img) p.img = url;   // from now on the photo comes from the web, so it no longer fills this browser
      sigs[k] = sig({ ...was, img: url || was.img });
    });
    gone1.forEach(k => del.delete(k)); put(BASEKEY + '-del', [...del]);
    saveHere(); setLast(j.rev, sigs, text);
  }

  // While you type in the item list it is not rebuilt, so nothing moves or closes under your cursor. It is brought up to date when you leave it.
  const typing = () => { const a = document.activeElement; return !!a && a.type === 'text' && $('list').contains(a); };
  const rebuild = list; let waiting = false, pressed = false;
  list = function () { if (typing() || pressed) waiting = true; else { waiting = false; rebuild(); } };
  const catchUp = () => setTimeout(() => { if (waiting && !pressed && !typing()) list(); }, 80);
  document.addEventListener('pointerdown', e => { pressed = true; if (typing() && e.target.type !== 'text') document.activeElement.blur(); }, true);
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { pressed = false; catchUp(); }, true));
  $('list').addEventListener('focusout', catchUp);

  let running = false, again = false;
  async function sync() {
    if (code === null) return;
    if (running) { again = true; return; }
    running = true; say('Saving on web...');
    try {
      if (!WHO) { choose((await people()).people); say('Choose whose list this is.', true); running = again = false; return; }   // nothing is saved before that
      for (let n = 0; ; n++) {
        const web = await call();
        if (last && web.rev < last.rev) last = null;   // the web copy was reset: join both instead of deleting here
        if (!last || web.rev !== last.rev || last.v !== 2) merge(web);
        if (!changed()) break;
        try { await push(); } catch (e) { if (e.status === 409 && n < 4) continue; throw e; }
        if (!changed() || n >= 4) break;
      }
      const pics = pets.filter(p => p.img).length;
      say('Saved on web: ' + pets.length + ' items, ' + pics + ' pictures.');
      document.dispatchEvent(new Event('websaved'));   // studio.js shares the design after this
    } catch (e) {
      if (e.status === 401) { code = null; try { localStorage.removeItem(CODEKEY); } catch (x) {} paint(); say(field.dataset.tried ? 'Wrong save code. Try again.' : 'Type your save code to see your saved pictures here.', true); }
      else say('Not saved on web: ' + e.message + '. Your items are still saved in this browser.', true);
    }
    running = false;
    if (again) { again = false; later(); }
  }

  box.onsubmit = e => { e.preventDefault(); if (!field.value) return; code = field.value; field.value = ''; field.dataset.tried = 1; put(CODEKEY, code); paint(); sync(); };
  leave.onclick = () => { code = null; try { localStorage.removeItem(CODEKEY); } catch (e) {} paint(); say('Not connected. New changes stay in this browser only.', true); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && code !== null) later(); });
  if (code === null) code = '';   // your own PC needs no code; the website answers "code needed"
  paint(); sync();
}
