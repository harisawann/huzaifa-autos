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
