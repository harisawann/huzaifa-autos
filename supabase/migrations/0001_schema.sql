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
