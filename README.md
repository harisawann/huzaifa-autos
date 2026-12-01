# Huzaifa Autos

E-commerce website for Huzaifa Autos (heavy vehicle / truck spare parts, Talagang, Pakistan).
Stack: Next.js (App Router) + TypeScript + Tailwind CSS + Supabase, hosted on Vercel.

## Run on your computer

```bash
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
# open .env.local and paste your 3 Supabase values
npm run dev                      # open http://localhost:3000
```

## Database (Supabase) - run once, in this order, in SQL Editor
`supabase/setup_all.sql` (fresh project) OR just the new migration files you have not run yet
(`supabase/migrations/000X_*.sql`). Then create your admin user (see `supabase/first_admin.sql`).

## Deploy on Vercel
1. Push this folder to a private GitHub repository (`.env.local` is ignored by git, so your keys are not uploaded).
2. On vercel.com: **Add New -> Project**, import the repository.
3. Under **Environment Variables** add the same 4 variables as `.env.example`
   (`NEXT_PUBLIC_SITE_URL` = your real website address). Never prefix the service-role key with `NEXT_PUBLIC_`.
4. Click **Deploy**.
5. In Supabase: **Authentication -> URL Configuration**, set Site URL to your Vercel address.

## Replacing the hero truck drawing
Put your own photo in `public/images/` and replace `<HeroTruck />` in `src/components/home/Hero.tsx` with a `next/image`.
