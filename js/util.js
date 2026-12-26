/* Small helpers shared by every other script. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const num = v => (Number.isFinite(+v) ? +v : 0);
const slug = s => String(s).toLowerCase().trim().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const copyOf = v => JSON.parse(JSON.stringify(v));

/* ₹ with Indian commas. Small prices keep their paise. */
const inr = n => '₹' + num(n).toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

/* Links typed by the owner: only web pages, phone, mail and pages of this site. */
const link = u => (/^(https?:\/\/|tel:|mailto:|#)/i.test(String(u ?? '').trim()) ? String(u).trim() : '');
const colour = (c, d = '#fbe3ec') => (/^#[0-9a-f]{6}$/i.test(c) ? c : d);
const picture = s => (/^(data:image\/(png|jpe?g|webp|gif);base64,|https:\/\/)/i.test(s) ? s : '');
const phoneOk = v => { const d = String(v).replace(/\D/g, ''); return d.length >= 10 && d.length <= 13; };

/* Today as YYYY-MM-DD in the visitor's own time zone. */
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const inDates = o => (!o.from || o.from <= today()) && (!o.to || o.to >= today());
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/* Photos are made smaller before they are saved. */
async function shrink(file, max = 900) {
  const b = await createImageBitmap(file), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .82);
}

let toastTimer;
function toast(msg, undo) {
  const e = $('toast'); e.textContent = msg;
  if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { undo(); e.classList.remove('on'); }; e.append(b); }
  e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), undo ? 7000 : 3200);
}
async function copyText(text, done = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Copy did not work here. Select the text and copy it by hand.'); }
}

const I = {
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M16 16l5 5', cart: 'M5 8h14l1 13H4zM9 8V6a3 3 0 0 1 6 0v2', menu: 'M4 7h16M4 12h16M4 17h16', x: 'M6 6l12 12M18 6L6 18',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', phone: 'M6 3h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z',
  pin: 'M12 21s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12zM12 6.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5', quote: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7M15 3v4h4', up: 'M12 16V5M7 10l5-5 5 5M4 19h16',
  proof: 'M5 3h11l3 3v15H5zM9 13l2.500 2.500L16 10', rupee: 'M7 5h11M7 9h11M8 5h2.500a4.500 4.500 0 0 1 0 9H7l7 6', press: 'M7 8V3h10v5M5 8h14a2 2 0 0 1 2 2v7h-4M7 17H3v-7a2 2 0 0 1 2-2M7 14h10v7H7z', chat: 'M4 5h16v11H11l-5 4v-4H4z',
};
const icon = (n, size = 20) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const WA = '<svg class="wa-ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.600 15L2 22l5.200-1.400A10 10 0 1 0 12 2zm0 18.200a8.200 8.200 0 0 1-4.200-1.200l-.3-.2-3 .8.800-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.700-6.100c-.3-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.300 3 3 0 0 0-.9 2.200c0 1.300.9 2.500 1.100 2.700.100.200 1.900 2.900 4.500 4 1.700.7 2.300.8 3.200.6.500-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.6-.3z"/></svg>';
