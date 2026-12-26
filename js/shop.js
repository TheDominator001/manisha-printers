/* The customer side: header, menus, pages, cart, checkout and payment. */
let S = null, cart = [], stopGallery = null, flyFrom = null;

/* ---------- Finding things ---------- */
const catOf = id => S.categories.find(c => c.id === id);
const prodOf = id => S.products.find(p => p.id === id);
const liveCats = () => S.categories.filter(c => c.on);
const live = p => p.on && catOf(p.cat)?.on;
const inCat = (c, g) => S.products.filter(p => p.on && p.cat === c && (!g || p.group === g));
const tag = p => (p.tag ? `<em class="tag ${p.tag === 'NEW' ? 'new' : 'hot'}">${esc(p.tag)}</em>` : '');

/* ---------- Prices. A selection is { opt:[index per option], qty:index, w, h } ---------- */
const at = (list, i) => list[Math.min(Math.max(0, i | 0), list.length - 1)];
const area = s => Math.max(1, num(s.w) * num(s.h));
function priceOf(p, sel) {
  const q = at(p.qtys, sel.qty) || { n: 1, off: 0 };
  const unit = p.price + p.options.reduce((a, o, i) => a + num(at(o.values, sel.opt?.[i])?.p), 0);
  const each = Math.max(0, unit * (1 - num(q.off) / 100)) * (p.unit === 'sqft' ? area(sel) : 1);
  return { each: Math.round(each * 100) / 100, qty: q.n, total: Math.round(each * q.n) };
}
const lowest = p => {
  const unit = p.price + p.options.reduce((a, o) => a + Math.min(0, ...o.values.map(v => num(v.p))), 0);
  return Math.round(unit * (1 - Math.max(0, ...p.qtys.map(q => num(q.off))) / 100) * 100) / 100;
};
const fromPrice = p => (p.price > 0 ? `From ${inr(lowest(p))} ${p.unit === 'sqft' ? 'a sq ft' : 'each'}` : 'Ask for a price');
const linesOf = (p, sel) => [...(p.unit === 'sqft' ? [`${num(sel.w)} × ${num(sel.h)} ft`] : []), ...p.options.map((o, i) => o.values.length ? `${o.name}: ${at(o.values, sel.opt?.[i]).n}` : '').filter(Boolean), ...(Art.colours(p)[sel.col] ? [`Colour: ${Art.colours(p)[sel.col][0]}`] : [])];

/* ---------- Search, also used by the chat box to suggest designs.
   docs/BACKEND.md explains how to swap this for an AI match on a server. ---------- */
const STOP = new Set('a an and the for of in to my me we i with need want some print printing printed please under below rs rupees'.split(' '));
function findProducts(text, limit = 60) {
  const cap = /(?:under|below|within|upto|up to|₹|rs\.?)\s*₹?\s*(\d+)/i.exec(text);
  const words = text.toLowerCase().replace(/[₹\d]+/g, ' ').split(/[^a-zऀ-ॿ]+/).filter(w => w.length > 1 && !STOP.has(w)).map(w => w.replace(/(ies)$/, 'y').replace(/s$/, ''));
  if (!words.length && !cap) return [];
  const all = S.products.filter(live).map(p => { const c = catOf(p.cat); return { p, name: p.name.toLowerCase(), cat: c.name.toLowerCase(), rest: `${p.desc} ${c.groups.find(g => g.id === p.group)?.name} ${Art.colours(p).map(x => x[0])} ${p.label}`.toLowerCase() }; });
  const hit = (x, w) => (x.name.includes(w) ? 3 : 0) + (x.cat.includes(w) ? 2 : 0) + (x.rest.includes(w) ? 2 : 0);
  const rare = words.map(w => Math.log(1 + all.length / (1 + all.filter(x => hit(x, w)).length)) ** 2); // a word few products have says more than a common one
  return all.map(x => {
    let s = words.length ? words.reduce((a, w, i) => a + hit(x, w) * rare[i], 0) : 1; const p = x.p;
    if (cap && p.price && lowest(p) > +cap[1]) s = 0;
    return [s && s + (p.featured ? .3 : 0), p];
  }).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
}

/* ---------- WhatsApp ---------- */
const wa = text => { const n = S.settings.contact.whatsapp.replace(/\D/g, ''); return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ''; };
const waLink = (text, words, cls = 'btn wa') => (wa(text) ? `<a class="${cls}" href="${esc(wa(text))}" target="_blank" rel="noopener">${WA}${words}</a>` : '');

/* ---------- Small pieces ---------- */
const btn = (words, href, cls = '') => (words && link(href) ? `<a class="btn ${cls}" href="${esc(link(href))}"${/^http/i.test(href) ? ' target="_blank" rel="noopener"' : ''}>${esc(words)}</a>` : '');
const tile = p => `<a class="tile" href="#p-${esc(p.id)}"><span class="pic">${Art.tile(p)}${tag(p)}</span><b>${esc(p.name)}</b><small>${fromPrice(p)}</small></a>`;
const tiles = l => `<div class="tiles">${l.map(tile).join('')}</div>`;
const fld = (words, id, o = {}) => `<label class="f" for="${id}">${words}${o.hint ? `<small>${o.hint}</small>` : ''}${o.type === 'area' ? `<textarea class="t" id="${id}" maxlength="${o.max || 1500}">${esc(o.val)}</textarea>` : `<input class="t" id="${id}" type="${o.type || 'text'}" value="${esc(o.val)}" maxlength="${o.max || 120}" ${o.attr || 'autocomplete="off"'}>`}</label>`;
const upField = (id, words, hint, accept = 'image/*,.pdf,.cdr,.ai,.psd') => `<div class="upbox" data-up="${id}"><div class="drop">${icon('up', 24)}<span>${words}</span><small>${hint}</small><input type="file" id="${id}" accept="${accept}" multiple aria-label="${words}"></div><div class="files" id="${id}-list"></div></div>`;
const nameF = id => fld('Your name', id, { attr: 'autocomplete="name"', max: 60 });
const phoneF = id => fld('WhatsApp number', id, { type: 'tel', attr: 'autocomplete="tel"', max: 20 });

