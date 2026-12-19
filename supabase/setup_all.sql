-- Huzaifa Autos: core schema
create extension if not exists pg_trgm with schema extensions;

-- ---------- helpers ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- admin_profiles ----------
create table public.admin_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_profiles where id = auth.uid());
$$;

-- ---------- brands ----------
create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  name_ur text,
  logo_path text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- vehicle_models ----------
create table public.vehicle_models (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete restrict,
  slug text not null,
  name text not null,
  name_ur text,
  year_from int,
  year_to int,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (brand_id, slug),
  check (year_to is null or year_from is null or year_to >= year_from)
);
create index vehicle_models_brand_idx on public.vehicle_models (brand_id);

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  name_ur text,
  description text,
  image_path text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- products ----------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  slug text not null unique,
  name_en text not null,
  name_ur text,
  brand_id uuid references public.brands (id) on delete restrict,
  category_id uuid references public.categories (id) on delete restrict,
  description_en text,
  description_ur text,
  specifications jsonb not null default '{}'::jsonb,
  price_pkr numeric(12,2) not null check (price_pkr >= 0),
  condition text not null default 'new' check (condition in ('new', 'used', 'refurbished')),
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_brand_idx on public.products (brand_id);
create index products_category_idx on public.products (category_id);
create index products_published_idx on public.products (is_published, is_featured);
create index products_name_trgm on public.products using gin (name_en extensions.gin_trgm_ops);
create index products_sku_trgm on public.products using gin (sku extensions.gin_trgm_ops);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- product_images ----------
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);
create unique index product_images_one_primary on public.product_images (product_id) where is_primary;

-- ---------- product_part_numbers ----------
create table public.product_part_numbers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  part_number text not null,
  part_number_normalized text generated always as
    (regexp_replace(upper(part_number), '[^A-Z0-9]', '', 'g')) stored,
  kind text not null default 'oem' check (kind in ('oem', 'aftermarket', 'other')),
  created_at timestamptz not null default now(),
  unique (product_id, part_number)
);
create index part_numbers_norm_trgm on public.product_part_numbers
  using gin (part_number_normalized extensions.gin_trgm_ops);

-- ---------- product_compatibility ----------
create table public.product_compatibility (
  product_id uuid not null references public.products (id) on delete cascade,
  vehicle_model_id uuid not null references public.vehicle_models (id) on delete cascade,
  verified boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  primary key (product_id, vehicle_model_id)
);
create index compat_model_idx on public.product_compatibility (vehicle_model_id);

-- ---------- inventory ----------
create table public.inventory (
  product_id uuid primary key references public.products (id) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  low_stock_threshold int not null default 0 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);
create trigger inventory_updated_at before update on public.inventory
  for each row execute function public.set_updated_at();

-- ---------- customers (guest checkout; no customer logins) ----------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  city text not null,
  address text not null,
  created_at timestamptz not null default now()
);
create index customers_phone_idx on public.customers (phone);

-- ---------- orders ----------
create sequence public.order_ref_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null,
  phone text not null,
  city text not null,
  delivery_address text not null,
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  subtotal_pkr numeric(12,2) not null check (subtotal_pkr >= 0),
  total_pkr numeric(12,2) not null check (total_pkr >= 0),
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_status_idx on public.orders (status, created_at desc);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  sku text not null,
  product_name text not null,
  unit_price_pkr numeric(12,2) not null check (unit_price_pkr >= 0),
  quantity int not null check (quantity > 0),
  line_total_pkr numeric(12,2) not null check (line_total_pkr >= 0)
);
create index order_items_order_idx on public.order_items (order_id);

-- ---------- business_settings (exactly one row) ----------
create table public.business_settings (
  id int primary key default 1 check (id = 1),
  business_name text not null default 'Huzaifa Autos',
  city text not null default 'Talagang',
  country text not null default 'Pakistan',
  shop_address text,
  phone text,
  whatsapp_number text,        -- digits with country code, e.g. 92300xxxxxxx. Set in admin.
  email text,
  opening_hours text,
  announcement_en text,
  announcement_ur text,
  updated_at timestamptz not null default now()
);
create trigger business_settings_updated_at before update on public.business_settings
  for each row execute function public.set_updated_at();

-- ---------- seed: only facts you gave us ----------
insert into public.business_settings (id) values (1);
insert into public.brands (slug, name, name_ur, sort_order) values
  ('hino', 'Hino', 'ہینو', 1),
  ('isuzu', 'Isuzu', 'ایسوزو', 2),
  ('nissan-diesel', 'Nissan Diesel', 'نسان ڈیزل', 3);
