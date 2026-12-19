# Huzaifa Autos: Project Documentation

Online catalogue and ordering website for **Huzaifa Autos**, a heavy-truck spare parts shop in Talagang, Pakistan (Hino, Isuzu, Nissan Diesel). English and Urdu (right-to-left). Prices in PKR. Customers order as guests; the owner manages everything from a private admin panel.

## 1. Tech stack
| Part | Technology |
|---|---|
| Website | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 (colour tokens in `src/app/globals.css`) |
| Database, login, images | Supabase (Postgres, Auth, Storage, Row Level Security) |
| Hosting | Vercel |
| Other | Framer Motion, lucide-react icons, zod (validation) |

## 2. Folder map
| Path | What it holds |
|---|---|
| `src/app/[locale]/` | Public pages (`/en/...`, `/ur/...`): home, products, brands, categories, search, cart, checkout, order confirmation, about, contact, privacy, terms |
| `src/app/admin/` | Admin panel (`/admin/...`): login and the protected `(panel)` pages |
| `src/app/actions/` | Public server actions: `cart.ts` (load cart prices), `orders.ts` (place order) |
| `src/app/admin/actions/` | Admin server actions: auth, products, categories, brands, operations (stock, orders, notes, settings) |
| `src/components/` | UI pieces: `layout`, `home`, `products`, `cart`, `ui`, `admin` |
| `src/lib/data/catalog.ts` | All public database reads |
| `src/lib/supabase/` | Four Supabase clients (see section 5) |
| `src/lib/i18n/` | Language config and the English/Urdu text dictionaries |
| `src/lib/admin/` | Admin login check (`auth.ts`) and shared helpers |
| `src/lib/hero-images.ts` | Homepage banner photo list |
| `src/middleware.ts` | Redirects `/` to `/en`; guards `/admin` |
| `supabase/migrations/` | Database setup files `0001` to `0008` |
| `supabase/setup_all.sql` | All migrations joined in one file |
| `supabase/first_admin.sql` | Makes your first admin account |
| `public/hero/` | Banner photos |

## 3. Public website
- **Languages:** `/en` and `/ur`. Urdu pages switch to right-to-left and the Nastaliq font. Text lives in `src/lib/i18n/dictionaries/`.
- **Browsing:** products, brands, categories, search (by name, SKU or part number), product detail with gallery, price, stock, part numbers and verified vehicle compatibility.
- **Sale price:** when a sale price is set, customers pay it and the regular price shows struck through.
- **Cart:** stored in the visitor's browser (product ids and quantities only). Prices are always re-read from the database.
- **Checkout:** guest checkout (name, phone, city, address). The order is created by the database function `create_order`, which checks price and stock and locks the stock. There is no online payment; payment is arranged with the shop.
- **Order confirmation:** `/[locale]/order/[uuid]`. The link uses a random id and shows no phone or address.
- **WhatsApp:** inquiry buttons appear only after a WhatsApp number is saved in admin settings.
- **Speed:** public pages are cached for 60 seconds (ISR). Admin changes refresh the cache for `/en` and `/ur`.
- **Banner:** `src/lib/hero-images.ts` lists photos from `public/hero/`; two or more slide every 3 seconds.

## 4. Admin panel (`/admin`)
Sign in with an email and password created in Supabase.

| Module | What you can do |
|---|---|
| Dashboard | Counts (products, orders, pending, completed, customers, stock, low, out), 30-day sales chart, order status overview, low-stock alerts, recent orders, activity |
| Products | Add, edit, delete; English and Urdu name and description; SKU; regular and sale price; part numbers; specifications; compatibility; stock and alert level; multiple images; featured and published; publish toggle in the list |
| Categories | Add, edit, delete; image; order; active flag |
| Brands and Models | Add, edit, delete brands and vehicle models |
| Inventory | Set stock for each product; stock history of every change |
| Orders | Search; filter by status and dates; details; change status; internal notes; payment info. Cancelling returns stock once |
| Customers | List with order count and total spent; order history |
| Business Settings | Name, address, phone, WhatsApp, email, hours, delivery info, about text, announcement text, social links |

**Roles** (table `admin_profiles`): `owner` and `admin` can change everything. `staff` can handle orders, inventory and customers only.

**Order statuses:** pending, confirmed, processing, shipped, out for delivery, delivered, cancelled.

The admin screens are in English. Urdu fields (name, description) use right-to-left input.

