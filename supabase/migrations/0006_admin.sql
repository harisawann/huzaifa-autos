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