-- Huzaifa Autos: Row Level Security
alter table public.admin_profiles       enable row level security;
alter table public.brands               enable row level security;
alter table public.vehicle_models       enable row level security;
alter table public.categories           enable row level security;
alter table public.products             enable row level security;
alter table public.product_images       enable row level security;
alter table public.product_part_numbers enable row level security;
alter table public.product_compatibility enable row level security;
alter table public.inventory            enable row level security;
alter table public.customers            enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.business_settings    enable row level security;

-- Admin profile: a logged-in user can only see their own row. Nobody can write from the browser.
create policy admin_profiles_select_own on public.admin_profiles
  for select to authenticated using (id = auth.uid());

-- Public catalog reads (published / active only)
create policy brands_public_read on public.brands
  for select to anon, authenticated using (is_active);
create policy vehicle_models_public_read on public.vehicle_models
  for select to anon, authenticated using (is_active);
create policy categories_public_read on public.categories
  for select to anon, authenticated using (is_active);
create policy products_public_read on public.products
  for select to anon, authenticated using (is_published);
create policy product_images_public_read on public.product_images
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_published));
create policy part_numbers_public_read on public.product_part_numbers
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_published));
create policy compatibility_public_read on public.product_compatibility
  for select to anon, authenticated
  using (verified and exists (select 1 from public.products p where p.id = product_id and p.is_published));
create policy inventory_public_read on public.inventory
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_published));
create policy business_settings_public_read on public.business_settings
  for select to anon, authenticated using (true);

-- Administrators: full control of catalog, inventory, settings
create policy brands_admin_all on public.brands for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy vehicle_models_admin_all on public.vehicle_models for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy categories_admin_all on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy products_admin_all on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy product_images_admin_all on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy part_numbers_admin_all on public.product_part_numbers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy compatibility_admin_all on public.product_compatibility for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy inventory_admin_all on public.inventory for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy business_settings_admin_update on public.business_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Customers / orders: private. Admins can read and update orders; inserts happen ONLY
-- through the server-side create_order() function (service role), never from the browser.
create policy customers_admin_select on public.customers for select to authenticated
  using (public.is_admin());
create policy orders_admin_select on public.orders for select to authenticated
  using (public.is_admin());
create policy orders_admin_update on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy order_items_admin_select on public.order_items for select to authenticated
  using (public.is_admin());
-- Validated, atomic order creation. Prices and stock are checked HERE, never trusted from the browser.
create or replace function public.create_order(
  p_idempotency_key text,
  p_name text,
  p_phone text,
  p_city text,
  p_address text,
  p_notes text,
  p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_existing public.orders;
  v_customer_id uuid;
  v_order_id uuid;
  v_ref text;
  v_total numeric(12,2) := 0;
  v_sku text;
  v_pname text;
  v_price numeric(12,2);
  v_stock int;
  r record;
begin
  if p_idempotency_key is null or length(p_idempotency_key) < 8 or length(p_idempotency_key) > 100 then
    raise exception 'INVALID_REQUEST';
  end if;

  -- Duplicate submission protection: same key returns the same order.
  select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'reference', v_existing.reference,
                              'total_pkr', v_existing.total_pkr, 'duplicate', true);
  end if;

  p_name := btrim(coalesce(p_name, ''));
  p_phone := btrim(coalesce(p_phone, ''));
  p_city := btrim(coalesce(p_city, ''));
  p_address := btrim(coalesce(p_address, ''));
  p_notes := nullif(btrim(coalesce(p_notes, '')), '');
  if length(p_name) not between 2 and 100
     or length(p_phone) not between 7 and 20
     or length(p_city) not between 2 and 80
     or length(p_address) not between 5 and 500
     or length(coalesce(p_notes, '')) > 1000 then
    raise exception 'INVALID_CUSTOMER';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'INVALID_ITEMS';
  end if;

  v_ref := 'HA-' || nextval('public.order_ref_seq')::text;

  begin
    insert into public.customers (name, phone, city, address)
    values (p_name, p_phone, p_city, p_address) returning id into v_customer_id;

    insert into public.orders (reference, customer_id, customer_name, phone, city, delivery_address,
                               notes, subtotal_pkr, total_pkr, idempotency_key)
    values (v_ref, v_customer_id, p_name, p_phone, p_city, p_address, p_notes, 0, 0, p_idempotency_key)
    returning id into v_order_id;
  exception when unique_violation then
    -- Two identical submissions raced; return the winner.
    select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
    return jsonb_build_object('order_id', v_existing.id, 'reference', v_existing.reference,
                              'total_pkr', v_existing.total_pkr, 'duplicate', true);
  end;

  -- Sorted by product id so concurrent orders lock rows in the same order (no deadlocks).
  for r in
    select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(p_items) e
    group by 1 order by 1
  loop
    if r.qty is null or r.qty < 1 or r.qty > 1000 then
      raise exception 'INVALID_ITEMS';
    end if;

    select p.sku, p.name_en, p.price_pkr, i.quantity
      into v_sku, v_pname, v_price, v_stock
    from public.products p
    join public.inventory i on i.product_id = p.id
    where p.id = r.product_id and p.is_published
    for update of i;

    if not found then
      raise exception 'PRODUCT_UNAVAILABLE: %', r.product_id;
    end if;
    if v_stock < r.qty then
      raise exception 'INSUFFICIENT_STOCK: %', v_sku;
    end if;

    update public.inventory set quantity = quantity - r.qty where product_id = r.product_id;
    insert into public.order_items (order_id, product_id, sku, product_name, unit_price_pkr, quantity, line_total_pkr)
    values (v_order_id, r.product_id, v_sku, v_pname, v_price, r.qty, v_price * r.qty);
    v_total := v_total + v_price * r.qty;
  end loop;

  -- No delivery charge is invented: total equals the verified subtotal.
  update public.orders set subtotal_pkr = v_total, total_pkr = v_total where id = v_order_id;

  return jsonb_build_object('order_id', v_order_id, 'reference', v_ref, 'total_pkr', v_total, 'duplicate', false);
