/* The owner side. Every screen is a list of field descriptions drawn by one small form engine:
   { k: key, l: label, t: type }  types: text, area, num, date, color, bool, select, pics, list, group */
const Owner = (() => {
  const TABS = [['orders', 'Orders'], ['enquiries', 'Enquiries'], ['products', 'Products'], ['menu', 'Categories and menu'], ['offers', 'Offers'], ['home', 'Home page'], ['pages', 'Pages'], ['settings', 'Shop and payment'], ['backup', 'Backup']];
  const box = () => $('main');
  let draft = null, draftAt = '', dirty = false;

  /* ---------- Form engine ---------- */
  const get = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
  const put = (o, path, v) => { const ks = path.split('.'), last = ks.pop(); (ks.length ? get(o, ks.join('.')) : o)[last] = v; };
  const linkHint = 'A web address, or a page here such as #c-wedding, #quote or #contact';
  function field(f, path, data) {
    const v = get(data, path), id = 'o-' + path.replace(/\./g, '-'), a = `id="${id}" data-p="${path}" data-t="${f.t || 'text'}"`, lab = `${f.l}${f.h ? `<small>${f.h}</small>` : ''}`;
    if (f.t === 'group') return `<fieldset class="og"><legend>${f.l}</legend>${f.h ? `<p class="hint">${f.h}</p>` : ''}${f.of.map(x => field(x, `${path}.${x.k}`, data)).join('')}</fieldset>`;
    if (f.t === 'bool') return `<label class="sw"><input type="checkbox" ${a} ${v ? 'checked' : ''}><span>${lab}</span></label>`;
    if (f.t === 'area') return `<label class="f">${lab}<textarea class="t" ${a} rows="${f.rows || 3}" maxlength="6000">${esc(v)}</textarea></label>`;
    if (f.t === 'select') return `<label class="f">${lab}<select class="t" ${a}>${f.o().map(o => o.group ? `<optgroup label="${esc(o.group)}">${o.of.map(x => `<option value="${esc(x[0])}" ${x[0] === v ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</optgroup>` : `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if (f.t === 'pics') return `<div class="f">${lab}<div class="opics">${(v || []).map((s, i) => `<figure><img src="${esc(picture(s))}" alt="Picture ${i + 1}"><button type="button" class="quiet" data-act="del" data-path="${path}" data-i="${i}">Remove</button>${i ? `<button type="button" class="quiet" data-act="up" data-path="${path}" data-i="${i}">Move first</button>` : ''}</figure>`).join('')}${(v || []).length < (f.max || 1) ? `<div class="drop">${icon('up', 22)}<span>${f.btn || 'Upload a picture'}</span><input type="file" accept="image/*" ${f.max > 1 ? 'multiple' : ''} data-pics="${path}" data-max="${f.max || 1}" data-px="${f.px || 900}" aria-label="${f.btn || 'Upload a picture'}"></div>` : ''}</div></div>`;
    if (f.t === 'list') return `<div class="olist ${f.row ? 'rows' : ''}"><div class="olh">${f.l ? `<b>${f.l}</b>` : ''}${f.h ? `<small>${f.h}</small>` : ''}</div>${(v || []).map((it, i) => { const p = `${path}.${i}`, body = f.of ? f.of.map(x => field(x, `${p}.${x.k}`, data)).join('') : field({ l: '', aria: `${f.l} ${i + 1}` }, p, data), tools = `<div class="otools">${i ? `<button type="button" class="round" data-act="up1" data-path="${path}" data-i="${i}" aria-label="Move up">${icon('up', 18)}</button>` : ''}<button type="button" class="round" data-act="del" data-path="${path}" data-i="${i}" aria-label="Remove">${icon('x', 18)}</button></div>`; return f.fold ? `<details class="oit" ${it._open ? 'open' : ''}><summary>${esc(f.fold(it))}${icon('down', 18)}</summary>${body}${tools}</details>` : `<div class="oit ${f.row ? 'row' : ''}">${body}${tools}</div>`; }).join('')}<button type="button" class="btn line sm" data-act="add" data-path="${path}">${f.add || 'Add'}</button></div>`;
    const type = { num: 'number', date: 'date', color: 'color' }[f.t] || 'text';
    return `<label class="f ${f.t || ''}">${lab}<input class="t" type="${type}" ${a} value="${esc(f.t === 'color' ? colour(v) : v)}" ${type === 'number' ? 'step="any" inputmode="decimal"' : `maxlength="${f.max || 300}"`} ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.aria ? `aria-label="${esc(f.aria)}"` : ''} autocomplete="off"></label>`;
  }
  const blanks = {}; // blank item for "Add", by the path with numbers removed
  function form(at, title, text, data, spec, onSave, o = {}) {
    if (draftAt !== at || !draft) { draft = copyOf(data); draftAt = at; dirty = false; }
    (function walk(fs, pre) { fs.forEach(f => { const p = pre + f.k; if (f.t === 'list') { blanks[p] = f.blank ?? ''; if (f.of) walk(f.of, p + '.'); } if (f.t === 'group') walk(f.of, p + '.'); }); })(spec, '');
    const page = box(); page.innerHTML = shell(at, `<form class="oform" novalidate><div class="oh"><div><h1>${esc(title)}</h1><p class="lead">${text}</p></div></div><div id="of"></div>${o.after || ''}<div class="osave"><button class="btn">Save changes</button>${o.back ? `<a class="btn line" href="#owner-${o.back}">Back</a>` : ''}${o.extra || ''}<span id="odirty" role="status"></span><p class="err" role="alert"></p></div></form>`);
    const f = page.querySelector('form'), draw = () => { $('of').innerHTML = spec.map(x => field(x, x.k, draft)).join(''); o.preview?.(draft); };
    const touch = () => { dirty = true; f.querySelector('.osave .err').textContent = ''; $('odirty').textContent = 'Not saved yet'; o.preview?.(draft); };
    draw(); if (dirty) $('odirty').textContent = 'Not saved yet';
    f.oninput = e => { const t = e.target, p = t.dataset.p; if (!p) return; put(draft, p, t.type === 'checkbox' ? t.checked : t.dataset.t === 'num' ? num(t.value) : t.value); touch(); };
    const addPics = async (inp, files) => { const path = inp.dataset.pics, list = get(draft, path); for (const x of [...files].slice(0, +inp.dataset.max - list.length)) try { list.push(await Store.upload(x, +inp.dataset.px)); } catch { f.querySelector('.osave .err').textContent = Store.problem || `${x.name} could not be opened. Use a JPG or PNG picture.`; } draw(); touch(); };
    f.onchange = e => { if (e.target.dataset.pics) addPics(e.target, e.target.files); };
    f.ondragover = e => { if (e.target.closest('.drop')) e.preventDefault(); };
    f.ondrop = e => { const d = e.target.closest('.drop'); if (d) { e.preventDefault(); addPics(d.querySelector('input'), e.dataTransfer.files); } };
    f.onclick = e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const { act, path } = b.dataset, i = +b.dataset.i, l = get(draft, path);
      f.querySelectorAll('details.oit').forEach(d => { const inp = d.querySelector('[data-p]'); if (inp) { const it = get(draft, inp.dataset.p.split('.').slice(0, -1).join('.')); if (it && typeof it === 'object') it._open = d.open; } });
      if (act === 'add') { const n = copyOf(blanks[path.replace(/\.\d+/g, '')]); if (n && typeof n === 'object') { n._open = true; if ('id' in n && !n.id) n.id = uid('n'); } l.push(n); }
      if (act === 'del') l.splice(i, 1); if (act === 'up') l.unshift(...l.splice(i, 1)); if (act === 'up1') l.splice(i - 1, 0, ...l.splice(i, 1));
      draw(); touch(); if (act === 'add') $(`o-${path.replace(/\./g, '-')}-${l.length - 1}${blanks[path.replace(/\.\d+/g, '')] && typeof blanks[path.replace(/\.\d+/g, '')] === 'object' ? '-' + spec_first(path) : ''}`)?.focus();
    };
    const spec_first = path => { let fs = spec, cur = null; for (const k of path.split('.')) { if (/^\d+$/.test(k)) continue; cur = fs.find(x => x.k === k); fs = cur?.of || []; } return cur?.of?.find(x => !['list', 'pics', 'bool'].includes(x.t))?.k; };
    f.onsubmit = async e => { e.preventDefault(); const v = JSON.parse(JSON.stringify(draft, (k, x) => (k === '_open' ? undefined : x))), b = f.querySelector('.osave .btn'); b.disabled = true; const msg = await onSave(v); b.disabled = false; f.querySelector('.osave .err').textContent = msg || ''; if (!msg) { dirty = false; if ($('odirty')) $('odirty').textContent = 'Saved'; toast(Store.remote ? 'Saved. Customers see it now.' : 'Saved in this browser'); redraw(); } };
  }
  const put2 = async (doc, v) => { if (!await Store.save(doc, v)) return Store.problem || 'This browser’s storage is full. Remove some photos and try again.'; S[doc] = v; return ''; };

  /* ---------- Frame ---------- */
  function shell(tab, html) {
    const t = tab.split('--')[0];
    return `<div class="owner"><aside><div class="otop"><b>${esc(S.settings.shop.name)}</b><small>Owner</small></div><nav aria-label="Owner pages">${TABS.map(([k, n]) => `<a href="#owner-${k}" ${k === t ? 'aria-current="page"' : ''}>${n}${counts[k] ? `<i>${counts[k]}</i>` : ''}</a>`).join('')}</nav><div class="obot"><a href="#home">View the shop</a><button class="quiet" id="oOut">Log out</button></div></aside><section>${todo()}${html}</section></div>`;
  }
  const todo = () => { const p = S.settings.payment, l = []; if (!upiOk(p.upi)) l.push('Add your UPI ID'); if (!p.qr.length) l.push('Upload your UPI QR code'); return l.length ? `<a class="otodo" href="#owner-settings">${l.join('. ')}. Customers can’t pay online until this is done.</a>` : ''; };
  let counts = {};

  /* ---------- Orders ---------- */
  const STATUS = ['New', 'Design sent', 'Printing', 'Ready', 'Delivered', 'Cancelled'], PAY = { due: 'Not paid', claimed: 'Check payment', received: 'Paid' };
  const pics = l => (l || []).map(f => (f.file ? `<a href="${esc(link(f.file))}" target="_blank" rel="noopener">${/\.(jpe?g|png|webp|gif)$/.test(f.path) ? `<img src="${esc(picture(f.file))}" alt="${esc(f.name)}">` : `Open ${esc(f.name)}`}</a>` : picture(f.src) ? `<a href="${esc(picture(f.src))}" download="${esc(f.name)}"><img src="${esc(picture(f.src))}" alt="${esc(f.name)}"></a>` : `<span>${esc(f.name)} (ask for this file on WhatsApp)</span>`)).join('');
  const reply = (x, text) => { let d = x.phone.replace(/\D/g, ''); if (d.length === 10) d = '91' + d; return d.length > 10 ? `<a class="btn line sm" href="https://wa.me/${d}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">${WA}Message customer</a>` : ''; };
  const failed = (t, n) => { box().innerHTML = shell(t, `<div class="oh"><div><h1>${n}</h1><p class="err" role="alert">${esc(Store.problem)}</p></div></div>`); };
  async function orders() {
    const l = await Store.list('orders'); if (!l) return failed('orders', 'Orders');
    box().innerHTML = shell('orders', `<div class="oh"><div><h1>Orders</h1><p class="lead">${l.length ? 'Newest first. Check your bank or UPI app before you press Payment received.' : 'Orders appear here.'}</p></div></div>${l.map(o => `<article class="ord" data-id="${esc(o.id)}"><header><h2>${esc(o.id)}</h2><span class="pst ${esc(o.pay.state)}">${PAY[o.pay.state]}</span><span>${when(o.at)}</span><b>${inr(o.total)}</b></header>
      <div class="ogrid"><div><b>${esc(o.name)}</b><p>${esc(o.phone)}${o.email ? `<br>${esc(o.email)}` : ''}</p><p>${o.how === 'delivery' ? 'Deliver to: ' + esc(o.address) : 'Will collect from the shop'}</p>${o.note ? `<p>Note: ${esc(o.note)}</p>` : ''}</div>
      <div>${o.items.map(i => `<div class="oi"><b>${esc(i.name)}, ${num(i.qty).toLocaleString('en-IN')} pcs, ${inr(i.total)}</b><p>${i.lines.map(esc).join(', ')}</p>${i.answers.map(a => `<p>${esc(a[0])}: ${esc(a[1])}</p>`).join('')}<div class="att">${pics(i.files)}</div></div>`).join('')}${o.off ? `<p>Offer ${esc(o.code)}: −${inr(o.off)}</p>` : ''}${o.fee ? `<p>Delivery: ${inr(o.fee)}</p>` : ''}</div>
      <div class="oact"><p>${o.pay.ref ? `UPI transaction ID<br><b class="ref">${esc(o.pay.ref)}</b>` : o.pay.state === 'claimed' ? 'Sent a screenshot' : 'No payment details yet'}</p><div class="att">${o.pay.shot ? pics([{ name: 'payment.jpg', src: o.pay.shot, ...o.pay.photo }]) : ''}</div>${o.pay.state === 'received' ? '<button class="quiet" data-a="unpaid">Mark as not paid</button>' : '<button class="btn sm" data-a="paid">Payment received</button>'}
      <label class="f">Status<select class="t" data-a="status" aria-label="Status of ${esc(o.id)}">${STATUS.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>${reply(o, `Hello ${o.name}, about your order ${o.id} at ${S.settings.shop.name}: `)}<button class="quiet" data-a="del">Delete order</button></div></div></article>`).join('')}`);
    const act = async (id, a, v) => { const o = l.find(x => x.id === id); Store.problem = '';
      if (a === 'paid') await Store.update('orders', id, { pay: { ...o.pay, state: 'received' } });
      if (a === 'unpaid') await Store.update('orders', id, { pay: { ...o.pay, state: o.pay.ref || o.pay.shot ? 'claimed' : 'due' } });
      if (a === 'status') await Store.update('orders', id, { status: v });
      if (a === 'del') { await Store.remove('orders', id); toast(`${id} deleted`, async () => { await Store.add('orders', o); if (location.hash === '#owner-orders') show('owner-orders'); }); }
      if (Store.problem) toast(Store.problem); else if (a === 'paid') toast(`${id} is marked as paid`); show('owner-orders'); };
    rowActions(act);
  }
  function rowActions(act) {
    const s = box().querySelector('.owner>section');
    s.onclick = e => { const b = e.target.closest('button[data-a]'); if (b) act(b.closest('[data-id]').dataset.id, b.dataset.a); };
    s.onchange = e => { const b = e.target.closest('select[data-a],input[data-a]'); if (b) act(b.closest('[data-id]').dataset.id, b.dataset.a, b.type === 'checkbox' ? b.checked : b.value); };
  }
  async function enquiries() {
    const l = await Store.list('enquiries'); if (!l) return failed('enquiries', 'Enquiries');
    box().innerHTML = shell('enquiries', `<div class="oh"><div><h1>Enquiries</h1><p class="lead">${l.length ? 'Quotes, sample requests, messages, chat leads and email sign-ups.' : 'Quotes, sample requests and messages appear here.'}</p></div></div>${l.map(x => `<article class="ord" data-id="${esc(x.id)}"><header><h2>${esc(x.kind)}</h2><span class="pst ${x.status === 'New' ? 'claimed' : 'received'}">${esc(x.status)}</span><span>${when(x.at)}</span></header><div class="ogrid"><div><b>${esc(x.name)}</b><p>${esc(x.phone)}${x.email && x.email !== x.name ? `<br>${esc(x.email)}` : ''}</p></div><div>${x.fields.map(a => `<p class="pre"><b>${esc(a[0])}</b><br>${esc(a[1])}</p>`).join('')}<div class="att">${pics(x.files)}</div></div><div class="oact">${x.status === 'New' ? '<button class="btn sm" data-a="done">Mark as answered</button>' : ''}${reply(x, `Hello ${x.name}, thank you for writing to ${S.settings.shop.name}. `)}<button class="quiet" data-a="del">Delete</button></div></div></article>`).join('')}`);
    rowActions(async (id, a) => { const o = l.find(x => x.id === id); if (a === 'done') await Store.update('enquiries', id, { status: 'Answered' }); if (a === 'del') { await Store.remove('enquiries', id); toast('Deleted', async () => { await Store.add('enquiries', o); if (location.hash === '#owner-enquiries') show('owner-enquiries'); }); } show('owner-enquiries'); });
  }

  /* ---------- Products ---------- */
  const flt = { cat: '', text: '' };
  function products() {
    box().innerHTML = shell('products', `<div class="oh"><div><h1>Products</h1><p class="lead">${S.products.filter(live).length} of ${S.products.length} are showing. The menu is built from this list.</p></div><a class="btn" href="#owner-products--new">Add product</a></div>
      <div class="ofilt"><select class="t" id="pf-cat" aria-label="Category"><option value="">All categories</option>${S.categories.map(c => `<option value="${esc(c.id)}" ${flt.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><input class="t" type="search" id="pf-text" placeholder="Search by name" aria-label="Search by name" value="${esc(flt.text)}"></div><div id="plist"></div><p><button class="quiet" id="preset">Bring back deleted sample products</button></p>`);
    const list = () => { const t = flt.text.toLowerCase(), l = S.products.filter(p => (!flt.cat || p.cat === flt.cat) && p.name.toLowerCase().includes(t));
      $('plist').innerHTML = l.map(p => `<div class="pl" data-id="${esc(p.id)}"><a class="th" href="#owner-products--${esc(p.id)}" tabindex="-1">${Art.tile(p)}</a><div><a href="#owner-products--${esc(p.id)}"><b>${esc(p.name)}</b></a><small>${esc(catOf(p.cat)?.short || '')}, ${esc(catOf(p.cat)?.groups.find(g => g.id === p.group)?.name || 'no group')}</small></div><span class="num">${p.price > 0 ? inr(p.price) + (p.unit === 'sqft' ? ' / sq ft' : '') : 'Quote'}</span><select class="t" data-a="tag" aria-label="Tag on ${esc(p.name)}">${[['', 'No tag'], ['HOT', 'HOT'], ['NEW', 'NEW']].map(x => `<option value="${x[0]}" ${x[0] === p.tag ? 'selected' : ''}>${x[1]}</option>`).join('')}</select><label class="sw"><input type="checkbox" data-a="on" ${p.on ? 'checked' : ''} aria-label="Show ${esc(p.name)}"><span>${p.on ? 'Showing' : 'Hidden'}</span></label><button class="quiet" data-a="del" aria-label="Delete ${esc(p.name)}">Delete</button></div>`).join('') || '<p class="lead">No products match.</p>'; };
    list(); $('pf-cat').onchange = e => { flt.cat = e.target.value; list(); }; $('pf-text').oninput = e => { flt.text = e.target.value; list(); };
    const save = async (l, msg, undo) => { const er = await put2('products', l); if (er) return toast(er); toast(msg, undo); redraw(); if ($('plist')) list(); };
    rowActions((id, a, v) => { if (a === 'pf') return; const p = prodOf(id), i = S.products.indexOf(p);
      if (a === 'tag') save(S.products.map(x => (x === p ? { ...p, tag: v } : x)), `${p.name} updated`);
      if (a === 'on') save(S.products.map(x => (x === p ? { ...p, on: v } : x)), `${p.name} is ${v ? 'showing' : 'hidden'}`);
      if (a === 'del') save(S.products.filter(x => x !== p), `${p.name} deleted`, () => { const l = [...S.products]; l.splice(i, 0, p); save(l, `${p.name} is back`); }); });
    $('preset').onclick = () => { const add = DEFAULTS.products.filter(p => !prodOf(p.id) && catOf(p.cat)); add.length ? save([...S.products, ...copyOf(add)], `${add.length} products are back`) : toast('No sample products are missing'); };
  }
  const placeList = () => S.categories.map(c => ({ group: c.name, of: c.groups.map(g => [`${c.id}/${g.id}`, `${c.short || c.name}: ${g.name}`]) }));
  const KIND = { fold: 'Folded card', pvc: 'Clear card', card: 'Visiting card', id: 'ID card', die: 'Cut stickers', round: 'Round sticker', roll: 'Labels on a roll', sheet: 'Sticker sheet', kraft: 'Brown box', box: 'Carton', sweet: 'Sweet box', giftbox: 'Gift box', table: 'Form or table', glass: 'Glass door', board: 'Shop board', tent: 'Table card', bill: 'Bill book', file: 'Files', letter: 'Letterhead' };
  function product(id) {
    const old = id === 'new' ? null : prodOf(id); if (id !== 'new' && !old) { location.hash = 'owner-products'; return; }
    const c0 = catOf(flt.cat) || S.categories[0], base = old || { id: uid('p'), cat: c0.id, group: c0.groups[0]?.id || '', name: '', desc: '', art: 'flyer', pal: 1, label: '', design: '', photos: [], unit: 'piece', price: 0, options: [{ name: 'Paper', values: [{ n: 'Standard', p: 0 }] }], qtys: [{ n: 100, off: 0 }], asks: [], tag: '', featured: false, on: true };
    form('products--' + id, old ? old.name : 'Add a product', 'Set the price, choices and photos. Customers see this after you save.', { ...base, place: `${base.cat}/${base.group}` }, [
      { k: 'photos', l: 'Photos', t: 'pics', max: 4, btn: 'Choose or drop photos', h: 'Up to 4. The first one hangs in the gallery. Until you add one, a drawn sample is shown.' },
      { k: 'name', l: 'Name', max: 60 }, { k: 'place', l: 'Where it sits in the menu', t: 'select', o: placeList }, { k: 'desc', l: 'Description', t: 'area' },
      { k: 'price', l: 'Base price in ₹', t: 'num', h: 'Leave 0 to show “Ask for a price” in place of the cart button' }, { k: 'unit', l: 'Price is for', t: 'select', o: () => [['piece', 'One piece'], ['sqft', 'One square foot. The customer types width and height']] },
      { k: 'options', l: 'Choices for the customer', t: 'list', h: 'Such as paper, size or finish. The extra price is added to each piece or square foot.', add: 'Add a choice', blank: { name: '', values: [{ n: '', p: 0 }] }, fold: x => `${x.name || 'New choice'} (${x.values.map(v => v.n).filter(Boolean).join(', ')})`, of: [{ k: 'name', l: 'Name of the choice', max: 30 }, { k: 'values', l: 'Answers', t: 'list', row: true, add: 'Add an answer', blank: { n: '', p: 0 }, of: [{ k: 'n', l: 'Answer', max: 40 }, { k: 'p', l: 'Extra ₹', t: 'num' }] }] },
      { k: 'qtys', l: 'Quantities', t: 'list', row: true, h: 'A bigger order can cost less for each piece.', add: 'Add a quantity', blank: { n: 100, off: 0 }, of: [{ k: 'n', l: 'Pieces', t: 'num' }, { k: 'off', l: 'Discount %', t: 'num' }] },
      { k: 'asks', l: 'Details to ask the customer', t: 'list', h: 'Each one becomes a box to fill in, such as names or venue.', add: 'Add a box', blank: '' },
      { k: 'tag', l: 'Tag', t: 'select', o: () => [['', 'No tag'], ['HOT', 'HOT'], ['NEW', 'NEW']] }, { k: 'featured', l: 'Show among popular products', t: 'bool' }, { k: 'on', l: 'Show in the shop', t: 'bool' },
      { k: 'art', l: 'Drawn sample, used until you add a photo', t: 'select', o: () => Art.kinds.map(k => [k, KIND[k] || k[0].toUpperCase() + k.slice(1)]) }, { k: 'pal', l: 'Sample colours', t: 'select', o: () => ['Pink', 'Plum', 'Orange', 'Amber', 'Blue', 'Violet'].map((n, i) => [i, n]) }, { k: 'label', l: 'Words in the drawn sample', max: 18 },
    ], async v => {
      if (!v.name.trim()) return 'Give the product a name.';
      const [cat, group] = v.place.split('/'); delete v.place; Object.assign(v, { cat, group, name: v.name.trim(), pal: num(v.pal), price: Math.max(0, num(v.price)) });
      v.options = v.options.map(o => ({ name: o.name.trim(), values: o.values.filter(x => x.n.trim()) })).filter(o => o.name && o.values.length); v.qtys = v.qtys.filter(q => q.n > 0).map(q => ({ n: Math.floor(q.n), off: Math.min(90, Math.max(0, q.off)) })).sort((a, b) => a.n - b.n); v.asks = v.asks.map(x => x.trim()).filter(Boolean);
      if (!v.qtys.length) return 'Add at least one quantity.';
      const er = await put2('products', old ? S.products.map(p => (p.id === v.id ? v : p)) : [v, ...S.products]); if (!er) { draft = null; location.hash = 'owner-products'; } return er;
    }, { back: 'products', after: '<aside class="oprev"><b>In the shop</b><div id="opv"></div></aside>', preview: d => { $('opv').innerHTML = `<div class="tile"><span class="pic">${Art.tile({ ...d, name: d.name || 'Product' })}${tag(d)}</span><b>${esc(d.name || 'Product name')}</b><small>${fromPrice(d)}</small></div>`; } });
  }

  /* ---------- Everything else is one form each ---------- */
  const words = (k, l, o = {}) => ({ k, l, ...o }), show2 = { k: 'on', l: 'Show it', t: 'bool' }, link2 = (k = 'link', l = 'Button opens') => ({ k, l, h: linkHint });
  const catChoice = first => () => [['', first], ...S.categories.map(c => [c.id, c.name])];
  const FORMS = {
    menu: () => form('menu', 'Categories and menu', 'These are the dropdowns at the top of the shop. Products appear under the heading you give them.', { list: S.categories }, [{ k: 'list', t: 'list', l: '', add: 'Add a category', blank: { id: '', name: '', short: '', line: '', bg: '#fde8f2', ink: '#4a0a2d', serif: false, on: true, photo: [], promo: { on: false, title: '', text: '', btn: '', link: '', bg: '#fde8f2' }, groups: [{ id: 'general', name: 'General', blurb: '' }] }, fold: c => c.name || 'New category',
      of: [words('name', 'Name', { max: 50 }), words('short', 'Short name for the menu bar', { max: 22 }), words('line', 'Line under the title', { t: 'area' }), show2, { k: 'groups', l: 'Dropdown headings', t: 'list', add: 'Add a heading', blank: { id: '', name: '', blurb: '' }, of: [words('name', 'Heading', { max: 40 }), words('blurb', 'Short line on the category page')] },
        { k: 'promo', l: 'Promo box in the dropdown', t: 'group', of: [show2, words('title', 'Title', { max: 60 }), words('text', 'Text'), words('btn', 'Button', { max: 24 }), link2(), words('bg', 'Background', { t: 'color' })] }, { k: 'photo', l: 'Photo on the home page', t: 'pics' }, words('bg', 'Banner colour', { t: 'color' }), words('ink', 'Banner text colour', { t: 'color' }), words('serif', 'Classic lettering for the title', { t: 'bool' })] }],
      async v => { const l = v.list; if (l.some(c => !c.name.trim() || !c.groups.length || c.groups.some(g => !g.name.trim()))) return 'Every category needs a name and at least one named heading.';
        const lost = S.products.filter(p => !l.some(c => c.id === p.cat && c.groups.some(g => g.id === p.group))); if (lost.length) return `${lost.length} products sit under a category or heading you removed, such as ${lost[0].name}. Move or delete them first, or hide the category instead.`; return put2('categories', l); }),
    offers: () => form('offers', 'Offers', 'Customers type the code at checkout. The first one that is running also shows on the Contact page.', { list: S.offers }, [{ k: 'list', t: 'list', l: '', add: 'Add an offer', blank: { id: '', on: true, code: '', title: '', type: 'percent', value: 10, min: 0, cat: '', from: '', to: '' }, fold: o => `${o.code || 'New offer'}${o.title ? ': ' + o.title : ''}`, of: [words('code', 'Code', { max: 20 }), words('title', 'What customers read', { max: 80 }), { k: 'type', l: 'Kind', t: 'select', o: () => [['percent', 'Percent off'], ['flat', 'Rupees off']] }, words('value', 'How much off', { t: 'num' }), words('min', 'Smallest order in ₹', { t: 'num' }), { k: 'cat', l: 'Works on', t: 'select', o: catChoice('Everything') }, words('from', 'Starts on', { t: 'date', h: 'Leave empty to start now' }), words('to', 'Ends on', { t: 'date', h: 'Leave empty for no end' }), { ...show2, l: 'Offer is running' }] }],
      async v => (v.list.some(o => !/^[\w-]{3,20}$/.test(o.code.trim()) || !(o.value > 0) || (o.type === 'percent' && o.value > 90)) ? 'Each offer needs a code of 3 to 20 letters or numbers and an amount above 0. Percent can go up to 90.' : put2('offers', v.list.map(o => ({ ...o, code: o.code.trim().toUpperCase() }))))),
    home: () => form('home', 'Home page', 'Banners, the hanging gallery, the season popup and the lines around them.', S.home, [
      { k: 'hero', l: 'Top of the page', t: 'group', of: [words('title', 'Headline', { max: 80 }), words('text', 'Text', { t: 'area' }), words('btn', 'First button', { max: 30 }), link2('link', 'First button opens'), words('btn2', 'Second button', { max: 30 }), link2('link2', 'Second button opens'), words('bg', 'Background', { t: 'color' })] },
      { k: 'gallery', l: 'Hanging gallery', t: 'group', of: [{ k: 'cat', l: 'Hang samples from', t: 'select', o: () => S.categories.map(c => [c.id, c.name]) }] },
      { k: 'popup', l: 'Season popup', t: 'group', h: 'Opens once for each visit.', of: [show2, words('title', 'Title', { max: 60 }), words('sub', 'Second line', { max: 80 }), words('text', 'Text', { t: 'area' }), words('btn', 'Button', { max: 30 }), link2(), words('from', 'Show from', { t: 'date' }), words('to', 'Show until', { t: 'date' }), words('bg', 'Background', { t: 'color' }), { k: 'photo', l: 'Picture', t: 'pics' }] },
      { k: 'slides', l: 'Colour banners', t: 'list', add: 'Add a banner', blank: { on: true, title: '', text: '', btn: '', link: '', bg: '#d9006f', ink: '#ffffff', product: '', photo: [] }, fold: s => s.title || 'New banner', of: [show2, words('title', 'Title', { max: 60 }), words('text', 'Text'), words('btn', 'Button', { max: 30 }), link2(), words('bg', 'Background', { t: 'color' }), words('ink', 'Text colour', { t: 'color' }), { k: 'photo', l: 'Picture', t: 'pics', px: 1200 }, { k: 'product', l: 'Or use a product’s picture', t: 'select', o: () => [['', 'None'], ...S.products.map(p => [p.id, p.name])] }] },
      { k: 'strip', l: 'Lines in the top strip', t: 'list', add: 'Add a line', blank: '' },
      { k: 'trust', l: 'Three promises above the footer', t: 'list', add: 'Add a promise', blank: { icon: 'proof', title: '', text: '' }, of: [{ k: 'icon', l: 'Picture', t: 'select', o: () => [['press', 'Printer'], ['proof', 'Checked page'], ['rupee', 'Rupee'], ['pin', 'Map pin'], ['phone', 'Phone'], ['chat', 'Chat']] }, words('title', 'Title', { max: 40 }), words('text', 'Text', { max: 80 })] },
      { k: 'band', l: 'Colour-changing band', t: 'group', of: [show2, words('title', 'Title', { max: 80 }), words('text', 'Text'), words('btn', 'Button', { max: 30 }), link2()] },
      { k: 'signup', l: 'Email sign-up', t: 'group', of: [show2, words('title', 'Title', { max: 80 })] }], v => put2('home', v)),
    pages: () => form('pages', 'Pages', 'Text pages such as About us and the guides. Links to them sit in the footer.', { list: S.pages }, [{ k: 'list', t: 'list', l: '', add: 'Add a page', blank: { id: '', title: '', col: 'info', body: '', photo: [], on: true }, fold: p => p.title || 'New page', of: [words('title', 'Title', { max: 60 }), { k: 'body', l: 'Text', t: 'area', rows: 12, h: 'Start a line with ## to make it a heading' }, { k: 'photo', l: 'Picture', t: 'pics', px: 1200 }, { k: 'col', l: 'Footer column', t: 'select', o: () => [['info', 'Information'], ['help', 'Helpful links'], ['', 'Not in the footer']] }, show2] }],
      async v => (v.list.some(p => !p.title.trim()) ? 'Every page needs a title.' : put2('pages', v.list))),
    settings: () => { const upiNow = d => upiOk(d.payment.upi) ? `<b>Test your QR code</b><div class="qrbox">${qrSvg(upiLink({ id: 'TEST', total: 1 }, d.payment))}</div><p class="hint">Scan it with your phone. It should show your own name and ₹1.</p>` : d.payment.upi ? '<p class="err">A UPI ID looks like name@bank.</p>' : '<b>UPI is not set yet</b><p class="hint">Type your UPI ID and a test QR code appears here.</p>';
      form('settings', 'Shop and payment', 'Your UPI ID, QR code, address, links and logo.', S.settings, [
        { k: 'payment', l: 'UPI payment', t: 'group', h: 'Money goes straight from the customer to your account.', of: [words('upi', 'UPI ID', { ph: 'yourname@bank', h: 'Find it in GPay, PhonePe or Paytm under your profile' }), words('payee', 'Name on the UPI account', { max: 60 }), { k: 'qr', l: 'Your UPI QR code image', t: 'pics', btn: 'Upload QR code', px: 1000, h: 'The site also makes its own QR code with the exact amount' }, words('mobile', 'UPI mobile number, if you want to show it', { max: 16 }), words('note', 'Note for customers after they pay', { t: 'area' })] },
        { k: 'contact', l: 'Contact and links', t: 'group', of: [words('whatsapp', 'WhatsApp number with country code', { max: 16, h: 'Digits only, for example 91 and then the 10 digit number' }), words('phone', 'Phone for calls', { max: 20 }), words('email', 'Email shown to customers', { max: 80 }), words('instagram', 'Instagram link'), words('facebook', 'Facebook link'), words('justdial', 'Justdial link', { max: 500 }), words('maps', 'Google Maps link')] },
        { k: 'shop', l: 'Shop', t: 'group', of: [words('name', 'Shop name', { max: 40 }), words('tagline', 'Tagline', { max: 80 }), words('since', 'Small line under the logo', { max: 30 }), { k: 'logo', l: 'Your own logo', t: 'pics', px: 400, h: 'Leave empty to use the folded M' }, words('address', 'Address', { t: 'area' }), words('hours', 'Opening hours', { ph: 'Monday to Saturday, 10 am to 8 pm' })] },
        { k: 'delivery', l: 'Delivery', t: 'group', of: [words('pickup', 'Customers can collect from the shop', { t: 'bool' }), words('deliver', 'We deliver', { t: 'bool' }), words('fee', 'Delivery charge in ₹', { t: 'num', h: '0 means “We will confirm”' }), words('freeAbove', 'Free delivery on orders above ₹', { t: 'num', h: '0 means never free' }), words('note', 'Note about delivery', { t: 'area' })] },
        { k: 'owner', l: 'Private', t: 'group', of: [words('notify', 'Email for order alerts', { h: 'Never shown to customers. Email alerts are not switched on yet.' })] }],
        async v => { v.payment.upi = v.payment.upi.trim(); if (v.payment.upi && !upiOk(v.payment.upi)) return 'The UPI ID should look like name@bank.'; const bad = ['instagram', 'facebook', 'justdial', 'maps'].find(k => v.contact[k] && !/^https:\/\//.test(v.contact[k])); if (bad) return `The ${bad} link should start with https://`; if (v.contact.whatsapp && !phoneOk(v.contact.whatsapp)) return 'The WhatsApp number should be 91 and then 10 digits.'; return put2('settings', v); },
        { after: `<aside class="oprev" id="upiT"></aside>`, extra: '<a class="quiet" href="#owner-password">Change password</a>', preview: d => { $('upiT').innerHTML = upiNow(d); } }); },
    backup: () => {
      box().innerHTML = shell('backup', `<div class="oh"><div><h1>Backup</h1><p class="lead">${Store.remote ? 'Your shop is saved in Supabase. Copy it here now and then to keep a copy of your own.' : 'Everything you change is kept in this browser only. Copy it here to move it to another computer or to the live website.'}</p></div></div>
        <div class="stack onarrow"><h2>Copy out</h2><p class="hint">Products, prices, menu, pages and settings. Orders are not included.</p><textarea class="t" id="bOut" rows="6" readonly aria-label="Backup text"></textarea><div class="btns"><button class="btn" id="bCopy">Copy the backup</button></div>
        <h2>Bring in</h2><textarea class="t" id="bIn" rows="6" aria-label="Paste a backup"></textarea><p class="err" id="bErr" role="alert"></p><div class="btns"><button class="btn line" id="bGo">Use this backup</button></div>
        <h2>Start again</h2><p class="hint">Puts the sample shop back. Orders and enquiries stay.</p><div class="btns"><button class="btn line" id="bReset">Put the sample shop back</button></div></div>`);
      $('bOut').value = JSON.stringify({ manisha: 1, ...Object.fromEntries(Store.DOCS.map(d => [d, S[d]])) });
      const use = async all => { for (const d of Store.DOCS) if (all[d]) { const er = await put2(d, all[d]); if (er) return er; } S = await Store.load(); draft = null; redraw(); return ''; };
      $('bCopy').onclick = () => copyText($('bOut').value, 'Backup copied');
      $('bGo').onclick = async () => { let x; try { x = JSON.parse($('bIn').value); } catch { } const ok = x?.manisha && Store.DOCS.every(d => !x[d] || Array.isArray(x[d]) === Array.isArray(DEFAULTS[d])); if (!ok) { $('bErr').textContent = 'This is not a backup from this website. Paste the whole text.'; return; } const old = copyOf(S), er = await use(x); $('bErr').textContent = er; if (!er) { toast('Backup is in use', async () => { await use(old); FORMS.backup(); }); FORMS.backup(); } };
      $('bReset').onclick = async () => { const old = copyOf(S); for (const d of Store.DOCS) S[d] = await Store.reset(d); draft = null; redraw(); FORMS.backup(); toast('The sample shop is back', async () => { await use(old); FORMS.backup(); }); };
    },
  };

  /* ---------- Login ---------- */
  function serverLogin(change) {
    box().innerHTML = `<section class="wrap login">${change ? '' : `<div class="logoc">${Art.logo()}</div>`}<h1>${change ? 'Change password' : 'Owner login'}</h1><p class="lead">${change ? 'Use at least 8 letters or numbers.' : 'For the shop owner only.'}</p>
      <form class="stack" novalidate>${change ? '' : '<label class="f" for="em">Email<input class="t" id="em" type="email" autocomplete="username" maxlength="200"></label>'}<label class="f" for="pw1">${change ? 'New password' : 'Password'}<input class="t" id="pw1" type="password" autocomplete="${change ? 'new' : 'current'}-password" maxlength="100"></label>${change ? '<label class="f" for="pw2">Type it again<input class="t" id="pw2" type="password" autocomplete="new-password" maxlength="100"></label>' : ''}<p class="err" role="alert"></p><button class="btn big">${change ? 'Save password' : 'Log in'}</button></form><a class="quiet" href="${change ? '#owner-settings' : '#home'}">${change ? 'Back to settings' : 'Back to the shop'}</a></section>`;
    const f = box().querySelector('form'), b = f.querySelector('.btn'), err = f.querySelector('.err'); f.querySelector('input').focus();
    f.onsubmit = async e => { e.preventDefault(); const p = $('pw1').value;
      if (!check(f, change ? [['pw1', p.length >= 8, 'Use at least 8 letters or numbers.'], ['pw2', $('pw2').value === p, 'The two passwords are not the same.']] : [['em', /^\S+@\S+$/.test(val('em')), 'Enter your email address.'], ['pw1', p, 'Enter your password.']])) return;
      b.disabled = true;
      if (change) { const ok = await Store.setPass(p); b.disabled = false; if (!ok) { err.textContent = Store.problem; return; } location.hash = 'owner-settings'; toast('Password changed'); return; }
      b.textContent = 'Opening your shop'; const ok = await Store.login(val('em'), p);
      if (!ok) { b.disabled = false; b.textContent = 'Log in'; err.textContent = Store.problem; return; }
      S = Store.loaded; draft = null; dirty = false; redraw(); // the owner also sees what is hidden from customers
      if (location.hash === '#owner') location.hash = 'owner-orders'; else show(location.hash.slice(1)); };
  }
  function login(change) {
    if (Store.remote) return serverLogin(change);
    const first = !Store.hasOwner() || change;
    box().innerHTML = `<section class="wrap login">${change ? '' : `<div class="logoc">${Art.logo()}</div>`}<h1>${change ? 'Change password' : first ? 'Create the owner password' : 'Owner login'}</h1><p class="lead">${first ? 'Choose a password with at least 6 letters or numbers. You use it to manage the shop in this browser.' : 'For the shop owner only.'}</p>
      <form class="stack" novalidate><label class="f" for="pw1">Password<input class="t" id="pw1" type="password" autocomplete="${first ? 'new' : 'current'}-password" maxlength="100"></label>${first ? '<label class="f" for="pw2">Type it again<input class="t" id="pw2" type="password" autocomplete="new-password" maxlength="100"></label>' : ''}<p class="err" role="alert"></p><button class="btn big">${first ? 'Save password' : 'Log in'}</button></form><a class="quiet" href="${change ? '#owner-settings' : '#home'}">${change ? 'Back to settings' : 'Back to the shop'}</a></section>`;
    const f = box().querySelector('form'); $('pw1').focus();
    f.onsubmit = async e => { e.preventDefault(); const p = $('pw1').value;
      if (first) { if (!check(f, [['pw1', p.length >= 6, 'Use at least 6 letters or numbers.'], ['pw2', $('pw2').value === p, 'The two passwords are not the same.']])) return; if (!await Store.setPass(p)) { f.querySelector('.err').textContent = 'This browser is blocking storage, so the password could not be saved.'; return; } }
      if (!await Store.login(p)) { f.querySelector('.err').textContent = 'That password is not right. Try again.'; $('pw1').select(); return; }
      if (change || location.hash === '#owner') location.hash = change ? 'owner-settings' : 'owner-orders'; else show(location.hash.slice(1)); if (change) toast('Password changed'); };
  }

  async function show(h) {
    document.title = `Owner | ${S.settings.shop.name}`;
    if (!Store.isOwner()) return login();
    const rest = h.replace(/^owner-?/, '') || 'orders', [tab, id] = rest.split('--');
    if (rest !== draftAt && draftAt && dirty) { toast('Your last changes were not saved', (at => () => { location.hash = 'owner-' + at; })(draftAt)); if (rest === 'products' || !FORMS[tab]) { /* keep the draft so that Undo can bring it back */ } }
    const [o, q] = await Promise.all([Store.waiting('orders'), Store.waiting('enquiries')]); counts = { orders: o, enquiries: q }; if (!Store.isOwner()) return login();
    if (tab === 'password') login(true); else if (tab === 'products') id ? product(id) : products(); else if (tab === 'orders') await orders(); else if (tab === 'enquiries') await enquiries(); else if (FORMS[tab]) FORMS[tab](); else { location.replace('#owner-orders'); return; }
    if ($('oOut')) $('oOut').onclick = () => { Store.logout(); draft = null; location.hash = 'home'; };
    const cur = box().querySelector('.owner nav [aria-current]'); if (cur) cur.parentNode.scrollLeft = cur.offsetLeft - 60;
    if (show.last !== h) scrollTo(0, 0); show.last = h;
  }
  addEventListener('beforeunload', e => { if (dirty && document.body.classList.contains('own')) e.preventDefault(); });
  return { show };
})();