/* Files a customer attaches: { name, src: small picture to show, path: where the server keeps it } */
const uploads = {};
function drawFiles(id) { const e = $(id + '-list'); if (e) e.innerHTML = (uploads[id] || []).map((f, i) => `<span>${f.src ? `<img src="${esc(picture(f.src))}" alt="">` : ''}${esc(f.name)}<button type="button" data-rmfile="${id}" data-i="${i}" aria-label="Remove ${esc(f.name)}">${icon('x', 16)}</button></span>`).join('') + ((uploads[id] || []).some(f => !f.src && !f.path) ? '<small>This file is noted by name. Please send the file itself on WhatsApp.</small>' : ''); }
async function addFiles(id, list) {
  const have = uploads[id] = uploads[id] || [];
  const send = [...($(id)?.closest('form')?.querySelectorAll('button:not([type=button])') || [])], box = $(id + '-list'); // nothing is sent while a file is on its way
  send.forEach(b => { b.disabled = true; }); if (Store.remote && box) box.insertAdjacentHTML('beforeend', '<small role="status">Uploading. Please wait.</small>');
  for (const f of [...list].slice(0, 3 - have.length)) have.push(await Store.attach(f));
  send.forEach(b => { b.disabled = false; }); drawFiles(id);
}
document.addEventListener('change', e => { const b = e.target.closest?.('[data-up]'); if (b && e.target.type === 'file') { addFiles(b.dataset.up, e.target.files).then(() => { e.target.value = ''; }); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-rmfile]'); if (b) { uploads[b.dataset.rmfile].splice(+b.dataset.i, 1); drawFiles(b.dataset.rmfile); } });

/* Half-filled forms survive a reload. */
const formKey = f => 'form-' + f.dataset.keep;
document.addEventListener('input', e => { const f = e.target.closest('form[data-keep]'); if (f) Store.session.set(formKey(f), JSON.stringify([...f.querySelectorAll('input[id]:not([type=file]),textarea[id],select[id]')].map(x => [x.id, /checkbox|radio/.test(x.type) ? x.checked : x.value]))); });
function refill(f) { if (!f) return; let v = []; try { v = JSON.parse(Store.session.get(formKey(f))) || []; } catch { } for (const [id, x] of v) { const e = $(id); if (e && f.contains(e)) typeof x === 'boolean' ? e.checked = x : e.value = x; } }
const forget = f => { Store.session.set(formKey(f), null); f.reset(); };
/* checks = [[id, ok, message]]; returns true when all pass, else shows the first problem */
function check(form, checks) {
  form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  const bad = checks.find(c => !c[1]), err = form.querySelector('.err'); err.textContent = bad ? bad[2] : '';
  if (bad) { const e = $(bad[0]); e?.setAttribute('aria-invalid', 'true'); e?.focus(); }
  return !bad;
}
const val = id => $(id).value.trim();
const FULL = 'This browser’s storage is full, so it could not be saved. Remove an attached photo and try again.';
const notSaved = () => Store.problem || FULL;

/* ---------- Header and menus ---------- */
const logo = () => { const s = S.settings.shop, pic = picture(s.logo[0]); return `<a class="logo" href="#home" aria-label="${esc(s.name)}, home">${pic ? `<img src="${esc(pic)}" alt="">` : Art.logo()}<span><b>${esc(s.name)}</b><small>${esc(s.since)}</small></span></a>`; };
const columns = c => c.groups.map(g => { const l = inCat(c.id, g.id); return l.length ? `<div><a class="gh" href="#c-${esc(c.id)}--${esc(g.id)}">${esc(g.name)}</a>${l.slice(0, 9).map(p => `<a href="#p-${esc(p.id)}">${esc(p.name)}${tag(p)}</a>`).join('')}${l.length > 9 ? `<a class="more" href="#c-${esc(c.id)}--${esc(g.id)}">All ${l.length}</a>` : ''}</div>` : ''; }).join('');
const promo = c => (c.promo.on ? `<div class="promo" style="background:${colour(c.promo.bg)}"><b>${esc(c.promo.title)}</b><p>${esc(c.promo.text)}</p>${btn(c.promo.btn, c.promo.link, 'sm')}</div>` : '');

function drawHeader() {
  const cs = liveCats(), strip = S.home.strip.filter(Boolean);
  $('strip').innerHTML = strip.map(s => `<span>${esc(s)}</span>`).join(''); $('strip').hidden = !strip.length;
  $('top').innerHTML = `<div class="wrap hrow"><button class="round burger" id="burger" aria-label="Open menu" aria-expanded="false">${icon('menu', 24)}</button>${logo()}
    <form class="find" id="find" role="search"><input id="findT" type="search" placeholder="Search wedding cards, banners, bill books" aria-label="Search products" maxlength="80" autocomplete="off"><button aria-label="Search">${icon('search')}</button></form>
    <div class="hact">${waLink('Hello, I have a question about printing.', 'WhatsApp us', 'hlink')}<a class="hlink" href="#cart">${icon('cart')}Cart <i id="count"></i></a></div></div>
    <nav class="nav" aria-label="Products"><ul class="wrap">
      <li class="has"><a href="#all" aria-expanded="false">All Products ${icon('down', 16)}</a><div class="mega allp"><div class="wrap"><div class="side">${cs.map((c, i) => `<a href="#c-${esc(c.id)}" data-side="${i}" class="${i ? '' : 'on'}">${esc(c.name)}${icon('right', 16)}</a>`).join('')}</div>${cs.map((c, i) => `<div class="pane" data-pane="${i}" ${i ? 'hidden' : ''}><div class="cols">${columns(c)}</div></div>`).join('')}</div></div></li>
      ${cs.map(c => `<li class="has"><a href="#c-${esc(c.id)}" aria-expanded="false">${esc(c.short || c.name)}</a><div class="mega"><div class="wrap"><div class="cols">${columns(c)}</div>${promo(c)}</div></div></li>`).join('')}
      <li><a href="#quote">Quote</a></li><li><a href="#samples">Samples</a></li><li><a href="#contact">Contact</a></li></ul></nav>`;
  $('drawer').innerHTML = `<div class="dhead">${logo()}<button class="round" id="drawerX" aria-label="Close menu">${icon('x', 24)}</button></div>
    ${cs.map(c => `<details name="cats"><summary>${esc(c.name)}${icon('down')}</summary><a class="allof" href="#c-${esc(c.id)}">See all ${esc((c.short || c.name).toLowerCase())}</a>${c.groups.map(g => { const l = inCat(c.id, g.id); return l.length ? `<details><summary>${esc(g.name)}${icon('down', 16)}</summary>${l.map(p => `<a href="#p-${esc(p.id)}">${esc(p.name)}${tag(p)}</a>`).join('')}</details>` : ''; }).join('')}</details>`).join('')}
    <a class="dl" href="#gallery">Photo gallery</a><a class="dl" href="#quote">Get a quote</a><a class="dl" href="#samples">Ask for samples</a><a class="dl" href="#contact">Contact</a>`;
  $('count').textContent = cart.length || '';
}
/* Menus open on hover, on keyboard focus with the down arrow, and on the first tap of a touch screen. */
let openLi = null, menuTimer;
const openMenu = li => { if (openLi === li) return; openLi?.classList.remove('open'); openLi?.querySelector('a').setAttribute('aria-expanded', 'false'); openLi = li; li?.classList.add('open'); li?.querySelector('a').setAttribute('aria-expanded', 'true'); };
function wireHeader() {
  const top = $('top');
  top.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const li = e.target.closest('.nav li'); clearTimeout(menuTimer); if (li) menuTimer = setTimeout(() => openMenu(li.classList.contains('has') ? li : null), openLi ? 60 : 130); const s = e.target.closest('[data-side]'); if (s) sidePane(s); });
  top.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(menuTimer); menuTimer = setTimeout(() => openMenu(null), 180); } });
  top.addEventListener('focusin', e => { const s = e.target.closest('[data-side]'); if (s) sidePane(s); if (openLi && !openLi.contains(e.target)) openMenu(null); });
  let touch = false; top.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
  top.addEventListener('click', e => {
    const a = e.target.closest('.has>a'), s = e.target.closest('[data-side]');
    if (touch && a && openLi !== a.parentNode) { e.preventDefault(); openMenu(a.parentNode); return; }
    if (touch && s && !s.classList.contains('on')) { e.preventDefault(); sidePane(s); return; }
    if (e.target.closest('a')) openMenu(null);
    if (e.target.closest('#burger')) drawer(true);
  });
  top.addEventListener('keydown', e => { const a = e.target.closest('.has>a'); if (e.key === 'ArrowDown' && a) { e.preventDefault(); openMenu(a.parentNode); a.parentNode.querySelector('.mega a')?.focus(); } if (e.key === 'Escape' && openLi) { const l = openLi.querySelector('a'); openMenu(null); l.focus(); } });
  document.addEventListener('pointerdown', e => { if (openLi && !top.contains(e.target)) openMenu(null); });
  top.addEventListener('submit', e => { e.preventDefault(); const t = $('findT').value.trim(); if (!t) return; Store.session.set('find', t); location.hash === '#search' ? route() : location.hash = 'search'; });
  $('drawer').addEventListener('click', e => { if (e.target === $('drawer') || e.target.closest('a,#drawerX')) drawer(false); });
}
function sidePane(s) { const box = s.closest('.mega'); box.querySelectorAll('[data-side]').forEach(x => x.classList.toggle('on', x === s)); box.querySelectorAll('[data-pane]').forEach(x => { x.hidden = x.dataset.pane !== s.dataset.side; }); }
const drawer = on => { const d = $('drawer'); on ? d.showModal() : d.open && d.close(); $('burger')?.setAttribute('aria-expanded', on); };

