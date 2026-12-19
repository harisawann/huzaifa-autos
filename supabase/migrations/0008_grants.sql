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