## 5. Security design
- **Row Level Security** on every table. Visitors see only published and active items. Orders, customers and settings are visible only to admin accounts.
- **Admin check at three layers:** middleware, the panel layout, and every server action (`guardAction`). Being logged in to Supabase is not enough; the account must be in `admin_profiles`. Nobody can make themselves an admin from the browser.
- **Four Supabase clients:**
  - `client.ts`: browser, public key.
  - `server.ts`: server, acts as the logged-in user.
  - `public.ts`: server, no login, for cached public reads.
  - `admin.ts`: **service-role key**, server only; used only to create orders and show the order confirmation.
- **Never expose** `SUPABASE_SERVICE_ROLE_KEY`. It must not start with `NEXT_PUBLIC_`.
- Order creation, stock changes and order status changes run inside database functions so they are all-or-nothing.
- Image uploads go to the `product-images` bucket (JPG, PNG, WebP, up to 5 MB); only admins can write.

## 6. Database
**Tables (16):** admin_profiles, brands, vehicle_models, categories, products, product_images, product_part_numbers, product_compatibility, inventory, customers, orders, order_items, order_status_history, order_notes, stock_movements, business_settings.

**Migrations (run in order in the Supabase SQL Editor):**
| File | Purpose |
|---|---|
| 0001_schema | Tables |
| 0002_rls | Row Level Security |
| 0003_create_order | Safe order creation |
| 0004_storage | Image storage bucket and rules |
| 0005_search | Product search |
| 0006_admin | Roles, sale price, stock history, order history and notes, status functions |
| 0007_admin_save_product | Saves a product in one step |
| 0008_grants | Table permissions for the API roles |

New database: run `supabase/setup_all.sql` once. Existing database: run only the files you have not run yet.

## 7. Setup and running
1. Install Node.js. Run `npm install`.
2. Copy `.env.example` to `.env.local` and fill four values:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL`
3. Run `setup_all.sql` in Supabase.
4. Create a user in Supabase (Authentication, Users, tick Auto Confirm), then run `supabase/first_admin.sql` with that email.
5. `npm run dev` for development, or `npm run build` then `npm start` for the real speed.
6. Commands: `npm run lint`, `npx tsc --noEmit`.

## 8. Deploying (Vercel)
1. Push the project to GitHub and import it in Vercel.
2. In Settings, Environment Variables, add the same four variables. Set `NEXT_PUBLIC_SITE_URL` to the live address.
3. Redeploy (the `NEXT_PUBLIC_` values are fixed at build time).
4. In Supabase, Authentication, URL Configuration, set Site URL to the live address. Consider turning off public sign-ups.

## 9. Everyday tasks
| Task | Where |
|---|---|
| Add a product | Admin, Products, Add product |
| Change stock | Admin, Inventory |
| Handle an order | Admin, Orders, open the order, change status |
| Set WhatsApp, phone, address | Admin, Business Settings |
| Change banner photos | Put files in `public/hero/`, edit `src/lib/hero-images.ts`, push to GitHub |
| Add another admin | Create user in Supabase Auth, then insert a row in `admin_profiles` with its role |
| Change colours | `src/app/globals.css` (`@theme` section) |
| Change website text | `src/lib/i18n/dictionaries/en.ts` and `ur.ts` |

## 10. Troubleshooting
| Symptom | Cause and fix |
|---|---|
| "Supabase is not configured" | Environment variables missing. Locally fill `.env.local` and restart; on Vercel add them and redeploy |
| Login says not an administrator | Account is not in `admin_profiles`. Run `first_admin.sql` |
| "permission denied for table ..." (42501) | Run `0008_grants.sql` |
| Image will not upload | Must be JPG, PNG or WebP under 5 MB |
| Banner photo broken | Real JPG with the exact file name; check `http://localhost:3000/hero/<name>` |
| Admin change not visible on the site | Wait up to 60 seconds, then refresh |
| Slow in development | `npm run dev` compiles each page on first visit; test with `npm run build` and `npm start` |

## 11. Known limits and ideas
- Admin screens are English only.
- No customer accounts and no online payment.
- Banner photos are changed in code, not in admin.
- Tested locally with a simulated database and test browser. Check uploads and login on the real Supabase after each deploy.
- Ideas: order email alerts, daily low-stock email, AI help for writing English and Urdu product descriptions, website chat assistant.
