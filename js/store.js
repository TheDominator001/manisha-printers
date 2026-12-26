/* Storage without a server: everything stays in the visitor's own browser (localStorage).
   js/supabase.js has the same methods for the real shop and picks which one is used as `Store`. */
const LocalStore = (() => {
  const KEY = 'manisha-', DOCS = ['settings', 'home', 'categories', 'products', 'offers', 'pages'];
  const read = (k, d) => { try { const x = JSON.parse(localStorage.getItem(KEY + k)); return x ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };
  /* Settings saved by an older version of the site still get any newly added fields. */
  const fill = (saved, base) => { if (!saved || typeof saved !== 'object' || Array.isArray(saved) || Array.isArray(base)) return saved ?? copyOf(base); const o = { ...saved }; for (const k in base) o[k] = k in o ? (base[k] && typeof base[k] === 'object' ? fill(o[k], base[k]) : o[k]) : copyOf(base[k]); return o; };
  const hash = async s => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('manisha:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch { return 'plain:' + s; } };
  const session = { get: k => { try { return sessionStorage.getItem(KEY + k); } catch { return null; } }, set: (k, v) => { try { v == null ? sessionStorage.removeItem(KEY + k) : sessionStorage.setItem(KEY + k, v); } catch { } } };

  return {
    problem: '', // why the last save failed, in words for the reader. Empty here means the browser is full.
    stale: false, // true when the server could not be reached and older content is showing
    remote: false, // false: orders stay in this browser, so customers are asked to send them on WhatsApp too
    DOCS, session, read, write, fill,

    /* Shop content: one document per name in DOCS */
    async load() { return Object.fromEntries(DOCS.map(d => [d, fill(read(d, null), DEFAULTS[d])])); },
    async save(doc, value) { return write(doc, value); },
    async reset(doc) { try { localStorage.removeItem(KEY + doc); } catch { } return copyOf(DEFAULTS[doc]); },

    /* Lists that customers add to and only the owner reads: 'orders' and 'enquiries' */
    async list(kind) { return read(kind, []); },
    async waiting(kind) { return read(kind, []).filter(r => r.status === 'New').length; },
    async add(kind, row) { return write(kind, [row, ...read(kind, [])]); },
    async update(kind, id, change) { return write(kind, read(kind, []).map(r => (r.id === id ? { ...r, ...change } : r))); },
    async remove(kind, id) { return write(kind, read(kind, []).filter(r => r.id !== id)); },
    async find(kind, id) { return read(kind, []).find(r => r.id === id) || null; },

    /* A customer places an order, opens it again and says it is paid */
    async place(order) { return write('orders', [order, ...read('orders', [])]) ? order.id : ''; },
    async order(id) { return this.find('orders', id); },
    async claim(id, ref, file) { return this.update('orders', id, { pay: { state: 'claimed', ref, shot: file?.src || '' } }); },

    /* The visitor's own cart. It stays in the browser in every version. */
    cart: () => read('cart', []), saveCart: c => write('cart', c),

    /* Pictures. Returns something that works as an <img src>. */
    async upload(file, max) { return shrink(file, max); },

    /* A file from a customer. Only pictures can be kept here, other files are noted by name. */
    async attach(file) { let src = ''; if (file.type.startsWith('image/')) try { src = await shrink(file, 900); } catch { } return { name: file.name, src }; },

    /* The one owner login. In the browser version it only hides the owner pages. */
    hasOwner: () => !!read('pass', null),
    isOwner: () => session.get('owner') === '1',
    async setPass(p) { return write('pass', await hash(p)); },
    async login(p) { const ok = read('pass', null) === await hash(p); if (ok) session.set('owner', '1'); return ok; },
    logout() { session.set('owner', null); },
  };
})();