end $$;

revoke all on function public.create_order(text, text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_order(text, text, text, text, text, text, jsonb) to service_role;
-- Product image bucket: public to view, admin-only to upload/change/delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy product_images_storage_admin_select on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy product_images_storage_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_storage_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
create policy product_images_storage_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
-- Product search + filters + sorting + paging in one safe, fast call.
-- Runs with the caller's permissions, so Row Level Security still applies
-- (visitors only ever get published products and verified compatibility).
create or replace function public.search_products(
  p_q text default null,
  p_brand text default null,
  p_model text default null,
  p_category text default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_in_stock boolean default false,
  p_sort text default 'newest',
  p_limit int default 12,
  p_offset int default 0
) returns table (product_id uuid, total_count bigint)
language sql stable security invoker set search_path = '' as $$
  with params as (
    select coalesce((
      select array_agg(x) from (
        select t as x
        from unnest(regexp_split_to_array(btrim(coalesce(p_q, '')), '\s+')) t
        where t <> '' limit 6
      ) s), '{}'::text[]) as tokens
  ),
  filtered as (
    select p.id, p.created_at, p.price_pkr, p.name_en
    from public.products p
    left join public.brands b on b.id = p.brand_id
    left join public.categories c on c.id = p.category_id
    left join public.inventory i on i.product_id = p.id
    cross join params
    where p.is_published
      and (p_category is null or c.slug = p_category)
      and (p_min_price is null or p.price_pkr >= p_min_price)
      and (p_max_price is null or p.price_pkr <= p_max_price)
      and (not coalesce(p_in_stock, false) or coalesce(i.quantity, 0) > 0)
      and (p_brand is null or b.slug = p_brand or exists (
            select 1 from public.product_compatibility pc
            join public.vehicle_models vm on vm.id = pc.vehicle_model_id
            join public.brands vb on vb.id = vm.brand_id
            where pc.product_id = p.id and pc.verified and vb.slug = p_brand))
      and (p_model is null or exists (
            select 1 from public.product_compatibility pc
            join public.vehicle_models vm on vm.id = pc.vehicle_model_id
            join public.brands vb on vb.id = vm.brand_id
            where pc.product_id = p.id and pc.verified and vm.slug = p_model
              and (p_brand is null or vb.slug = p_brand)))
      -- every word typed must match name, SKU, part number, brand, category or a verified model
      and not exists (
        select 1
        from unnest(params.tokens) as tk(t),
        lateral (select regexp_replace(t, '([\\%_])', '\\\1', 'g') as e,
                        regexp_replace(upper(t), '[^A-Z0-9]', '', 'g') as n) x
        where not coalesce((
              p.name_en ilike '%' || x.e || '%'
           or p.name_ur ilike '%' || x.e || '%'
           or p.sku ilike '%' || x.e || '%'
           or (x.n <> '' and exists (select 1 from public.product_part_numbers pn
                 where pn.product_id = p.id and pn.part_number_normalized like '%' || x.n || '%'))
           or b.name ilike '%' || x.e || '%' or b.name_ur ilike '%' || x.e || '%'
           or c.name ilike '%' || x.e || '%' or c.name_ur ilike '%' || x.e || '%'
           or exists (select 1 from public.product_compatibility pc
                 join public.vehicle_models vm on vm.id = pc.vehicle_model_id
                 where pc.product_id = p.id and pc.verified
                   and (vm.name ilike '%' || x.e || '%' or vm.name_ur ilike '%' || x.e || '%'))
        ), false)
      )
  )
  select f.id, count(*) over () as total_count
  from filtered f
  order by
    case when p_sort = 'price_asc' then f.price_pkr end asc,
    case when p_sort = 'price_desc' then f.price_pkr end desc,
    case when p_sort = 'name' then f.name_en end asc,
    f.created_at desc
  limit greatest(least(coalesce(p_limit, 12), 60), 1)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

grant execute on function public.search_products(text, text, text, text, numeric, numeric, boolean, text, int, int)
  to anon, authenticated;
-- 0006: admin panel support. Non-destructive: only adds columns/tables/functions and replaces functions.

-- ---------- roles ----------
alter table public.admin_profiles add column if not exists role text not null default 'owner';
alter table public.admin_profiles drop constraint if exists admin_profiles_role_check;
alter table public.admin_profiles add constraint admin_profiles_role_check check (role in ('owner', 'admin', 'staff'));

-- is_admin(): full control (owner/admin). is_staff(): any admin account (orders, inventory, customers).
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_profiles where id = auth.uid() and role in ('owner', 'admin'));
$$;
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_profiles where id = auth.uid());
$$;