/* ---------- Footer ---------- */
function drawFooter() {
  const h = S.home, c = S.settings.contact, s = S.settings.shop, pl = l => l.map(p => `<a href="#p-${esc(p.id)}">${esc(p.name)}</a>`).join(''), pg = k => S.pages.filter(p => p.on && p.col === k).map(p => `<a href="#page-${esc(p.id)}">${esc(p.title)}</a>`).join('');
  const pickTag = t => { const seen = {}; return S.products.filter(p => live(p) && p.tag === t && !seen[p.cat] && (seen[p.cat] = 1)); };
  const soc = [['Instagram', c.instagram], ['Facebook', c.facebook], ['Justdial', c.justdial], ['Google Maps', c.maps]].filter(x => link(x[1]));
  $('foot').innerHTML = `${h.band.on ? `<section class="band"><div class="wrap"><div><h2>${esc(h.band.title)}</h2><p>${esc(h.band.text)}</p></div>${btn(h.band.btn, h.band.link, 'white')}</div></section>` : ''}
    <section class="trust wrap">${h.trust.map(t => `<div>${icon(I[t.icon] ? t.icon : 'proof', 34)}<p><b>${esc(t.title)}</b>${esc(t.text)}</p></div>`).join('')}</section>
    ${h.signup.on ? `<section class="signup"><form class="wrap" id="signup" novalidate><h2>${esc(h.signup.title)}</h2><div><input class="t" id="su-mail" type="email" placeholder="Your email address" aria-label="Your email address" autocomplete="email" maxlength="120"><button class="btn">Sign up</button></div><p class="err" role="alert"></p></form></section>` : ''}
    <footer><div class="wrap fcols"><div><h3>Popular products</h3>${pl(pickTag('HOT').slice(0, 7))}</div><div><h3>Information</h3>${pg('info')}<a href="#contact">Contact us</a></div><div><h3>Helpful links</h3>${pg('help')}<a href="#samples">Ask for samples</a><a href="#gallery">Photo gallery</a></div><div><h3>What’s new</h3>${pl(pickTag('NEW').slice(0, 7))}</div></div>
    <div class="wrap fend"><div>${logo()}<p>${esc(s.tagline)}</p></div><p class="addr">${esc(s.address)}</p><p class="soc">${soc.map(([n, u]) => `<a href="${esc(link(u))}" target="_blank" rel="noopener">${n}</a>`).join('')}</p></div>
    <div class="wrap fline"><span>© ${new Date().getFullYear()} ${esc(s.name)}</span><a href="#owner">Owner login</a></div></footer>`;
  if ($('signup')) $('signup').onsubmit = async e => { e.preventDefault(); const v = val('su-mail'); if (!check(e.target, [['su-mail', /^\S+@\S+\.\S+$/.test(v), 'Enter an email address like name@example.com.']])) return; await enquire({ kind: 'Sign-up', name: v, email: v }); e.target.reset(); toast('You are on the list'); };
}

/* ---------- Pages ---------- */
const V = {}; // each view returns HTML; V.x.after runs once it is on the page

V.home = () => {
  const h = S.home, hot = S.products.filter(p => live(p) && p.featured), byCat = liveCats().map(c => hot.filter(p => p.cat === c.id)), mix = [];
  for (let i = 0; mix.length < 12 && i < 12; i++) for (const l of byCat) if (l[i] && mix.length < 12) mix.push(l[i]);
  const wall = S.products.filter(p => live(p) && p.tag).filter((p, i) => i % 3 === 1).slice(0, 9);
  return `<section class="hero" style="background:${colour(h.hero.bg)}"><div class="wrap htext"><h1>${esc(h.hero.title)}</h1><div><p>${esc(h.hero.text)}</p><div class="btns">${btn(h.hero.btn, h.hero.link)}${btn(h.hero.btn2, h.hero.link2, 'line')}</div></div></div><div id="hang"></div></section>
  <section class="wrap sec"><h2>What we print</h2><div class="cats">${liveCats().map(c => { const l = inCat(c.id), p = picture(c.photo[0]); return `<a href="#c-${esc(c.id)}" style="background:${colour(c.bg)};color:${colour(c.ink, '#222222')}"><span><b class="${c.serif ? 'serif' : ''}">${esc(c.name)}</b><small>${esc(c.line)}</small></span><span class="cpic">${p ? `<img src="${esc(p)}" alt="">` : (l.length ? Art.tile({ ...(l.find(x => x.featured && !x.design) || l[0]), ground: c.bg }) : '')}</span></a>`; }).join('')}</div></section>
  <section class="wrap sec"><div class="sh"><h2>Popular picks</h2><a href="#all">See all products</a></div>${tiles(mix)}</section>
  ${h.slides.some(s => s.on) ? `<section class="slides" aria-label="Offers"><div class="track" id="track" tabindex="0">${h.slides.filter(s => s.on).map(s => `<div class="slide" style="background:${colour(s.bg, '#d9006f')};color:${colour(s.ink, '#ffffff')}"><div class="wrap"><div><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${btn(s.btn, s.link, 'white')}</div><span class="spic">${picture(s.photo[0]) ? `<img src="${esc(picture(s.photo[0]))}" alt="">` : prodOf(s.product) ? Art.tile(prodOf(s.product)) : ''}</span></div></div>`).join('')}</div><div class="wrap sctl"><button class="round" data-sl="-1" aria-label="Previous">${icon('left')}</button><button class="round" data-sl="1" aria-label="Next">${icon('right')}</button></div></section>` : ''}
  <section class="wrap sec"><div class="sh"><h2>From the shop</h2><a href="#gallery">Open the gallery</a></div><div class="nine">${wallOf(wall)}</div></section>`;
};
V.home.after = () => {
  hang(S.home.gallery.cat);
  const tr = $('track'); if (tr) tr.parentNode.onclick = e => { const b = e.target.closest('[data-sl]'); if (!b) return; const n = tr.children.length, i = Math.round(tr.scrollLeft / tr.clientWidth) + +b.dataset.sl; tr.scrollTo({ left: ((i + n) % n) * tr.clientWidth, behavior: calm ? 'auto' : 'smooth' }); };
};
function hang(cat) {
  const l = inCat(cat), first = l.filter(p => p.design || p.photos.length), show = (first.length >= 4 ? first : [...first, ...l.filter(p => p.featured), ...l]).filter((p, i, a) => a.indexOf(p) === i);
  if ($('hang')) stopGallery = makeGallery($('hang'), show, { onPick: (p, from) => { flyFrom = from; location.hash = 'p-' + p.id; } });
}
const wallOf = l => `<div class="wall">${l.map((p, i) => `<a href="#p-${esc(p.id)}" class="${i % 5 === 0 ? 'bigw' : ''}">${Art.tile(p)}<span><b>${esc(p.name)}</b><i class="btn sm">Order</i></span></a>`).join('')}</div>`;

V.all = () => `<section class="wrap sec first"><h1>All products</h1><p class="lead">Every category, with everything in it.</p>${liveCats().map(c => `<div class="allc"><a class="allh" href="#c-${esc(c.id)}" style="background:${colour(c.bg)};color:${colour(c.ink, '#222222')}"><h2>${esc(c.name)}</h2><span>${inCat(c.id).length} products</span></a><div class="cols">${columns(c)}</div></div>`).join('')}</section>`;

V.c = arg => {
  const [id] = arg.split('--'), c = catOf(id); if (!c?.on) return V.none();
  const opts = {}; inCat(id).forEach(p => p.options.forEach(o => { if (/paper|material|finish|shape/i.test(o.name)) o.values.forEach(v => (opts[o.name] = opts[o.name] || new Set()).add(v.n)); }));
  return `<section class="hero cat" style="background:${colour(c.bg)};color:${colour(c.ink, '#222222')}"><div class="wrap htext"><h1 class="${c.serif ? 'serif' : ''}">${esc(c.name)}</h1><div><p>${esc(c.line)}</p><div class="btns">${btn('Get a quote', '#quote')}${btn('Ask for samples', '#samples', 'line')}</div></div></div><div id="hang"></div></section>
  <div class="chips"><div class="wrap"><div class="chiprow">${c.groups.filter(g => inCat(id, g.id).length).map(g => `<a href="#c-${esc(id)}--${esc(g.id)}">${esc(g.name)}</a>`).join('')}</div></div></div>
  <div class="wrap filters">${Object.entries(opts).map(([n, s]) => `<label>${esc(n)}<select class="t" data-f="${esc(n)}" id="flt-${slug(n)}"><option value="">Any</option>${[...s].map(x => `<option>${esc(x)}</option>`).join('')}</select></label>`).join('')}<label>Sort<select class="t" id="flt-sort"><option value="">As in the shop</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option></select></label></div>
  <div class="wrap" id="groups"></div>`;
};
V.c.after = arg => {
  const [id, gid] = arg.split('--'), c = catOf(id); if (!c?.on) return;
  hang(id);
  const draw = () => {
    const f = [...document.querySelectorAll('[data-f]')].filter(s => s.value).map(s => [s.dataset.f, s.value]), sort = $('flt-sort').value;
    const ok = p => f.every(([n, x]) => p.options.some(o => o.name === n && o.values.some(y => y.n === x)));
    $('groups').innerHTML = c.groups.map(g => { let l = inCat(id, g.id).filter(ok); if (sort) l = [...l].sort((a, b) => (sort === 'low' ? 1 : -1) * (lowest(a) - lowest(b))); return l.length ? `<section class="sec grp" id="g-${esc(g.id)}"><h2>${esc(g.name)}</h2><p class="lead">${esc(g.blurb)}</p>${tiles(l)}</section>` : ''; }).join('') || `<section class="sec"><h2>Nothing matches those choices</h2><p class="lead">Set a filter back to Any, or ask us for it.</p>${btn('Get a quote', '#quote')}</section>`;
  };
  document.querySelector('.filters').onchange = draw; draw();
  if (gid) jumpTo('g-' + gid);
};
const jumpTo = id => requestAnimationFrame(() => $(id)?.scrollIntoView({ block: 'start' }));

