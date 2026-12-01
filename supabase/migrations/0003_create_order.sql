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
