# How the server side works

Set-up steps for the owner are in [SUPABASE.md](SUPABASE.md).

`js/supabase.js` and `js/store.js` have the same methods. With a key in `js/config.js` the site uses Supabase, without one it uses the browser. No other file talks to the server.

## Tables

| Table | Holds | Who can read | Who can write |
|---|---|---|---|
| `products`, `categories`, `offers`, `pages` | one row each, as json, with its place in the list | Everyone, only what is showing. The owner reads all | Owner |
| `shop` | `settings`, `home`, `private` (the owner's alert email) | Everyone, except `private` | Owner |
| `orders` | orders and payment details | Owner. A customer opens one order through `get_order` with its secret key | `place_order` and `claim_payment`, then the owner |
| `enquiries` | quotes, samples, messages, chat leads, sign-ups | Owner | Anyone may add, the owner changes |
| `owners` | the one owner account | Nobody | Nobody, only `setup.sql` |
| `hits` | a count of recent requests, for the limit | Nobody | The functions |

Files: the `pictures` bucket is public, for the shop's own photos. The `artwork` bucket is private, for what customers attach (15 MB each). The owner opens those through links that last one hour.

## What the database does itself

- **Prices.** `place_order` works out every price from the saved products and offers. If the customer's page showed another total, the order is refused and the page loads the new prices. Its sums must stay the same as `priceOf()`, `discount()` and `ship()` in `js/shop.js`.
- **Payments.** A customer can only add a transaction ID or screenshot. Only the owner can mark an order as paid.
- **Limits.** 40 orders and enquiries an hour from one connection, 200 attached files an hour in all.

## Still to do

- **Email alerts** for new orders and enquiries. This needs a server function and an email service.
- **A captcha**, if spam starts.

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

