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
