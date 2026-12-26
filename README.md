# Manisha Printers

The website of Manisha Printers, Station Road, Chalisgaon. Customers browse, price and order printing, and pay by UPI. The owner manages everything from the owner side.

Plain HTML, CSS and JavaScript. There is nothing to install and no build step.

## Open it

Run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

## The owner side

Click **Owner login** at the bottom of any page. With Supabase you log in with your email and password. Without it, you choose a password the first time. From there you can change:

- Orders and enquiries: see them, set a status, press **Payment received**
- Products: photos, prices, paper, size, finish, quantity discounts, HOT and NEW tags
- Categories and menu: the dropdowns and their promo boxes
- Offers, home page banners, the season popup and text pages
- Shop and payment: **UPI ID, UPI QR code**, address, WhatsApp, links and logo
- Backup: copy everything out and bring it in on another computer

## The server

The shop can run on Supabase, so that orders reach the owner and changes show to every customer. [docs/SUPABASE.md](docs/SUPABASE.md) has the steps. Until the publishable key is in `js/config.js`, everything is saved in the visitor's own browser, an order reaches the shop only through **Send order on WhatsApp**, and the owner password only hides the owner pages.

[docs/BACKEND.md](docs/BACKEND.md) explains the tables and rules, and what is still to do.

## Good to know before going live

All prices, offers and sample pictures are examples. The refund, privacy and terms pages are drafts to check.

## Files

| File | What it does |
|---|---|
| `index.html` | The page frame |
| `css/site.css` | All styling |
| `js/data.js` | Starting categories, products, prices and text |
| `js/art.js` | Drawn sample pictures and the logo |
| `js/config.js` | The Supabase address and publishable key |
| `js/store.js` | Saves in the browser, used without a key |
| `js/supabase.js` | Saves in Supabase, used with a key |
| `supabase/setup.sql` | Tables, rules and functions for Supabase |
| `js/gallery.js` | The hanging gallery |
| `js/shop.js` | Customer pages, cart, checkout, UPI, chat |
| `js/owner.js` | Owner side |
| `js/vendor/qrcode.js` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT licence |
