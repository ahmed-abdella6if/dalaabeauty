# Dalaa Beauty — bilingual e-commerce store

Arabic-first (RTL) / English (LTR) storefront and admin dashboard for **Dalaa Beauty**.
React + Vite + Tailwind CSS v4, Supabase (Postgres, Auth, Storage, Realtime), deployed on Vercel.
Cash on delivery only — there is **no online payment** anywhere in the code.

---

## 1. Set up Supabase (one time, ~10 minutes)

1. Create a project at <https://supabase.com/dashboard> (region: **Frankfurt / eu-central-1** is closest to Egypt).
2. Open **SQL Editor** (always a **new, empty query with nothing highlighted** — the editor runs only the highlighted text if there is a selection) and run, in order:
   1. `supabase/migrations/20261126000001_schema.sql` — tables, indexes, RLS, functions, storage bucket.
   2. `supabase/migrations/20261126000002_seed.sql` — store settings, 27 governorates with shipping fees, 3 categories, the 5 initial products.
   3. `supabase/migrations/20261127000003_packages_payment.sql` — packages (bundles) and the payment-method / payment-note fields.
   4. `supabase/migrations/20261129000004_confirmation_wording.sql` — confirmation by WhatsApp or phone call in the default texts.
   5. `supabase/migrations/20261130000005_content_results_returns.sql` — final product texts & prices, the “باكدج دلع” package, the returns policy and the customer-results gallery.
   6. `supabase/migrations/20261130000006_security_fixes.sql` — stock reserved on confirmation, 10-per-item cap, least-privilege grants.

3. **Create your admin account**
   - Authentication → Users → **Add user** → enter your email + a strong password → tick **Auto Confirm User**.
   - SQL Editor → run (with your email):
     ```sql
     insert into public.admins (user_id)
     select id from auth.users where email = 'you@example.com'
     on conflict do nothing;
     ```
   - Only users in `public.admins` can open the dashboard. Any other login is rejected — by the database, not just the UI.
4. Authentication → Sign In / Providers → **turn off "Allow new users to sign up"** (customers never need accounts), and set the minimum password length to 10+.
5. Project Settings → API → copy the **Project URL** and the **anon / publishable** key.

> Never put the `service_role` key in this project. The site only needs the public anon key; all protection is done by Row Level Security.

## 2. Run locally

```bash
cp .env.example .env      # then paste your URL + anon key
npm install
npm run dev               # http://localhost:5173
```

- Store: `/` · Admin: `/admin` (login at `/admin/login`)

## 3. Deploy to Vercel

1. Push this folder to a GitHub repo and import it in Vercel (framework: **Vite**).
2. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (and optionally `VITE_SITE_URL`).
3. Deploy. `vercel.json` already handles clean URLs (`/product/dalaka`) and caching.
4. In Supabase → Authentication → URL Configuration, set **Site URL** to your Vercel domain.

Everything you change in the dashboard (products, prices, shipping, WhatsApp template, social links, logo, banner) shows up on the live site immediately — no redeploy.

---

## What's where

| Path | Purpose |
|---|---|
| `src/pages/` | Storefront pages: Home, Shop, ProductPage, Cart, Checkout, OrderSuccess, NotFound |
| `src/pages/admin/` | Dashboard, Orders, OrderDetail, Products, ProductForm, Categories, Settings, Login |
| `src/components/` | Reusable UI (layout, product cards, home sections, admin widgets) |
| `src/context/` | Language (AR/EN + RTL/LTR), Store settings, Cart (persisted), Auth |
| `src/i18n/` | All interface text in Arabic & English (`translations.js`, `admin.js`) |
| `src/lib/` | Supabase client, data API, price/phone formatting, shipping, WhatsApp link builder, analytics |
| `src/index.css` | Brand theme (colors taken from the logo), fonts, components |
| `supabase/migrations/` | Complete SQL schema, RLS policies, functions, seed data |
| `public/` | Logo, logo mark, favicon, Open Graph image |

### Brand palette (from the logo)
- Rose `#D8ABA6` — the calligraphy
- Cream `#F7F3E8` — the background
- Plum `#7A4450` — the ribbon & tagline (primary buttons, text)

Change them in one place: the `@theme` block at the top of `src/index.css`.

---

## Security model

- **Products / categories**: anyone can read *active* items; only admins can create, edit or delete (RLS).
- **Orders**: visitors have **no** read/insert/update permission on `orders` or `order_items`.
  Orders are created only through the `place_order()` database function, which:
  - validates name, Egyptian mobile (`01[0125]xxxxxxxx`, `+20…` accepted and normalized), governorate, address lengths;
  - reads **prices, discounts and stock from the database** (any price sent by the browser is ignored);
  - computes the shipping fee from the governorate / default fee / free-shipping rule;
  - checks stock is available (max 10 of any one item per order) and stores the shipping fee actually applied.
- **Stock is taken when an order is confirmed**, not at checkout, so fake or abandoned orders cannot mark products as sold out. Moving an order back to new / contacting or cancelling it returns the stock; confirming is refused if stock has run out.
- **Settings, shipping fees, social links, WhatsApp template**: public read (the site needs them), admin-only write.
- **Images**: public bucket `product-images`; only admins can upload/delete. Images are resized and converted to WebP in the browser before upload.
- Admin pages are code-split; customers never download the dashboard code.

The SQL was verified with 47 automated checks (RLS for anonymous / non-admin / admin users, price tampering, shipping rules, free-shipping threshold, stock handling, validation errors).

## WhatsApp confirmation

Each order has a **"تأكيد الطلب عبر واتساب"** button that opens `wa.me/20XXXXXXXXXX` with your template filled in
(`{customer_name}`, `{order_number}`, `{items}`, `{subtotal}`, `{shipping}`, `{total}`, `{phone}`, `{governorate}`, `{city}`, `{address}`, `{landmark}`, `{notes}`).
Nothing is sent automatically — you press **Send** inside WhatsApp. Edit the template in **Settings → رسالة التأكيد** (with a live preview).

## Analytics

`src/lib/analytics.js` pushes `view_item`, `add_to_cart`, `remove_from_cart`, `begin_checkout`, `purchase` and `search`
to `window.dataLayer` (and Meta Pixel if present). Paste your GTM / GA4 / Pixel snippet into `index.html` and the events flow automatically.
