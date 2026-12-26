# Moving from browser storage to Supabase

`js/store.js` is the only file that reads or saves data. Keep its method names, replace their bodies, and set `remote: true`. The site then stops asking customers to send orders on WhatsApp by hand.

## Tables

| Table | Columns | Who can read | Who can write |
|---|---|---|---|
| `content` | `name` (settings, home, categories, products, offers, pages), `value` json | Everyone | Owner |
| `private_settings` | `notify_email` | Owner | Owner |
| `orders` | `id`, `at`, `status`, customer fields, `items` json, totals, `pay` json | Owner. A customer reads one order through a function that needs its secret link | Created by a function, changed by the owner |
| `enquiries` | `id`, `at`, `kind`, `status`, `name`, `phone`, `email`, `fields` json, `files` json | Owner | Anyone may add, owner may change |

Turn on row level security for every table. `settings.owner.notify` must move out of `settings` into `private_settings`, because `content` is public.

## What the server must do itself

- **Prices.** Work out the total again from `products` and `offers` when an order is placed. Never trust the total sent by the browser.
- **Payment details.** When a customer sends a UPI transaction ID, only that field and the screenshot may change. `received` is set by the owner only.
- **Order links.** The order number is easy to guess, so give each order a long random key as well.
- **Login.** One owner account in Supabase Auth, with sign-ups switched off. Remove the browser password.
- **Files.** One public bucket for product photos and one private bucket for customer artwork, with a size limit and a list of allowed types (PDF, CDR, AI, PSD, images).
- **Spam.** A captcha and a rate limit on orders and enquiries.
- **Email.** Send the owner an email for each new order or enquiry.

## UPI

Direct UPI does not tell the website that money arrived. The owner checks the bank or UPI app and presses **Payment received**. Automatic checking needs a payment gateway, which charges a fee.

## Chat box: AI matching and WhatsApp

Today `findProducts()` in `js/shop.js` matches words, colours and a price limit. To use AI and send photos automatically, add one server function:

1. It receives the name, WhatsApp number, consent and interest from the chat box.
2. It sends the interest and a short product list to the Claude API and gets back the best product ids. The API key stays on the server.
3. It sends those photos through the WhatsApp Business Cloud API. This needs a verified Meta business account, a number for the API and an approved message template. Meta charges for template messages.
4. It saves the lead in `enquiries`.

## Vercel

Import the repository, choose **Other** as the framework, leave the build command empty and the output folder as the root.

## Moving the owner's changes

Browser storage belongs to one web address. Before moving to a new address, open **Owner > Backup**, copy the text, and paste it into the same page on the new site.
