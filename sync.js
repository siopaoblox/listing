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
  box.innerHTML = '<span role="status"></span><button type="button" id="who-in">Sign in</button><button type="button" id="who-up">Sign up</button><b id="who-name"></b><button type="button" id="who-reset">Family passwords</button><button type="button" id="who-out">Sign out</button>';
  document.querySelector('.bar').after(box);
  const [note, signIn, signUp, whose, family, leave] = box.children;
  let whoName = ''; try { whoName = localStorage.getItem('who-name') || ''; } catch (e) {}
  whose.textContent = WHO ? 'List: ' + (WHO === 'main' ? 'Main list' : whoName) : ''; whose.style.cssText = 'padding:0 6px;color:#c4a6ff';
  const paint = () => { const on = !!WHO && code !== null; signIn.hidden = signUp.hidden = on; whose.hidden = leave.hidden = !on; family.hidden = !on || WHO !== 'main' || !code; };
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

  // ---------- sign in, sign up ----------
  async function account(body) {
    const r = await fetch('/api/account', { method: body ? 'POST' : 'GET', headers: code ? { 'x-code': encodeURIComponent(code) } : {}, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'HTTP ' + r.status), { status: r.status });
    return j;
  }
  const forget = used => { try { if (get(CODEKEY, null) === used) localStorage.removeItem(CODEKEY); } catch (e) {} };   // not when another tab just signed in
  async function open(tab) {
    const D = window.top.document; if (D.getElementById('who-box')) return;   // neon and mega are one page: ask once
    const wrap = D.createElement('div'); wrap.id = 'who-box'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'who-title');
    wrap.innerHTML = `<style>
#who-box{position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,8,16,.82);font:500 15px/1.45 system-ui,sans-serif;color:#f2f2ff}
#who-box form{box-sizing:border-box;width:100%;max-width:420px;max-height:100%;overflow:auto;padding:22px;border-radius:18px;background:#1e1e30;border:1px solid #3d3d5c}
#who-box h2{margin:0 0 4px;padding:0;font-size:20px;background:none;color:#fff}#who-box p{margin:0 0 12px;color:#b9b9d6}
#who-box nav{display:flex;gap:6px;margin:0 0 16px;padding:4px;border-radius:14px;background:#14141f}
#who-box button{flex:1;width:100%;min-height:46px;margin:0;padding:0 12px;border:1px solid #3d3d5c;border-radius:12px;background:#28283f;color:#f2f2ff;font:600 15px/1.2 system-ui,sans-serif;text-align:center;cursor:pointer}
#who-box nav button{min-height:40px;border-color:transparent;background:transparent}#who-box nav button[aria-pressed=true]{background:#3a3a5a}
#who-box button:hover{background:#34344f}#who-box button:focus-visible,#who-box input:focus-visible,#who-box select:focus-visible{outline:2px solid #c4a6ff;outline-offset:2px}
#who-box button.go{margin-top:16px;background:#7c3aed;border-color:#7c3aed}#who-box button.no{margin-top:8px;background:transparent}
#who-box label{display:block;margin-top:10px;font-weight:600}#who-box label.tick{display:flex;gap:8px;align-items:center;font-weight:500}
#who-box input:not([type=checkbox]),#who-box select{box-sizing:border-box;display:block;width:100%;min-height:44px;margin:4px 0 0;padding:0 12px;border:1px solid #3d3d5c;border-radius:12px;background:#14141f;color:#fff;font:500 16px system-ui,sans-serif}
#who-box input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#7c3aed}#who-box [hidden]{display:none!important}#who-box span[role=status]{display:block;margin-top:10px;color:#ffd23f}
</style><form><h2 id="who-title"></h2><p></p><nav aria-label="Account"><button type="button" data-t="in">Sign in</button><button type="button" data-t="up">Sign up</button><button type="button" data-t="owner">Owner</button></nav>
<label data-f="name">Your name<input name="username" type="text" maxlength="30" autocomplete="username" autocapitalize="words"></label>
<label data-f="who">Who forgot their password?<select><option value="">Choose a person</option></select></label>
<label data-f="pw"><span></span><input name="password" type="password" maxlength="200"></label>
<label data-f="code">Family code<input name="family-code" type="password" maxlength="200" autocomplete="off"></label>
<label class="tick" data-f="pw"><input type="checkbox" data-c="show"> Show what I type</label>
<label class="tick" data-f="copy"><input type="checkbox" data-c="copy" checked> Start with a copy of the main list</label>
<button class="go"></button><button type="button" class="no">Not now</button><span role="status"></span></form>`;
    const q = s => wrap.querySelector(s), form = q('form'), msg = q('span[role=status]'), go = q('.go'), name = q('[name=username]'), pw = q('[name=password]'), fam = q('[name=family-code]'), sel = q('select');
    let pc = false;
    const TEXT = {
      in: ['Sign in', 'Open your own list on this device.', 'Sign in', 'Password', ['name', 'pw']],
      up: ['Sign up', 'Get your own pictures, prices and design. Nobody else can change them.', 'Make my list', 'Make a password (8 or more characters)', ['name', 'pw', 'code', 'copy']],
      owner: ['Owner', 'Only the owner of the website can open the main list.', 'Open the main list', 'Owner password', ['pw']],
      reset: ['Family passwords', 'Give someone a new password. Their list stays the same.', 'Save new password', 'New password (8 or more characters)', ['who', 'pw']]
    };
    const show = t => {
      tab = t; const x = TEXT[t], f = pc ? x[4].filter(i => i !== 'code' && !(t === 'owner' && i === 'pw')) : x[4];
      q('h2').textContent = x[0]; q('p').textContent = x[1]; go.textContent = x[2]; q('[data-f=pw] span').textContent = x[3]; msg.textContent = '';
      wrap.querySelectorAll('[data-f]').forEach(e => { e.hidden = !f.includes(e.dataset.f); });
      q('nav').hidden = t === 'reset'; wrap.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
      pw.autocomplete = t === 'up' || t === 'reset' ? 'new-password' : 'current-password'; pw.value = '';
      const first = [name, sel, pw].find(e => !e.closest('[hidden]') && !e.value) || go; first.focus();
    };
    wrap.querySelectorAll('nav button').forEach(b => { b.onclick = () => show(b.dataset.t); });
    q('[data-c=show]').onchange = e => { pw.type = fam.type = e.target.checked ? 'text' : 'password'; };
    q('.no').onclick = () => wrap.remove();
    wrap.onkeydown = e => { if (e.key === 'Escape') wrap.remove(); };
    form.onsubmit = async e => {
      e.preventDefault(); if (go.disabled) return;
      if (tab === 'reset' && !sel.value) { msg.textContent = 'Choose a person first.'; return; }
      go.disabled = true; msg.textContent = tab === 'up' ? 'Making your list...' : 'One moment...';
      try {
        const p = await account({ do: tab, name: tab === 'reset' ? sel.value : name.value, password: pw.value, code: fam.value.trim(), copy: q('[data-c=copy]').checked });
        if (tab === 'reset') { pw.value = ''; msg.textContent = 'Saved. Tell ' + p.name + ' the new password.'; }
        else {
          try { localStorage.setItem('who', p.id); localStorage.setItem('who-name', p.name); localStorage.setItem(CODEKEY, JSON.stringify(p.pass)); } catch (x) { throw new Error('This browser cannot remember you: its storage is full or off.'); }
          window.top.location.reload(); return;
        }
      } catch (x) { msg.textContent = x.message; }
      go.disabled = false;
    };
    if (WHO && WHO !== 'main') name.value = whoName;
    D.body.append(wrap); show(tab);
    try {
      const a = await account(); pc = a.pc;
      if (tab === 'reset') { (a.names || []).forEach(n => { const o = D.createElement('option'); o.textContent = n; sel.append(o); }); if (sel.options.length < 2) { msg.textContent = 'Nobody has signed up yet.'; go.disabled = true; } }
      else if (pc) show(tab);
    } catch (e) { if (tab === 'reset') msg.textContent = e.message; }
  }
  signIn.onclick = () => open(WHO === 'main' ? 'owner' : 'in'); signUp.onclick = () => open('up'); family.onclick = () => open('reset');
  leave.onclick = () => { if (changed() && !window.top.confirm('Your last changes are not saved on the web yet. Sign out anyway?')) return; try { ['who', 'who-name', CODEKEY].forEach(k => localStorage.removeItem(k)); } catch (e) {} window.top.location.reload(); };
  // Tell the owner while the main list has no password of its own.
  if (WHO === 'main') document.addEventListener('websaved', async () => { try { const a = await account(); if (!a.pc && !a.locked) { const w = document.createElement('span'); w.style.color = '#ffd23f'; w.textContent = 'The main list is not locked yet: add OWNER_PASSWORD on Render.'; box.append(w); } } catch (e) {} }, { once: true });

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
    saveHere(); document.dispatchEvent(new Event('fromweb')); list(); draw(); priceNew();   // fromweb: not your own change, so Undo leaves it alone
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
    saveHere(); document.dispatchEvent(new Event('fromweb')); setLast(j.rev, sigs, text);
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
    if (!WHO) { code = null; paint(); say('Sign in to see and save your own list.', true); open('in'); return; }   // nothing is saved before that
    running = true; say('Saving on web...'); const used = code;
    try {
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
      if (e.status === 401) { code = null; forget(used); paint(); say('Sign in to see and save your own list.', true); open(WHO === 'main' ? 'owner' : 'in'); }
      else say('Not saved on web: ' + e.message + '. Your items are still saved in this browser.', true);
    }
    running = false;
    if (again) { again = false; later(); }
  }

  box.onsubmit = e => e.preventDefault();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && code !== null) later(); });
  if (code === null) code = '';   // your own PC needs no password; the website answers "sign in"
  paint(); sync();
}
