# Connect the shop to Supabase

Do these steps once, in this order. They take about ten minutes. Never put the **secret key**, the **service_role key** or the **database password** in this repository or in a chat.

## 1. Switch off sign-ups

**Authentication > Sign In / Providers**. Turn **Allow new users to sign up** off and save. Only you should have a login.

## 2. Make your owner login

**Authentication > Users > Add user > Create new user**. Type your email and a strong password, tick **Auto Confirm User**, and create it. This is the login for the owner side of the website.

## 3. Set up the database

1. Open [`supabase/setup.sql`](../supabase/setup.sql) and press the copy button.
2. In Supabase open **SQL Editor > New query**, paste, and press **Run**.
3. If Supabase warns that the query changes or removes things, that is the script replacing its own rules. Go on.
4. At the bottom you should read "Setup finished. The shop owner is" and your email.

If it says "Create the owner login first", do step 2 and run it again. The script can be run any number of times. It does not delete products, orders or enquiries.

## 4. Add the publishable key

1. In Supabase open **Settings > API Keys** and copy the **Publishable key**. It starts with `sb_publishable_`. This key is made to be public.
2. In [`js/config.js`](../js/config.js) paste it between the quotes after `supabaseKey`, and commit.

While the key is empty, the site works as before and saves in the visitor's browser.

## 5. Log in once

Open the website, click **Owner login** at the bottom, and use the email and password from step 2. The first login copies the sample shop into the database. After that, everything you save shows to every customer.

If you already changed things in the browser version, open **Backup** there first, copy the text, and paste it into **Backup** after logging in.

## Good to know

- **Forgot the password?** Change it in the Supabase dashboard under Authentication > Users.
- **Free plan:** Supabase pauses a free project that nobody uses for about a week. The site then shows the last copy of the shop, and orders cannot be sent until you press **Restore** in the dashboard.
- **New orders** appear under **Owner > Orders**. There is no email alert yet, so look there, or watch WhatsApp.
