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