V.search = () => { const t = Store.session.get('find') || '', l = findProducts(t); return `<section class="wrap sec first"><h1>${l.length ? `Results for “${esc(t)}”` : `Nothing found for “${esc(t)}”`}</h1>${l.length ? tiles(l) : `<p class="lead">Try a shorter word such as banner, card or box. We may still print it, so ask us.</p>${btn('Get a quote', '#quote')}`}</section>`; };
V.none = () => `<section class="wrap sec first"><h1>This page is not here any more</h1><p class="lead">The product or page may have been removed.</p>${btn('See all products', '#all')}</section>`;
V.gallery = () => `<section class="wrap sec first"><h1>Photo gallery</h1><p class="lead">Point at a picture to order something like it.</p><div class="chiprow" id="gf"><button aria-pressed="true" data-c="">Everything</button>${liveCats().map(c => `<button aria-pressed="false" data-c="${esc(c.id)}">${esc(c.short || c.name)}</button>`).join('')}</div><div id="gw"></div></section>`;
V.gallery.after = () => { const draw = c => { $('gw').innerHTML = wallOf(S.products.filter(p => live(p) && (c ? p.cat === c : p.featured || p.photos.length || p.tag))); }; draw(''); $('gf').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('gf').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(b.dataset.c); }; };

/* Pages written by the owner: a line starting with ## is a heading */
V.page = id => { const p = S.pages.find(x => x.id === id && x.on); if (!p) return V.none(); return `<article class="wrap sec first prose"><h1>${esc(p.title)}</h1>${picture(p.photo[0]) ? `<img src="${esc(picture(p.photo[0]))}" alt="">` : ''}${p.body.split('\n').map(l => l.trim()).filter(Boolean).map(l => (l.startsWith('##') ? `<h2>${esc(l.replace(/^#+\s*/, ''))}</h2>` : `<p>${esc(l)}</p>`)).join('')}</article>`; };

/* ---------- Product page ---------- */
let sel = null, turned = 0;
V.p = id => {
  const p = prodOf(id); if (!p || !live(p)) return V.none();
  const c = catOf(p.cat), g = c.groups.find(x => x.id === p.group), cols = Art.colours(p);
  let kept = null; try { kept = JSON.parse(Store.session.get('sel-' + id)); } catch { }
  sel = kept || { opt: p.options.map(() => 0), qty: 0, w: 6, h: 3, col: 0 }; turned = 0;
  const pills = (name, list, on, f) => `<div class="pills">${list.map((v, i) => `<label><input type="radio" name="${name}" value="${i}" ${i === on ? 'checked' : ''}>${f(v)}</label>`).join('')}</div>`;
  const plus = v => `<span>${esc(v.n)}${num(v.p) && p.price ? `<small>${v.p > 0 ? '+' : '−'}${inr(Math.abs(v.p))}</small>` : ''}</span>`;
  const more = inCat(p.cat, p.group).filter(x => x !== p).slice(0, 4);
  return `<div class="wrap crumbs"><a href="#c-${esc(c.id)}">${esc(c.name)}</a>${icon('right', 14)}<a href="#c-${esc(c.id)}--${esc(p.group)}">${esc(g?.name || '')}</a></div>
  <section class="wrap prod"><div class="see"><div class="show ${Art.tall(p) ? 'tall' : ''}" id="show" style="${Art.tall(p) ? `background:${colour(c.bg)}` : ''}"><div id="flip"></div></div>
    ${Art.hasBack(p) ? `<div class="seg" id="sides"><button aria-pressed="true" data-side2="0">${Art.tall(p) ? 'Front' : 'Photo 1'}</button><button aria-pressed="false" data-side2="1">${Art.tall(p) ? 'Inside' : 'Photo 2'}</button></div>` : ''}
    ${p.photos.length > 2 ? `<div class="thumbs">${p.photos.slice(2).map((s, i) => `<img src="${esc(picture(s))}" alt="${esc(p.name)}, photo ${i + 3}">`).join('')}</div>` : ''}
    <div class="tip"><b>Before we print</b><p>We send you the finished design to check. Printing starts only after you say yes.</p></div></div>
  <form class="buy" id="buy" data-keep="p-${esc(id)}" novalidate><h1 class="${c.serif ? 'serif' : ''}">${esc(p.name)} ${tag(p)}</h1><p class="lead">${esc(p.desc)}</p><p class="pfrom">${fromPrice(p)}</p>
    ${cols.length ? `<fieldset><legend>Colour <span id="colN"></span></legend><div class="pills sw">${cols.map((x, i) => `<label><input type="radio" name="col" value="${i}" ${i === sel.col ? 'checked' : ''} aria-label="${esc(x[0])}"><i style="background:linear-gradient(135deg,${x[1]} 50%,${x[3]} 50%)"></i></label>`).join('')}</div></fieldset>` : ''}
    ${p.unit === 'sqft' ? `<div class="two">${fld('Width in feet', 'pw', { type: 'number', val: sel.w, attr: 'min="0.5" max="200" step="0.5" inputmode="decimal"' })}${fld('Height in feet', 'ph', { type: 'number', val: sel.h, attr: 'min="0.5" max="200" step="0.5" inputmode="decimal"' })}</div>` : ''}
    ${p.options.map((o, i) => (o.values.length ? `<fieldset><legend>${esc(o.name)}</legend>${pills('o' + i, o.values, sel.opt[i] | 0, plus)}</fieldset>` : '')).join('')}
    ${p.qtys.length ? `<fieldset><legend>Quantity</legend>${pills('qty', p.qtys, sel.qty, v => `<span>${num(v.n).toLocaleString('en-IN')}${num(v.off) && p.price ? `<small>${num(v.off)}% off</small>` : ''}</span>`)}</fieldset>` : ''}
    <details class="your" ${p.asks.length ? 'open' : ''}><summary>Your wording and design ${icon('down', 18)}</summary><div class="stack">${p.asks.map((a, i) => fld(esc(a), 'ask' + i, { max: 300 })).join('')}${upField('art', 'Attach a design or photo', 'Up to 3 files. You can also send it later on WhatsApp.')}</div></details>
    <p class="err" role="alert"></p>
    ${p.price > 0 ? `<div class="pay"><p><span id="eachT"></span><b id="totalT"></b></p><button class="btn big">Add to cart</button></div>` : ''}
    <div class="btns alt"><button type="button" class="btn ${p.price > 0 ? 'line' : 'big'}" id="toQuote">Get a quote</button>${waLink(`Hello, I am interested in ${p.name}.`, 'Ask on WhatsApp', 'btn line')}</div></form></section>
  ${more.length ? `<section class="wrap sec"><h2>More in ${esc((g?.name || '').toLowerCase())}</h2>${tiles(more)}</section>` : ''}`;
};
V.p.after = id => {
  const p = prodOf(id); if (!p || !live(p)) return;
  const f = $('buy'), show = $('show'), flip = $('flip');
  refill(f); if (p.unit === 'sqft') { sel.w = num($('pw').value); sel.h = num($('ph').value); } drawFiles('art');
  const faces = () => { flip.innerHTML = `<div class="face">${Art.big(p, 0, sel.col)}</div>` + (Art.hasBack(p) ? `<div class="face back">${Art.big(p, 1, sel.col)}</div>` : ''); if ($('colN')) $('colN').textContent = Art.colours(p)[sel.col][0]; };
  const cost = () => { Store.session.set('sel-' + id, JSON.stringify(sel)); if (!(p.price > 0)) return; const x = priceOf(p, sel); $('totalT').textContent = inr(x.total); $('eachT').textContent = `${x.qty.toLocaleString('en-IN')} × ${inr(x.each)}`; };
  const turn = a => { turned = a; flip.style.transform = `rotateY(${a}deg)`; const b = Math.abs(Math.round(a / 180)) % 2; document.querySelectorAll('[data-side2]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.side2 === b)); };
  faces(); cost();
  if (flyFrom && !calm) { // the sample flies off the line and turns to face you
    const a = flyFrom.rect, b = flip.getBoundingClientRect();
    flip.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.height / b.height}) rotateY(${flyFrom.yaw}deg)` }, { transform: 'translate(0,0) scale(1) rotateY(360deg)' }], { duration: 1100, easing: 'cubic-bezier(.3,.7,.2,1)' });
    show.classList.add('fly'); setTimeout(() => show.classList.remove('fly'), 1100);
  }
  flyFrom = null;
  if (Art.hasBack(p)) {
    $('sides').onclick = e => { const b = e.target.closest('button'); if (b && b.getAttribute('aria-pressed') === 'false') turn(turned + 180); };
    let d = null;
    show.onpointerdown = e => { d = { x: e.clientX, a: turned }; show.setPointerCapture(e.pointerId); };
    show.onpointermove = e => { if (d) { flip.style.transition = 'none'; turn(d.a + (e.clientX - d.x) * .6); } };
    show.onpointerup = show.onpointercancel = () => { if (!d) return; const still = Math.abs(turned - d.a) < 4, to = still ? d.a + 180 : Math.round(turned / 180) * 180; d = null; flip.style.transition = ''; flip.offsetWidth; turn(to); };
  }
  f.onchange = e => { const t = e.target; if (t.type !== 'radio') return; const i = +t.value; if (t.name === 'qty') sel.qty = i; else if (t.name === 'col') { sel.col = i; faces(); } else sel.opt[+t.name.slice(1)] = i; cost(); };
  f.oninput = e => { if (e.target.id === 'pw') sel.w = num(e.target.value); if (e.target.id === 'ph') sel.h = num(e.target.value); if (/^p[wh]$/.test(e.target.id)) cost(); };
  const answers = () => p.asks.map((a, i) => [a, val('ask' + i)]).filter(a => a[1]);
  f.onsubmit = e => {
    e.preventDefault(); if (!(p.price > 0)) return;
    if (p.unit === 'sqft' && !check(f, [['pw', sel.w > 0 && sel.w <= 200, 'Enter a width between 0.5 and 200 feet.'], ['ph', sel.h > 0 && sel.h <= 200, 'Enter a height between 0.5 and 200 feet.']])) return;
    cart.push({ pid: id, sel: copyOf(sel), answers: answers(), files: uploads.art || [] });
    if (!Store.saveCart(cart)) { cart.pop(); f.querySelector('.err').textContent = FULL; return; }
    uploads.art = []; Store.session.set(formKey(f), null); Store.session.set('sel-' + id, null); $('count').textContent = cart.length; location.hash = 'cart';
  };
  $('toQuote').onclick = () => { Store.session.set('form-quote', JSON.stringify([['q-what', p.name], ['q-qty', String(at(p.qtys, sel.qty)?.n || '')], ['q-more', [...linesOf(p, sel), ...answers().map(a => a.join(': '))].join('\n')]])); uploads['q-file'] = uploads.art || []; location.hash = 'quote'; };
};

/* ---------- Cart and checkout ---------- */
const cartRows = () => cart.map(l => { const p = prodOf(l.pid); return p && live(p) && p.price > 0 ? { l, p, ...priceOf(p, l.sel), lines: linesOf(p, l.sel) } : null; }).filter(Boolean);
const ship = (sub, how) => { const d = S.settings.delivery; return how === 'delivery' && d.fee > 0 && !(d.freeAbove > 0 && sub >= d.freeAbove) ? num(d.fee) : 0; };
function discount(code, rows) {
  const o = S.offers.find(x => x.on && x.code && x.code.toLowerCase() === code.trim().toLowerCase()); if (!code.trim()) return { off: 0 };
  if (!o || !inDates(o)) return { off: 0, err: 'That code is not running now. Check the spelling.' };
  const base = rows.filter(r => !o.cat || r.p.cat === o.cat).reduce((a, r) => a + r.total, 0);
  if (!base) return { off: 0, err: `This code is for ${catOf(o.cat)?.name || 'other products'} only.` };
  if (base < num(o.min)) return { off: 0, err: `This code needs an order of ${inr(o.min)} or more.` };
  return { off: Math.min(base, Math.round(o.type === 'flat' ? num(o.value) : base * num(o.value) / 100)), code: o.code };
}
const rowHtml = (r, i, rm) => `<div class="li"><a class="th" href="#p-${esc(r.p.id)}">${Art.tile(r.p, r.l.sel.col)}</a><div><b>${esc(r.p.name)}</b><p>${r.lines.map(esc).join('<br>')}</p>${r.l.answers.map(a => `<p>${esc(a[0])}: ${esc(a[1])}</p>`).join('')}${r.l.files.length ? `<p>${r.l.files.length} file${r.l.files.length > 1 ? 's' : ''} attached</p>` : ''}${rm ? `<button class="quiet" data-rm="${i}">Remove</button>` : ''}</div><div class="amt"><b>${inr(r.total)}</b><small>${r.qty.toLocaleString('en-IN')} × ${inr(r.each)}</small></div></div>`;
V.cart = () => {
  const rows = cartRows(); cart = rows.map(r => r.l); Store.saveCart(cart); $('count').textContent = cart.length || '';
  if (!rows.length) return `<section class="wrap sec first"><h1>Your cart is empty</h1><p class="lead">Pick a product, choose the paper and quantity, and it lands here.</p>${btn('See all products', '#all')}</section>`;
  return `<section class="wrap sec first cartp"><div><h1>Your cart</h1><div id="rows">${rows.map((r, i) => rowHtml(r, i, true)).join('')}</div></div><aside class="sum"><p><span>Total</span><b>${inr(rows.reduce((a, r) => a + r.total, 0))}</b></p><small>Delivery and offers are added on the next page.</small>${btn('Go to checkout', '#checkout', 'big')}<a class="quiet" href="#all">Keep shopping</a></aside></section>`;
};
V.cart.after = () => { if ($('rows')) $('rows').onclick = e => { const b = e.target.closest('[data-rm]'); if (!b) return; const i = +b.dataset.rm, [old] = cart.splice(i, 1); Store.saveCart(cart); route(); toast('Removed from the cart', () => { cart.splice(i, 0, old); Store.saveCart(cart); if (location.hash === '#cart') route(); }); }; };

V.checkout = () => {
  const rows = cartRows(), d = S.settings.delivery; if (!rows.length) return V.cart();
  return `<section class="wrap sec first cartp"><form class="stack" id="co" data-keep="checkout" novalidate><h1>Checkout</h1>
    <div class="two">${nameF('co-name')}${phoneF('co-phone')}</div>${fld('Email, if you want', 'co-mail', { type: 'email', attr: 'autocomplete="email"' })}
    <fieldset><legend>How do you want it?</legend><div class="pills">${d.pickup || !d.deliver ? `<label><input type="radio" name="how" id="how-p" value="pickup" checked><span>Collect from the shop</span></label>` : ''}${d.deliver ? `<label><input type="radio" name="how" id="how-d" value="delivery" ${d.pickup ? '' : 'checked'}><span>Deliver it</span></label>` : ''}</div></fieldset>
    <div id="addrBox" class="stack">${fld('Delivery address with PIN code', 'co-addr', { type: 'area', max: 400 })}<p class="hint">${esc(d.note)}</p></div>
    ${fld('Anything we should know', 'co-note', { type: 'area', max: 600 })}<p class="err" role="alert"></p><button class="btn big">Place order and pay</button></form>
    <aside class="sum">${rows.map((r, i) => rowHtml(r, i)).join('')}<form id="cf" class="code"><input class="t" id="co-code" placeholder="Offer code" aria-label="Offer code" maxlength="30" autocomplete="off"><button class="btn line">Apply</button></form><p class="err" id="codeErr" role="status"></p><div id="sums"></div></aside></section>`;
};
V.checkout.after = () => {
  const f = $('co'); if (!f) return; refill(f); $('co-code').value = Store.session.get('code') || '';
  const how = () => f.querySelector('[name=how]:checked').value;
  const sums = () => { const rows = cartRows(), sub = rows.reduce((a, r) => a + r.total, 0), d = discount($('co-code').value, rows), fee = ship(sub, how()), x = { sub, off: d.off, code: d.code || '', fee, total: Math.max(0, sub - d.off + fee) };
    $('addrBox').hidden = how() !== 'delivery'; $('codeErr').textContent = d.err || '';
    $('sums').innerHTML = `<p><span>Items</span>${inr(sub)}</p>${d.off ? `<p class="save"><span>${esc(d.code)}</span>−${inr(d.off)}</p>` : ''}${how() === 'delivery' ? `<p><span>Delivery</span>${fee ? inr(fee) : S.settings.delivery.fee > 0 ? 'Free' : 'We will confirm'}</p>` : ''}<p class="tot"><span>To pay</span><b>${inr(x.total)}</b></p>`; return x; };
  sums(); f.addEventListener('change', sums);
  $('cf').onsubmit = e => { e.preventDefault(); Store.session.set('code', $('co-code').value.trim()); sums(); };
  f.onsubmit = async e => {
    e.preventDefault(); const del = how() === 'delivery', mail = val('co-mail');
    if (!check(f, [['co-name', val('co-name'), 'Enter your name.'], ['co-phone', phoneOk(val('co-phone')), 'Enter a 10 digit WhatsApp number.'], ['co-mail', !mail || /^\S+@\S+\.\S+$/.test(mail), 'Enter an email address like name@example.com, or leave it empty.'], ['co-addr', !del || val('co-addr').length > 9, 'Enter the full delivery address with the PIN code.']])) return;
    const x = sums(), d = today().replace(/-/g, '').slice(2), id = `MP-${d}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const o = { id, at: Date.now(), status: 'New', name: val('co-name'), phone: val('co-phone'), email: mail, how: how(), address: del ? val('co-addr') : '', note: val('co-note'), ...x, items: cartRows().map(r => ({ pid: r.p.id, sel: r.l.sel, name: r.p.name, lines: r.lines, qty: r.qty, total: r.total, answers: r.l.answers, files: r.l.files })), pay: { state: 'due', ref: '', shot: '' } };
    const b = f.querySelector('.btn.big'); b.disabled = true; const placed = await Store.place(o); b.disabled = false;
    if (!placed && Store.problem === 'price') { S = await Store.load(); await route(); $('co')?.querySelector('.err').append('A price or offer has just changed. Check the new total, then place the order again.'); return; }
    if (!placed) { f.querySelector('.err').textContent = notSaved(); return; }
    cart = []; Store.saveCart(cart); $('count').textContent = ''; forget(f); Store.session.set('code', null); location.hash = 'pay-' + placed;
  };
};

/* ---------- Direct UPI payment ---------- */
const upiOk = v => /^[\w.\-]{2,256}@[a-z][a-z0-9.\-]{1,63}$/i.test(String(v).trim());
const upiLink = (o, p = S.settings.payment) => { return `upi://pay?pa=${p.upi.trim()}&pn=${encodeURIComponent(p.payee || S.settings.shop.name)}&am=${num(o.total).toFixed(2)}&cu=INR&tn=${encodeURIComponent(o.id)}`; };
function qrSvg(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="UPI QR code" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path d="${d}"/></svg>`; }
const orderText = o => [`Order ${o.id}`, `Name: ${o.name}`, `Phone: ${o.phone}`, ...o.items.map(i => `\n${i.name}, ${i.qty} pcs, ${inr(i.total)}\n${[...i.lines, ...i.answers.map(a => a.join(': '))].join('\n')}`), '', o.off ? `Offer ${o.code}: -${inr(o.off)}` : '', o.how === 'delivery' ? `Deliver to: ${o.address}` : 'Collect from the shop', o.note ? `Note: ${o.note}` : '', `Total: ${inr(o.total)}`, o.pay.ref ? `UPI transaction ID: ${o.pay.ref}` : 'Payment: not paid yet'].filter(x => x !== '').join('\n');
let payOrder = null;
V.pay = () => {
  const o = payOrder; if (!o) return `<section class="wrap sec first"><h1>We can’t find that order here</h1><p class="lead">Orders open only in the browser that placed them. Send us your order number on WhatsApp and we will check it.</p>${waLink('Hello, I want to check my order.', 'Ask on WhatsApp')}</section>`;
  const p = S.settings.payment, up = upiOk(p.upi), pic = picture(p.qr[0]), paid = o.pay.state !== 'due', send = waLink(orderText(o), 'Send order on WhatsApp');
  const step = !Store.remote && send ? `<div class="must"><div><b>${paid ? 'Last step: send us the order' : 'Send us the order'}</b><p>Our shop gets your order when you send it on WhatsApp. The message is already written. Attach your design there too.</p></div>${send}</div>` : Store.remote && send ? `<div class="must"><div><b>We have your order</b><p>For a quicker answer, send it to us on WhatsApp too. The message is already written.</p></div>${send}</div>` : '';
  return `<section class="wrap sec first pay2"><h1>${o.pay.state === 'received' ? 'Payment received' : paid ? 'Thank you, we will check your payment' : 'Pay for your order'}</h1><p class="lead">Order ${esc(o.id)}</p>
  ${paid ? `<p class="lead">${o.pay.state === 'received' ? 'We have your payment.' : `You gave transaction ID ${esc(o.pay.ref || 'by screenshot')}. We match it by hand and confirm on WhatsApp.`}</p>${step}` : `
  ${up || pic ? `<div class="upi"><div class="qr">${up ? `<div class="qrbox">${qrSvg(upiLink(o))}</div><p>Scan with any UPI app. The amount is filled in.</p>` : `<div class="qrbox"><img src="${esc(pic)}" alt="Shop UPI QR code"></div><p>Scan with any UPI app and enter ${inr(o.total)}.</p>`}</div>
    <div class="stack"><p class="due">${inr(o.total)}</p>${up ? `<a class="btn big" href="${esc(upiLink(o))}">Pay with a UPI app</a><p class="hint">On a phone this opens GPay, PhonePe, Paytm or your bank app.</p><div class="copy"><span>UPI ID</span><b>${esc(p.upi)}</b><button class="btn line sm" data-copy="${esc(p.upi)}">Copy</button></div>` : ''}${p.mobile ? `<div class="copy"><span>UPI mobile</span><b>${esc(p.mobile)}</b><button class="btn line sm" data-copy="${esc(p.mobile)}">Copy</button></div>` : ''}<div class="copy"><span>Order number</span><b>${esc(o.id)}</b><button class="btn line sm" data-copy="${esc(o.id)}">Copy</button></div>${up && pic ? `<details class="your"><summary>Use the shop’s own QR code ${icon('down', 18)}</summary><img class="shopqr" src="${esc(pic)}" alt="Shop UPI QR code"><p class="hint">Enter ${inr(o.total)} yourself with this one.</p></details>` : ''}</div></div>
    <form class="stack done" id="paid" novalidate><h2>Already paid?</h2><p class="hint">${esc(p.note)}</p>${fld('UPI transaction ID', 'pay-ref', { hint: '12 digits, shown in your UPI app after payment', max: 35, attr: 'autocomplete="off"' })}${upField('shot', 'Or attach the payment screenshot', 'One picture', 'image/*')}<p class="err" role="alert"></p><button class="btn">I have paid</button></form>` : `<div class="must"><div><b>Online payment is not switched on yet</b><p>Your order is saved. Send it on WhatsApp and we tell you how to pay ${inr(o.total)}.</p></div>${send}</div>`}
  ${up || pic ? step : ''}`}
  <h2>What you ordered</h2>${o.items.map(i => `<div class="li noth"><div><b>${esc(i.name)}</b><p>${i.lines.map(esc).join('<br>')}</p></div><div class="amt"><b>${inr(i.total)}</b><small>${num(i.qty).toLocaleString('en-IN')} pcs</small></div></div>`).join('')}</section>`;
};
V.pay.before = async id => { payOrder = await Store.order(id); };
V.pay.after = id => {
  const f = $('paid'); if (!f) return; uploads.shot = [];
  f.onsubmit = async e => { e.preventDefault(); const ref = val('pay-ref').replace(/\s/g, ''), shot = (uploads.shot || []).find(x => x.src || x.path);
    if (!check(f, [['pay-ref', ref ? /^[a-z0-9]{8,35}$/i.test(ref) : shot, ref ? 'That does not look like a transaction ID. It is usually 12 digits.' : 'Type the transaction ID or attach the screenshot.']])) return;
    if (!await Store.claim(id, ref, shot)) { f.querySelector('.err').textContent = notSaved(); return; } uploads.shot = []; await route(); scrollTo(0, 0); };
};
document.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyText(b.dataset.copy); });

/* ---------- Quote, samples and contact ---------- */
async function enquire(x) { return Store.add('enquiries', { id: uid('e'), at: Date.now(), status: 'New', name: '', phone: '', email: '', fields: [], files: [], ...x }); }
const enquiryText = x => [`${x.kind} from ${x.name}`, x.phone && `Phone: ${x.phone}`, x.email && `Email: ${x.email}`, ...x.fields.map(a => a.join(': '))].filter(Boolean).join('\n');
function sent(box, x) { box.innerHTML = `<div class="must col" role="status" tabindex="-1"><div><b>${Store.remote ? 'Sent. We will reply on WhatsApp.' : 'Saved. Now send it to us on WhatsApp'}</b><p>${Store.remote ? 'Usually the same working day.' : 'The message is already written. Attach any design or photo in the chat.'}</p></div>${waLink(enquiryText(x), 'Send on WhatsApp')}</div>`; box.firstChild.focus(); }
function enquiryForm(id, kind, read, checks) {
  const f = $(id); refill(f);
  f.onsubmit = async e => { e.preventDefault(); if (!check(f, checks())) return; const x = read(), files = Object.entries(uploads).filter(([k]) => f.querySelector(`[data-up="${k}"]`)).flatMap(a => a[1]);
    const b = f.querySelector('.btn.big'); b.disabled = true; const ok = await enquire({ kind, ...x, files }); b.disabled = false; if (!ok) { f.querySelector('.err').textContent = notSaved(); return; }
    f.querySelectorAll('[data-up]').forEach(u => { uploads[u.dataset.up] = []; }); forget(f); sent(f.parentNode, { kind, name: '', phone: '', email: '', fields: [], ...x }); };
  f.querySelectorAll('[data-up]').forEach(u => drawFiles(u.dataset.up));
}
const side = (h, p) => `<div class="say"><h1>${h}</h1><p class="lead">${p}</p>`;
V.quote = () => `<section class="wrap sec first ask">${side('Get a quote', 'Tell us what you need. We reply with a price on WhatsApp.')}<ol><li>Send the details</li><li>We reply with a price</li><li>You approve the design</li><li>We print</li></ol></div><div><form class="stack" id="qf" data-keep="quote" novalidate>${fld('What should we print?', 'q-what', { attr: 'list="q-list" autocomplete="off"' })}<datalist id="q-list">${S.products.filter(live).map(p => `<option value="${esc(p.name)}">`).join('')}</datalist><div class="two">${fld('Quantity', 'q-qty', { max: 30 })}${fld('Size, if you know it', 'q-size', { max: 60 })}</div>${fld('Paper, colours, wording, date needed', 'q-more', { type: 'area' })}${upField('q-file', 'Attach a design or photo', 'Up to 3 files')}<div class="two">${nameF('q-name')}${phoneF('q-phone')}</div><p class="err" role="alert"></p><button class="btn big">Ask for a price</button></form></div></section>`;
V.quote.after = () => enquiryForm('qf', 'Quote', () => ({ name: val('q-name'), phone: val('q-phone'), fields: [['Print', val('q-what')], ['Quantity', val('q-qty')], ['Size', val('q-size')], ['Details', val('q-more')]].filter(a => a[1]) }), () => [['q-what', val('q-what'), 'Tell us what to print.'], ['q-name', val('q-name'), 'Enter your name.'], ['q-phone', phoneOk(val('q-phone')), 'Enter a 10 digit WhatsApp number.']]);
const SAMPLES = ['Wedding card papers', 'Gold foil and embossing', 'Laser cut covers', 'Visiting card papers', 'Star flex and vinyl', 'Sticker materials', 'Box and carton boards', 'Carbonless bill book paper'];
V.samples = () => `<section class="wrap sec first ask">${side('Ask for samples', 'Feel the paper and see the finish before you order. Collect them from the shop, or ask us to send them.')}<div class="simg">${['pvc', 'laser', 'round', 'box'].map((a, i) => Art.tile({ name: a, art: a, pal: i, photos: [] })).join('')}</div></div><div><form class="stack" id="sf" data-keep="samples" novalidate><fieldset><legend>Which ones? Choose up to 4.</legend><div class="pills">${SAMPLES.map((s, i) => `<label><input type="checkbox" id="s-${i}" value="${s}"><span>${s}</span></label>`).join('')}</div></fieldset>${fld('What are you planning to print?', 's-for', { max: 200 })}<div class="two">${nameF('s-name')}${phoneF('s-phone')}</div>${fld('Address, if we should send them', 's-addr', { type: 'area', max: 400 })}<p class="err" role="alert"></p><button class="btn big">Ask for these samples</button></form></div></section>`;
V.samples.after = () => { const on = () => SAMPLES.filter((_, i) => $('s-' + i).checked); enquiryForm('sf', 'Sample request', () => ({ name: val('s-name'), phone: val('s-phone'), fields: [['Samples', on().join(', ')], ['For', val('s-for')], ['Address', val('s-addr')]].filter(a => a[1]) }), () => [['s-0', on().length > 0 && on().length < 5, 'Choose between 1 and 4 samples.'], ['s-name', val('s-name'), 'Enter your name.'], ['s-phone', phoneOk(val('s-phone')), 'Enter a 10 digit WhatsApp number.']]); };
V.contact = () => { const c = S.settings.contact, s = S.settings.shop, n = c.whatsapp.replace(/\D/g, ''), rows = [['pin', esc(s.address), c.maps, 'Open in Google Maps'], ['chat', n ? '+' + n.replace(/^(91)(\d{5})(\d{5})$/, '$1 $2 $3') : '', wa('Hello, I have a question.'), 'Chat on WhatsApp'], ['phone', esc(c.phone), c.phone && 'tel:' + c.phone.replace(/[^\d+]/g, ''), 'Call us'], ['quote', esc(c.email), c.email && 'mailto:' + c.email, 'Send an email'], ['home', esc(s.hours), '', '']].filter(r => r[1]);
  const of = S.offers.find(o => o.on && inDates(o));
  return `<section class="wrap sec first ask">${side('Contact us', 'Visit the shop, message us, or send the form with your artwork.')}<div class="crow">${rows.map(([i, t, u, w]) => `<div>${icon(i, 24)}<p>${t}${link(u) ? `<a href="${esc(link(u))}" ${/^http/.test(u) ? 'target="_blank" rel="noopener"' : ''}>${w}</a>` : ''}</p></div>`).join('')}</div><p class="soc dark">${[['Instagram', c.instagram], ['Facebook', c.facebook], ['Justdial', c.justdial]].filter(x => link(x[1])).map(([a, u]) => `<a href="${esc(link(u))}" target="_blank" rel="noopener">${a}</a>`).join('')}</p>${of ? `<div class="offer"><b>${esc(of.title)}</b><p>Use code ${esc(of.code)}${num(of.min) ? ` on orders of ${inr(of.min)} or more` : ''}.</p></div>` : ''}</div>
  <div><form class="stack" id="kf" data-keep="contact" novalidate><div class="two">${nameF('k-name')}${phoneF('k-phone')}</div>${fld('Email, if you want', 'k-mail', { type: 'email', attr: 'autocomplete="email"' })}${fld('Message', 'k-msg', { type: 'area' })}${upField('k-file', 'Upload artwork', 'Up to 3 files')}<label class="chk"><input type="checkbox" id="k-opt"><span>Send me offers and new designs on WhatsApp</span></label><p class="err" role="alert"></p><button class="btn big">Send message</button></form></div></section>`; };
V.contact.after = () => enquiryForm('kf', 'Message', () => ({ name: val('k-name'), phone: val('k-phone'), email: val('k-mail'), fields: [['Message', val('k-msg')], ['Offers', $('k-opt').checked ? 'Yes, send them' : 'No']] }), () => [['k-name', val('k-name'), 'Enter your name.'], ['k-phone', phoneOk(val('k-phone')), 'Enter a 10 digit WhatsApp number.'], ['k-msg', val('k-msg'), 'Write your message.']]);

/* ---------- Season popup and chat box ---------- */
function popup() {
  const p = S.home.popup; if (!p.on || !inDates(p) || Store.session.get('popup') || /^#(owner|pay|checkout)/.test(location.hash) || document.querySelector('dialog[open]') || !$('chat').hidden) return;
  Store.session.set('popup', '1'); const d = $('pop');
  d.innerHTML = `<div style="background:${colour(p.bg)}">${picture(p.photo[0]) ? `<img src="${esc(picture(p.photo[0]))}" alt="">` : ''}<h2 id="popT">${esc(p.title)}</h2><p class="sub">${esc(p.sub)}</p><p>${esc(p.text)}</p><div class="btns">${btn(p.btn, p.link)}<button class="btn line" data-x>Close</button></div></div>`;
  d.onclick = e => { if (e.target === d || e.target.closest('a,[data-x]')) d.close(); }; d.showModal();
}
const chat = { step: 0, name: '', phone: '', want: '' };
function drawChat(focus = true) {
  const b = $('chatB'), nav = `<span>${chat.step + 1} of 3</span>`;
  if (chat.step === 0) b.innerHTML = `<form><p>Hello! Tell us what you are looking for and we will find designs for you.</p>${fld('Your name', 'ch-name', { val: chat.name, max: 60, attr: 'autocomplete="name"' })}<p class="err" role="alert"></p><div class="cn">${nav}<button class="btn">Next</button></div></form>`;
  if (chat.step === 1) b.innerHTML = `<form>${fld('Your WhatsApp number', 'ch-phone', { type: 'tel', val: chat.phone, max: 20, attr: 'autocomplete="tel"' })}<label class="chk"><input type="checkbox" id="ch-ok"><span>You may message me on WhatsApp about this</span></label><p class="err" role="alert"></p><div class="cn">${nav}<button class="btn">Next</button></div></form>`;
  if (chat.step === 2) b.innerHTML = `<form>${fld('What are you looking for?', 'ch-want', { type: 'area', val: chat.want, max: 300, hint: 'For example: maroon wedding cards under ₹50' })}<p class="err" role="alert"></p><div class="cn">${nav}<button class="btn">Find designs</button></div></form>`;
  if (chat.step === 3) { const found = findProducts(chat.want, 3), l = found.length ? found : S.products.filter(p => live(p) && p.featured).slice(0, 3);
    b.innerHTML = `<p role="status" tabindex="-1">${found.length ? 'These fit best:' : 'Nothing matched exactly. People often start with these:'}</p><div class="csug">${l.map(p => `<a href="#p-${esc(p.id)}">${Art.tile(p)}<span><b>${esc(p.name)}</b><small>${fromPrice(p)}</small></span></a>`).join('')}</div>${waLink(`Hello, I am ${chat.name}. I am looking for: ${chat.want}. Please send me photos and prices of ${l.map(p => p.name).join(', ')}.`, 'Get photos on WhatsApp')}<button class="quiet" id="chAgain">Look for something else</button>`;
    $('chAgain').onclick = () => { chat.step = 2; drawChat(); }; }
  const f = b.querySelector('form'); if (focus) b.querySelector('input,textarea,[tabindex]')?.focus();
  if (f) f.onsubmit = async e => { e.preventDefault();
    if (chat.step === 0) { if (!check(f, [['ch-name', val('ch-name'), 'Enter your name.']])) return; chat.name = val('ch-name'); }
    else if (chat.step === 1) { if (!check(f, [['ch-phone', phoneOk(val('ch-phone')), 'Enter a 10 digit WhatsApp number.'], ['ch-ok', $('ch-ok').checked, 'Tick the box so that we may message you.']])) return; chat.phone = val('ch-phone'); }
    else { if (!check(f, [['ch-want', val('ch-want'), 'Tell us what you are looking for.']])) return; chat.want = val('ch-want'); await enquire({ kind: 'Chat', name: chat.name, phone: chat.phone, fields: [['Looking for', chat.want], ['Suggested', findProducts(chat.want, 3).map(p => p.name).join(', ')], ['WhatsApp allowed', 'Yes']].filter(a => a[1]) }); }
    chat.step++; drawChat(); };
}
const toggleChat = on => { $('chat').hidden = !on; $('chatBtn').setAttribute('aria-expanded', on); if (on) drawChat(); else $('chatBtn').focus(); };
function drawFixed() {
  $('fixed').innerHTML = `<button class="fab chatb" id="chatBtn" aria-expanded="false" aria-label="Find a design with chat">${icon('chat', 26)}</button>${wa('') ? `<a class="fab wab" href="${esc(wa('Hello, I have a question about printing.'))}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${WA}</a>` : ''}`;
  $('bar').innerHTML = `<a href="#home">${icon('home', 22)}Home</a><button id="barMenu">${icon('menu', 22)}Products</button><a href="#quote">${icon('quote', 22)}Quote</a><a href="#cart">${icon('cart', 22)}Cart</a>${wa('') ? `<a class="g" href="${esc(wa('Hello, I have a question about printing.'))}" target="_blank" rel="noopener">${WA}WhatsApp</a>` : ''}`;
  $('barMenu').onclick = () => drawer(true); $('chatBtn').onclick = () => toggleChat($('chat').hidden); $('chatX').onclick = () => toggleChat(false);
}

/* ---------- Which page to show ---------- */
const spots = {}; let nowAt = null, clicked = false, turnNo = 0;
document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) clicked = true; }, true);
async function route() {
  const h = location.hash.slice(1) || 'home', my = ++turnNo;
  if (h === 'owner' || h.startsWith('owner-')) { stopGallery?.(); stopGallery = null; document.body.classList.add('own'); nowAt = h; Owner.show(h); return; }
  document.body.classList.remove('own');
  const m = /^(c|p|page|pay)-(.+)$/.exec(h), view = m ? V[m[1]] : Object.hasOwn(V, h) && !['c', 'p', 'page', 'pay', 'none'].includes(h) ? V[h] : V.none, arg = m?.[2];
  if (view.before) await view.before(arg); if (my !== turnNo) return;
  const same = nowAt === h, sameCat = nowAt && m?.[1] === 'c' && nowAt.split('--')[0] === h.split('--')[0];
  if (sameCat && !same && $('groups')) { nowAt = h; jumpTo('g-' + (arg.split('--')[1] || '')); return; } // only moving within one category
  stopGallery?.(); stopGallery = null;
  $('main').innerHTML = view(arg); view.after?.(arg);
  const t = $('main').querySelector('h1')?.textContent.trim(); document.title = h === 'home' || !t ? `${S.settings.shop.name}, Chalisgaon` : `${t} | ${S.settings.shop.name}`;
  if (!same && !arg?.includes('--')) scrollTo(0, clicked ? 0 : spots[h] || 0);
  nowAt = h; clicked = false;
}
addEventListener('scroll', () => { if (nowAt && (location.hash.slice(1) || 'home') === nowAt) spots[nowAt] = scrollY; }, { passive: true });
addEventListener('hashchange', () => { if ($('pop').open) $('pop').close(); route(); });
$('skip').onclick = e => { e.preventDefault(); clicked = false; $('main').focus(); };
/* Redraws everything around the page after the owner changes something */
function redraw() { drawHeader(); drawFooter(); drawFixed(); }

(async function start() {
  document.body.insertAdjacentHTML('afterbegin', Art.DEFS);
  S = await Store.load(); cart = Store.cart(); if (!Array.isArray(cart)) cart = [];
  redraw(); wireHeader(); await route(); setTimeout(popup, 6000);
  if (Store.stale) toast('We could not load the latest prices. Check your internet, or ask us on WhatsApp.');
})();
