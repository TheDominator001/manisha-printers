/* Storage in Supabase, over its web API. Same methods as LocalStore in js/store.js.
   supabase/setup.sql makes the tables, the rules for who may do what, and the functions called here.
   Nothing in this file is a secret: the database itself refuses what a visitor may not do. */
const Store = (() => {
  const url = CONFIG.supabaseUrl.trim().replace(/\/+$/, ''), key = CONFIG.supabaseKey.trim();
  const role = () => { try { return JSON.parse(atob(key.split('.')[1])).role; } catch { return ''; } };
  if (!key || !url) return LocalStore;
  if (/^sb_secret_/.test(key) || role() === 'service_role') { console.error('js/config.js holds a SECRET key. Remove it, and make a new secret key in Supabase. Use the publishable key here.'); return LocalStore; }

  const LISTS = ['products', 'categories', 'offers', 'pages'], { read, write, fill } = LocalStore;
  const WORDS = { price_changed: 'price', not_ready: 'The shop is still being set up. Please send your order on WhatsApp.', too_many: 'Too many requests from this connection. Wait a while, or send it on WhatsApp.', bad_order: 'Something in the order is not right. Check your name, number and address.', bad_payment: 'That does not look like a transaction ID. It is usually 12 digits.', offline: 'We could not reach the shop. Check your internet and try again.', login: 'Your login has ended. Log in again.' };
  let user = read('login', null), owner = false, was = {}; // was: what the server has, so that only changes are sent

  class Refused extends Error { constructor(code, status) { super(code); this.status = status; } }
  async function call(path, { method = 'GET', body, token, headers = {}, raw } = {}) {
    let r; const stop = new AbortController(), timer = setTimeout(() => stop.abort(), raw ? 120000 : 15000);
    try { r = await fetch(url + path, { method, signal: stop.signal, headers: { apikey: key, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(raw || body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: raw || (body === undefined ? undefined : JSON.stringify(body)) }); }
    catch { throw new Refused('offline', 0); } finally { clearTimeout(timer); }
    const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch { }
    if (!r.ok) throw new Refused(j?.message || j?.msg || j?.error_description || 'offline', r.status);
    return j;
  }

  /* ---------- Login ---------- */
  const keep = s => { user = s && { token: s.access_token, renew: s.refresh_token, until: Date.now() + num(s.expires_in) * 1000 }; write('login', user); if (!user) owner = false; };
  let renewing = null;
  async function token() {
    if (!user) return '';
    if (user.until - Date.now() > 60000) return user.token;
    user = read('login', null); if (!user) { owner = false; return ''; } // another tab may have renewed it or logged out
    if (user.until - Date.now() > 60000) return user.token;
    renewing = renewing || call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: user.renew } }).then(keep, e => { if (e.status >= 400 && e.status < 500) keep(null); throw e; }).finally(() => { renewing = null; });
    await renewing; return user.token;
  }
  /* Requests as the owner when logged in, otherwise as a visitor */
  async function ask(path, o = {}) {
    let t = ''; try { t = await token(); } catch (e) { if (user) throw e; }
    if (o.owner && !t) { owner = false; throw new Refused('login', 401); }
    try { return await call(path, { ...o, token: t }); } catch (e) { if (e.status === 401 && t) { keep(null); throw new Refused('login', 401); } throw e; }
  }
  const rpc = (name, body) => ask('/rest/v1/rpc/' + name, { method: 'POST', body });
  /* Runs a step, puts the reason in Store.problem when it fails */
  const attempt = async (f, bad = false) => { store.problem = ''; try { return await f(); } catch (e) { store.problem = WORDS[e.message] || (e.status ? `It could not be saved. The server said: ${e.message}` : WORDS.offline); if (!e.status && e.message !== 'offline') console.error(e); return bad; } };

  /* ---------- Shop content ---------- */
  const split = v => { const { owner: hidden, ...rest } = v; return [rest, hidden || {}]; }; // the owner's private email never goes in the public part
  function unpack(d) {
    const o = {}; was = {};
    for (const l of LISTS) { o[l] = d[l].map(r => r.data); was[l] = new Map(d[l].map(r => [r.id, { pos: r.pos, text: JSON.stringify(r.data) }])); }
    o.home = fill(d.shop.home, DEFAULTS.home); o.settings = fill({ ...d.shop.settings, ...(d.shop.private ? { owner: d.shop.private } : {}) }, DEFAULTS.settings);
    return o;
  }
  async function load() {
    store.stale = false;
    try {
      const d = await rpc('load_shop', {}); owner = !!user && d.owner; store.ready = !!d.shop.settings;
      if (!store.ready) { was = {}; return store.loaded = copyOf(DEFAULTS); }
      if (!owner) write('copy', d);
      return store.loaded = unpack(d);
    } catch (e) { if (e.message === 'login') return load(); console.error(e); owner = false; store.stale = true; const d = read('copy', null); return store.loaded = d ? unpack(d) : copyOf(DEFAULTS); }
  }
  async function save(doc, value) {
    if (!owner) throw new Refused('login', 401);
    const upsert = rows => ask('/rest/v1/shop?on_conflict=name', { owner: true, method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    if (doc === 'settings') { const [open, hidden] = split(value); await upsert([{ name: 'settings', data: open }, { name: 'private', data: hidden }]); return true; }
    if (doc === 'home') { await upsert([{ name: 'home', data: value }]); return true; }
    const old = was[doc] || new Map(), now = new Map(value.map((v, pos) => [v.id, { pos, text: JSON.stringify(v), v }])), put = [];
    for (const [id, x] of now) { const o = old.get(id); if (!o || o.text !== x.text) put.push({ id, pos: x.pos, data: x.v }); else if (o.pos !== x.pos) put.push({ id, pos: x.pos }); }
    await ask('/rest/v1/rpc/save_list', { owner: true, method: 'POST', body: { list: doc, put, gone: [...old.keys()].filter(id => !now.has(id)) } });
    was[doc] = new Map([...now].map(([id, x]) => [id, { pos: x.pos, text: x.text }])); return true;
  }

  /* ---------- Files ---------- */
  const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf' }, KEPT = /^(jpe?g|png|webp|gif|pdf|cdr|ai|psd|eps|svg|tiff?|zip)$/;
  const newId = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const send = (bucket, path, blob, type, o = {}) => ask(`/storage/v1/object/${bucket}/${path}`, { ...o, method: 'POST', raw: blob, headers: { 'Content-Type': type, 'Cache-Control': 'max-age=31536000' } });
  const blobOf = data => { const [head, body] = data.split(','), s = atob(body), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Blob([b], { type: /data:([^;]+)/.exec(head)[1] }); };
  /* Private files open through links that work for one hour */
  async function sign(files) {
    const paths = [...new Set(files.map(f => f.path).filter(Boolean))]; if (!paths.length) return;
    const l = await ask('/storage/v1/object/sign/artwork', { owner: true, method: 'POST', body: { expiresIn: 3600, paths } }), at = new Map(l.filter(x => x.signedURL).map(x => [x.path, url + '/storage/v1' + x.signedURL]));
    files.forEach(f => { if (at.has(f.path)) f.file = at.get(f.path); });
  }
  const bare = l => (l || []).map(f => ({ name: f.name, path: f.path || '' }));
  const row = (kind, r) => { const { at, ...x } = r; return { ...x, ...(at ? { at: new Date(at).toISOString() } : {}), ...(kind === 'orders' ? { pay: pay(r.pay), items: r.items.map(i => ({ ...i, files: bare(i.files) })) } : { files: bare(r.files) }) }; };
  const pay = p => ({ state: p.state, ref: p.ref, shot: p.shot });
  const mine = () => read('mine', {}); // secret keys of the orders placed in this browser

  const store = {
    ...LocalStore, remote: true, ready: true, loaded: null, load,
    save: (doc, value) => attempt(() => save(doc, value)),
    async reset(doc) { return await store.save(doc, DEFAULTS[doc]) ? copyOf(DEFAULTS[doc]) : S[doc]; },

    list: kind => attempt(async () => {
      const l = (await ask(`/rest/v1/${kind}?select=*&order=at.desc&limit=500`, { owner: true })).map(r => ({ ...r, at: Date.parse(r.at) }));
      l.forEach(r => { if (r.pay?.shot) r.pay.photo = { path: r.pay.shot }; });
      await sign(l.flatMap(r => [...(r.files || []), ...(r.items || []).flatMap(i => i.files), ...(r.pay?.photo ? [r.pay.photo] : [])])); return l;
    }, null),
    waiting: kind => attempt(async () => (await ask(`/rest/v1/${kind}?select=id&status=eq.New&limit=500`, { owner: true })).length, 0),
    add: (kind, r) => attempt(async () => {
      const x = row(kind, r), body = owner ? x : { kind: x.kind, name: x.name, phone: x.phone, email: x.email, fields: x.fields, files: x.files };
      if (kind === 'enquiries' && !/^[0-9a-f-]{36}$/.test(x.id)) delete x.id;
      await ask('/rest/v1/' + kind, { method: 'POST', body, headers: { Prefer: 'return=minimal' } }); return true;
    }),
    update: (kind, id, change) => attempt(async () => { await ask(`/rest/v1/${kind}?id=eq.${encodeURIComponent(id)}`, { owner: true, method: 'PATCH', body: change.pay ? { ...change, pay: pay(change.pay) } : change, headers: { Prefer: 'return=minimal' } }); return true; }),
    remove: (kind, id) => attempt(async () => { await ask(`/rest/v1/${kind}?id=eq.${encodeURIComponent(id)}`, { owner: true, method: 'DELETE' }); return true; }),

    place: o => attempt(async () => {
      const r = await rpc('place_order', { o: { name: o.name, phone: o.phone, email: o.email, how: o.how, address: o.address, note: o.note, code: o.code, total: o.total, items: o.items.map(i => ({ pid: i.pid, sel: i.sel, colour: (i.lines.find(l => l.startsWith('Colour: ')) || '').slice(8), answers: i.answers, files: bare(i.files) })) } });
      write('mine', { ...mine(), [r.id]: r.key }); return r.id;
    }, ''),
    order: id => attempt(async () => { const k = mine()[id]; return k ? rpc('get_order', { order_id: id, order_key: k }) : null; }, null),
    claim: (id, ref, file) => attempt(async () => !!await rpc('claim_payment', { order_id: id, order_key: mine()[id], ref, shot: file?.path || '' })),

    upload: async (file, max) => {
      const b = blobOf(await shrink(file, max)), path = newId() + '.jpg';
      if (!await attempt(async () => { await send('pictures', path, b, 'image/jpeg', { owner: true }); return true; })) throw new Error(store.problem);
      return `${url}/storage/v1/object/public/pictures/${path}`;
    },
    /* The original file is kept for printing. Too large or another kind: noted by name, to be sent on WhatsApp. */
    attach: async file => {
      const ext = (/\.([a-z0-9]+)$/i.exec(file.name)?.[1] || '').toLowerCase(), path = `${newId()}.${ext}`, none = { name: file.name, src: '' };
      if (!KEPT.test(ext) || file.size > 15e6 || !await attempt(async () => { await send('artwork', path, file, TYPES[ext] || 'application/octet-stream'); return true; })) return none;
      let src = ''; if (/^image\//.test(TYPES[ext])) try { src = await shrink(file, 160); } catch { } return { name: file.name, src, path };
    },

    hasOwner: () => true, isOwner: () => owner && !!user,
    login: (email, password) => attempt(async () => {
      try { keep(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } })); } catch (e) { if (e.status === 400) { store.problem = 'That email or password is not right. Try again.'; return false; } throw e; }
      await load(); if (store.stale) { keep(null); throw new Refused('offline', 0); }
      if (!owner) { keep(null); store.problem = 'This login is not the shop owner.'; return false; }
      if (!store.ready) { for (const d of [...LISTS, 'home', 'settings']) await save(d, DEFAULTS[d]); await load(); } // first login: the sample shop goes into the empty database
      return true;
    }),
    logout() { const t = user?.token; keep(null); if (t) call('/auth/v1/logout?scope=local', { method: 'POST', token: t }).catch(() => { }); load().then(s => { S = s; redraw(); }); },
    setPass: password => attempt(async () => { await ask('/auth/v1/user', { owner: true, method: 'PUT', body: { password } }); return true; }),
  };
  return store;
})();