-- ---------- products: sale price ----------
alter table public.products add column if not exists sale_price_pkr numeric(12,2);
alter table public.products drop constraint if exists products_sale_price_check;
alter table public.products add constraint products_sale_price_check
  check (sale_price_pkr is null or (sale_price_pkr >= 0 and sale_price_pkr < price_pkr));
alter table public.products add column if not exists effective_price_pkr numeric(12,2)
  generated always as (coalesce(sale_price_pkr, price_pkr)) stored;

-- ---------- customers: match repeat customers by phone ----------
alter table public.customers add column if not exists phone_digits text
  generated always as (regexp_replace(phone, '[^0-9]', '', 'g')) stored;
create index if not exists customers_phone_digits_idx on public.customers (phone_digits);

-- ---------- orders: more statuses, payment info ----------
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'));
alter table public.orders add column if not exists payment_info text;

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status text,
  to_status text not null,
  note text,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table if not exists public.order_notes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 2000),
  author_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists order_notes_order_idx on public.order_notes (order_id, created_at);

-- ---------- stock history ----------
create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete set null,
  product_sku text,
  delta int not null,
  quantity_after int not null check (quantity_after >= 0),
  reason text not null check (reason in ('order', 'order_cancel', 'order_reopen', 'manual_adjust', 'initial')),
  note text,
  order_id uuid references public.orders (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists stock_movements_product_idx on public.stock_movements (product_id, created_at desc);
create index if not exists stock_movements_created_idx on public.stock_movements (created_at desc);

-- ---------- business settings: extra fields ----------
alter table public.business_settings
  add column if not exists delivery_info text,
  add column if not exists website_info text,
  add column if not exists social_facebook text,
  add column if not exists social_instagram text,
  add column if not exists social_youtube text,
  add column if not exists social_tiktok text;

-- ---------- RLS ----------
alter table public.order_status_history enable row level security;
alter table public.order_notes enable row level security;
alter table public.stock_movements enable row level security;

drop policy if exists customers_admin_select on public.customers;
drop policy if exists orders_admin_select on public.orders;
drop policy if exists orders_admin_update on public.orders;
drop policy if exists order_items_admin_select on public.order_items;
drop policy if exists inventory_admin_all on public.inventory;

create policy customers_staff_select on public.customers for select to authenticated using (public.is_staff());
create policy orders_staff_select on public.orders for select to authenticated using (public.is_staff());
create policy orders_staff_update on public.orders for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy order_items_staff_select on public.order_items for select to authenticated using (public.is_staff());
-- inventory: staff can read, owner/admin can change (stock quantity changes go through admin_adjust_stock)
create policy inventory_staff_select on public.inventory for select to authenticated using (public.is_staff());
create policy inventory_admin_write on public.inventory for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy order_history_staff_select on public.order_status_history for select to authenticated using (public.is_staff());
create policy order_notes_staff_select on public.order_notes for select to authenticated using (public.is_staff());
create policy order_notes_staff_insert on public.order_notes for insert to authenticated
  with check (public.is_staff() and author_id = auth.uid());
create policy stock_movements_staff_select on public.stock_movements for select to authenticated using (public.is_staff());

-- Customer summary for the admin panel (uses the caller's permissions, so only staff see rows).
create or replace view public.admin_customer_summary with (security_invoker = true) as
select c.id, c.name, c.phone, c.city, c.address, c.created_at,
       count(o.id) as all_orders,
       count(o.id) filter (where o.status <> 'cancelled') as order_count,
       coalesce(sum(o.total_pkr) filter (where o.status <> 'cancelled'), 0) as total_spent_pkr,
       max(o.created_at) as last_order_at
from public.customers c left join public.orders o on o.customer_id = c.id
group by c.id;
revoke all on public.admin_customer_summary from anon;
grant select on public.admin_customer_summary to authenticated;

-- ---------- create_order (replaces 0003): sale prices, repeat customers, stock history ----------
create or replace function public.create_order(
  p_idempotency_key text, p_name text, p_phone text, p_city text, p_address text, p_notes text, p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_existing public.orders;
  v_customer_id uuid;
  v_order_id uuid;
  v_ref text;
  v_total numeric(12,2) := 0;
  v_sku text; v_pname text; v_price numeric(12,2); v_stock int;
  v_digits text;
  r record;
begin
  if p_idempotency_key is null or length(p_idempotency_key) < 8 or length(p_idempotency_key) > 100 then
    raise exception 'INVALID_REQUEST';
  end if;
  select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'reference', v_existing.reference,
                              'total_pkr', v_existing.total_pkr, 'duplicate', true);
  end if;

  p_name := btrim(coalesce(p_name, '')); p_phone := btrim(coalesce(p_phone, ''));
  p_city := btrim(coalesce(p_city, '')); p_address := btrim(coalesce(p_address, ''));
  p_notes := nullif(btrim(coalesce(p_notes, '')), '');
  if length(p_name) not between 2 and 100 or length(p_phone) not between 7 and 20
     or length(p_city) not between 2 and 80 or length(p_address) not between 5 and 500
     or length(coalesce(p_notes, '')) > 1000 then
    raise exception 'INVALID_CUSTOMER';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'INVALID_ITEMS';
  end if;

  v_ref := 'HA-' || nextval('public.order_ref_seq')::text;
  v_digits := regexp_replace(p_phone, '[^0-9]', '', 'g');

  begin
    select id into v_customer_id from public.customers where phone_digits = v_digits order by created_at limit 1;
    if v_customer_id is null then
      insert into public.customers (name, phone, city, address) values (p_name, p_phone, p_city, p_address)
      returning id into v_customer_id;
    else
      update public.customers set name = p_name, phone = p_phone, city = p_city, address = p_address where id = v_customer_id;
    end if;

    insert into public.orders (reference, customer_id, customer_name, phone, city, delivery_address,
                               notes, subtotal_pkr, total_pkr, idempotency_key)
    values (v_ref, v_customer_id, p_name, p_phone, p_city, p_address, p_notes, 0, 0, p_idempotency_key)
    returning id into v_order_id;
  exception when unique_violation then
    select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
    return jsonb_build_object('order_id', v_existing.id, 'reference', v_existing.reference,
                              'total_pkr', v_existing.total_pkr, 'duplicate', true);
  end;

  for r in
    select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(p_items) e group by 1 order by 1
  loop
    if r.qty is null or r.qty < 1 or r.qty > 1000 then raise exception 'INVALID_ITEMS'; end if;

    select p.sku, p.name_en, p.effective_price_pkr, i.quantity
      into v_sku, v_pname, v_price, v_stock
    from public.products p join public.inventory i on i.product_id = p.id
    where p.id = r.product_id and p.is_published
    for update of i;

    if not found then raise exception 'PRODUCT_UNAVAILABLE: %', r.product_id; end if;
    if v_stock < r.qty then raise exception 'INSUFFICIENT_STOCK: %', v_sku; end if;

    update public.inventory set quantity = quantity - r.qty where product_id = r.product_id;
    insert into public.stock_movements (product_id, product_sku, delta, quantity_after, reason, order_id)
    values (r.product_id, v_sku, -r.qty, v_stock - r.qty, 'order', v_order_id);
    insert into public.order_items (order_id, product_id, sku, product_name, unit_price_pkr, quantity, line_total_pkr)
    values (v_order_id, r.product_id, v_sku, v_pname, v_price, r.qty, v_price * r.qty);
    v_total := v_total + v_price * r.qty;
  end loop;

  update public.orders set subtotal_pkr = v_total, total_pkr = v_total where id = v_order_id;
  insert into public.order_status_history (order_id, from_status, to_status) values (v_order_id, null, 'pending');
  return jsonb_build_object('order_id', v_order_id, 'reference', v_ref, 'total_pkr', v_total, 'duplicate', false);
end $$;

-- ---------- admin: change order status (restores / re-deducts stock exactly once) ----------
create or replace function public.admin_set_order_status(p_order_id uuid, p_status text, p_note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_stock int;
  v_after int;
  r record;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  if p_status is null or p_status not in ('pending','confirmed','processing','shipped','out_for_delivery','delivered','cancelled') then
    raise exception 'INVALID_STATUS';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_order.status = p_status then
    return jsonb_build_object('changed', false);
  end if;
  if v_order.status = 'delivered' and p_status = 'cancelled' then
    raise exception 'INVALID_TRANSITION';
  end if;

  if p_status = 'cancelled' then
    for r in select oi.product_id, oi.sku, oi.quantity from public.order_items oi
             where oi.order_id = p_order_id and oi.product_id is not null order by oi.product_id loop
      update public.inventory set quantity = quantity + r.quantity where product_id = r.product_id returning quantity into v_after;
      if found then
        insert into public.stock_movements (product_id, product_sku, delta, quantity_after, reason, order_id, created_by)
        values (r.product_id, r.sku, r.quantity, v_after, 'order_cancel', p_order_id, auth.uid());
      end if;
    end loop;
  elsif v_order.status = 'cancelled' then
    for r in select oi.product_id, oi.sku, oi.quantity from public.order_items oi
             where oi.order_id = p_order_id and oi.product_id is not null order by oi.product_id loop
      select quantity into v_stock from public.inventory where product_id = r.product_id for update;
      if v_stock is null or v_stock < r.quantity then raise exception 'INSUFFICIENT_STOCK: %', r.sku; end if;
      update public.inventory set quantity = quantity - r.quantity where product_id = r.product_id;
      insert into public.stock_movements (product_id, product_sku, delta, quantity_after, reason, order_id, created_by)
      values (r.product_id, r.sku, -r.quantity, v_stock - r.quantity, 'order_reopen', p_order_id, auth.uid());
    end loop;
  end if;

  update public.orders set status = p_status where id = p_order_id;
  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order_id, v_order.status, p_status, nullif(btrim(coalesce(p_note, '')), ''), auth.uid());
  return jsonb_build_object('changed', true, 'from', v_order.status, 'to', p_status);
end $$;

-- ---------- admin: set stock to an exact number (logged) ----------
create or replace function public.admin_adjust_stock(p_product_id uuid, p_new_quantity int, p_note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_old int;
  v_sku text;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  if p_new_quantity is null or p_new_quantity < 0 or p_new_quantity > 1000000 then raise exception 'INVALID_QUANTITY'; end if;
  select sku into v_sku from public.products where id = p_product_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  insert into public.inventory (product_id, quantity) values (p_product_id, 0) on conflict (product_id) do nothing;
  select quantity into v_old from public.inventory where product_id = p_product_id for update;
  if v_old = p_new_quantity then return jsonb_build_object('changed', false, 'quantity', v_old); end if;
  update public.inventory set quantity = p_new_quantity where product_id = p_product_id;
  insert into public.stock_movements (product_id, product_sku, delta, quantity_after, reason, note, created_by)
  values (p_product_id, v_sku, p_new_quantity - v_old, p_new_quantity,
          case when v_old = 0 and not exists (select 1 from public.stock_movements where product_id = p_product_id) then 'initial' else 'manual_adjust' end,
          nullif(btrim(coalesce(p_note, '')), ''), auth.uid());
  return jsonb_build_object('changed', true, 'quantity', p_new_quantity);
end $$;

revoke all on function public.admin_set_order_status(uuid, text, text) from public, anon;
revoke all on function public.admin_adjust_stock(uuid, int, text) from public, anon;
grant execute on function public.admin_set_order_status(uuid, text, text) to authenticated;
grant execute on function public.admin_adjust_stock(uuid, int, text) to authenticated;

-- ---------- search: sort/filter by the price customers actually pay ----------
-- (visitors only ever get published products and verified compatibility).
create or replace function public.search_products(
  p_q text default null,
  p_brand text default null,
  p_model text default null,
  p_category text default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_in_stock boolean default false,
  p_sort text default 'newest',
  p_limit int default 12,
  p_offset int default 0
) returns table (product_id uuid, total_count bigint)
language sql stable security invoker set search_path = '' as $$
  with params as (
    select coalesce((
      select array_agg(x) from (
        select t as x
        from unnest(regexp_split_to_array(btrim(coalesce(p_q, '')), '\s+')) t
        where t <> '' limit 6
      ) s), '{}'::text[]) as tokens
  ),
  filtered as (
    select p.id, p.created_at, p.effective_price_pkr, p.name_en
    from public.products p
    left join public.brands b on b.id = p.brand_id
    left join public.categories c on c.id = p.category_id
    left join public.inventory i on i.product_id = p.id
    cross join params
    where p.is_published
      and (p_category is null or c.slug = p_category)
      and (p_min_price is null or p.effective_price_pkr >= p_min_price)
      and (p_max_price is null or p.effective_price_pkr <= p_max_price)
      and (not coalesce(p_in_stock, false) or coalesce(i.quantity, 0) > 0)
      and (p_brand is null or b.slug = p_brand or exists (
            select 1 from public.product_compatibility pc
            join public.vehicle_models vm on vm.id = pc.vehicle_model_id
            join public.brands vb on vb.id = vm.brand_id
            where pc.product_id = p.id and pc.verified and vb.slug = p_brand))
      and (p_model is null or exists (
            select 1 from public.product_compatibility pc
            join public.vehicle_models vm on vm.id = pc.vehicle_model_id
            join public.brands vb on vb.id = vm.brand_id
            where pc.product_id = p.id and pc.verified and vm.slug = p_model
              and (p_brand is null or vb.slug = p_brand)))
      -- every word typed must match name, SKU, part number, brand, category or a verified model
      and not exists (
        select 1
        from unnest(params.tokens) as tk(t),
        lateral (select regexp_replace(t, '([\\%_])', '\\\1', 'g') as e,
                        regexp_replace(upper(t), '[^A-Z0-9]', '', 'g') as n) x
        where not coalesce((
              p.name_en ilike '%' || x.e || '%'
           or p.name_ur ilike '%' || x.e || '%'
           or p.sku ilike '%' || x.e || '%'
           or (x.n <> '' and exists (select 1 from public.product_part_numbers pn
                 where pn.product_id = p.id and pn.part_number_normalized like '%' || x.n || '%'))
           or b.name ilike '%' || x.e || '%' or b.name_ur ilike '%' || x.e || '%'
           or c.name ilike '%' || x.e || '%' or c.name_ur ilike '%' || x.e || '%'
           or exists (select 1 from public.product_compatibility pc
                 join public.vehicle_models vm on vm.id = pc.vehicle_model_id
                 where pc.product_id = p.id and pc.verified
                   and (vm.name ilike '%' || x.e || '%' or vm.name_ur ilike '%' || x.e || '%'))
        ), false)
      )
  )
  select f.id, count(*) over () as total_count
  from filtered f
  order by
    case when p_sort = 'price_asc' then f.effective_price_pkr end asc,
    case when p_sort = 'price_desc' then f.effective_price_pkr end desc,
    case when p_sort = 'name' then f.name_en end asc,
    f.created_at desc
  limit greatest(least(coalesce(p_limit, 12), 60), 1)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

grant execute on function public.search_products(text, text, text, text, numeric, numeric, boolean, text, int, int)
  to anon, authenticated;
-- Saves a product, its part numbers, compatibility and stock in ONE transaction.
-- SECURITY INVOKER: runs with the logged-in admin's permissions, so Row Level Security still applies.
create or replace function public.admin_save_product(p jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_spec jsonb;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  v_id := nullif(p->>'id', '')::uuid;
  v_spec := coalesce(p->'specifications', '{}'::jsonb);

  if v_id is null then
    insert into public.products (sku, slug, name_en, name_ur, brand_id, category_id, description_en, description_ur,
                                 specifications, price_pkr, sale_price_pkr, condition, is_published, is_featured)
    values (btrim(p->>'sku'), btrim(p->>'slug'), btrim(p->>'name_en'), nullif(btrim(coalesce(p->>'name_ur', '')), ''),
            nullif(p->>'brand_id', '')::uuid, nullif(p->>'category_id', '')::uuid,
            nullif(btrim(coalesce(p->>'description_en', '')), ''), nullif(btrim(coalesce(p->>'description_ur', '')), ''),
            v_spec, (p->>'price_pkr')::numeric, nullif(p->>'sale_price_pkr', '')::numeric,
            coalesce(p->>'condition', 'new'), coalesce((p->>'is_published')::boolean, false), coalesce((p->>'is_featured')::boolean, false))
    returning id into v_id;
  else
    update public.products set
      sku = btrim(p->>'sku'), slug = btrim(p->>'slug'), name_en = btrim(p->>'name_en'),
      name_ur = nullif(btrim(coalesce(p->>'name_ur', '')), ''),
      brand_id = nullif(p->>'brand_id', '')::uuid, category_id = nullif(p->>'category_id', '')::uuid,
      description_en = nullif(btrim(coalesce(p->>'description_en', '')), ''),
      description_ur = nullif(btrim(coalesce(p->>'description_ur', '')), ''),
      specifications = v_spec, price_pkr = (p->>'price_pkr')::numeric,
      sale_price_pkr = nullif(p->>'sale_price_pkr', '')::numeric,
      condition = coalesce(p->>'condition', 'new'),
      is_published = coalesce((p->>'is_published')::boolean, false),
      is_featured = coalesce((p->>'is_featured')::boolean, false)
    where id = v_id;
    if not found then raise exception 'NOT_FOUND'; end if;
  end if;

  delete from public.product_part_numbers where product_id = v_id;
  insert into public.product_part_numbers (product_id, part_number, kind)
  select v_id, btrim(e->>'part_number'), coalesce(nullif(e->>'kind', ''), 'oem')
  from jsonb_array_elements(coalesce(p->'part_numbers', '[]'::jsonb)) e
  where btrim(coalesce(e->>'part_number', '')) <> ''
  on conflict (product_id, part_number) do nothing;

  delete from public.product_compatibility where product_id = v_id;
  insert into public.product_compatibility (product_id, vehicle_model_id, verified, notes)
  select v_id, (e->>'vehicle_model_id')::uuid, coalesce((e->>'verified')::boolean, false), nullif(btrim(coalesce(e->>'notes', '')), '')
  from jsonb_array_elements(coalesce(p->'compatibility', '[]'::jsonb)) e
  on conflict (product_id, vehicle_model_id) do nothing;

  insert into public.inventory (product_id, quantity, low_stock_threshold)
  values (v_id, 0, coalesce((p->>'low_stock_threshold')::int, 0))
  on conflict (product_id) do update set low_stock_threshold = excluded.low_stock_threshold;
  perform public.admin_adjust_stock(v_id, coalesce((p->>'quantity')::int, 0), 'Set from product form');

  return v_id;
end $$;

revoke all on function public.admin_save_product(jsonb) from public, anon;
grant execute on function public.admin_save_product(jsonb) to authenticated;
-- Table permissions for the Supabase API roles.
-- Some Supabase projects do NOT give new tables to the "anon"/"authenticated" roles automatically,
-- which causes "permission denied for table ...". These grants are safe: Row Level Security (0002/0006)
-- still decides which rows each person may see or change. Safe to run more than once.

-- Visitors (not logged in): read-only on public catalogue tables (RLS shows only published/active rows).
grant usage on schema public to anon, authenticated;
grant select on public.brands, public.vehicle_models, public.categories, public.products, public.product_images,
  public.product_part_numbers, public.product_compatibility, public.inventory, public.business_settings to anon, authenticated;

-- Logged-in accounts: RLS lets only admin accounts see/change anything beyond the public catalogue.
grant select on public.admin_profiles, public.customers, public.orders, public.order_items,
  public.order_status_history, public.order_notes, public.stock_movements to authenticated;
grant insert, update, delete on public.brands, public.vehicle_models, public.categories, public.products,
  public.product_images, public.product_part_numbers, public.product_compatibility, public.inventory to authenticated;
grant update on public.business_settings, public.orders to authenticated;
grant insert on public.order_notes to authenticated;
