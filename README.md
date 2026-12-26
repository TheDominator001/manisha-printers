# Manisha Printers

The website of Manisha Printers, Station Road, Chalisgaon. Customers browse, price and order printing, and pay by UPI. The owner manages everything from the owner side.

Plain HTML, CSS and JavaScript. There is nothing to install and no build step.

## Open it

Run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

## The owner side

Click **Owner login** at the bottom of any page. The first time, you choose a password. From there you can change:

- Orders and enquiries: see them, set a status, press **Payment received**
- Products: photos, prices, paper, size, finish, quantity discounts, HOT and NEW tags
- Categories and menu: the dropdowns and their promo boxes
- Offers, home page banners, the season popup and text pages
- Shop and payment: **UPI ID, UPI QR code**, address, WhatsApp, links and logo
- Backup: copy everything out and bring it in on another computer

## Good to know before going live

- Everything is saved in the visitor's own browser for now. An order reaches the shop only when the customer presses **Send order on WhatsApp**. What the owner changes shows only in the owner's browser.
- The owner password only hides the owner pages. It is not real security until there is a server.
- All prices, offers and sample pictures are examples. The refund, privacy and terms pages are drafts to check.

[docs/BACKEND.md](docs/BACKEND.md) lists what the Supabase step must add.

## Files

| File | What it does |
|---|---|
| `index.html` | The page frame |
| `css/site.css` | All styling |
| `js/data.js` | Starting categories, products, prices and text |
| `js/art.js` | Drawn sample pictures and the logo |
| `js/store.js` | The only place that reads and saves data |
| `js/gallery.js` | The hanging gallery |
| `js/shop.js` | Customer pages, cart, checkout, UPI, chat |
| `js/owner.js` | Owner side |
| `js/vendor/qrcode.js` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT licence |
