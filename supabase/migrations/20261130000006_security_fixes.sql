-- =====================================================================
-- Security fixes (audit 2026-11-30)
--  1. Stock is reserved when an order is CONFIRMED, not when it is placed.
--     Anonymous checkout can no longer mark products as sold out by
--     placing fake orders. Moving an order back to new/contacting or to
--     cancelled returns the stock.
--  2. At most 10 of any one product/package per order line.
--  3. Remove TRUNCATE / TRIGGER / REFERENCES privileges that Supabase's
--     defaults gave to the public roles (RLS does not cover TRUNCATE).
-- Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Track whether an order currently holds stock
-- ---------------------------------------------------------------------
alter table public.orders add column if not exists stock_reserved boolean not null default false;

-- Orders created before this migration had their stock taken at checkout.
do $$ begin
  if not exists (select 1 from public.orders where stock_reserved) then
    update public.orders set stock_reserved = true where status <> 'cancelled';
  end if;
end $$;

-- statuses in which the order's products are taken out of stock
create or replace function public.order_status_holds_stock(s public.order_status)
returns boolean language sql immutable set search_path = '' as $$
  select s in ('confirmed', 'preparing', 'shipped', 'delivered');
$$;

create or replace function public.reserve_order_stock()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_req record;
  v_product public.products%rowtype;
begin
  if public.order_status_holds_stock(new.status) and not old.stock_reserved then
    -- lock and check every product first, then deduct
    for v_req in select * from public.order_stock_requirements(new.id) order by product_id loop
      select * into v_product from public.products where id = v_req.product_id for update;
      if found and v_product.stock < v_req.quantity then
        raise exception 'OUT_OF_STOCK'
          using detail = json_build_object('ar', v_product.name_ar, 'en', v_product.name_en,
                                           'stock', v_product.stock, 'needed', v_req.quantity)::text;
      end if;
    end loop;
    update public.products p set stock = p.stock - r.quantity
      from public.order_stock_requirements(new.id) r where p.id = r.product_id;
    new.stock_reserved := true;
  elsif not public.order_status_holds_stock(new.status) and old.stock_reserved then
    update public.products p set stock = p.stock + r.quantity
      from public.order_stock_requirements(new.id) r where p.id = r.product_id;
    new.stock_reserved := false;
  end if;
  return new;
end $$;
revoke execute on function public.reserve_order_stock() from public, anon, authenticated;

-- replace the old "deduct at checkout / restore on cancel" trigger
drop trigger if exists orders_status_stock on public.orders;
drop trigger if exists orders_reserve_stock on public.orders;
drop function if exists public.handle_order_status_change();
create trigger orders_reserve_stock before update of status on public.orders
  for each row execute function public.reserve_order_stock();

-- the client must not flip the flag by hand
create or replace function public.protect_stock_reserved()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.stock_reserved is distinct from old.stock_reserved and new.status is not distinct from old.status then
    new.stock_reserved := old.stock_reserved;
  end if;
  return new;
end $$;
drop trigger if exists orders_protect_stock_reserved on public.orders;
create trigger orders_protect_stock_reserved before update on public.orders
  for each row execute function public.protect_stock_reserved();

-- ---------------------------------------------------------------------
-- 2. place_order: availability check only, max 10 per line
-- ---------------------------------------------------------------------
create or replace function public.place_order(p_customer jsonb, p_items jsonb, p_language text default 'ar')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name     text := btrim(coalesce(p_customer->>'name', ''));
  v_phone    text := public.normalize_eg_phone(p_customer->>'phone');
  v_phone2   text := public.normalize_eg_phone(p_customer->>'phone2');
  v_city     text := btrim(coalesce(p_customer->>'city', ''));
  v_address  text := btrim(coalesce(p_customer->>'address', ''));
  v_landmark text := nullif(btrim(coalesce(p_customer->>'landmark', '')), '');
  v_notes    text := nullif(btrim(coalesce(p_customer->>'notes', '')), '');
  v_lang     text := case when p_language = 'en' then 'en' else 'ar' end;
  v_gov      public.governorates%rowtype;
  v_settings public.store_settings%rowtype;
  v_product  public.products%rowtype;
  v_package  public.packages%rowtype;
  v_row      record;
  v_comp     record;
  v_components jsonb;
  v_unit     numeric(10,2);
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2);
  v_lines    jsonb := '[]'::jsonb;
  v_req      jsonb := '{}'::jsonb;   -- {product_id: units needed}
  v_order    public.orders%rowtype;
begin
  -- customer ---------------------------------------------------------
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'INVALID_NAME'; end if;
  if v_phone is null or v_phone !~ '^01[0125][0-9]{8}$' then raise exception 'INVALID_PHONE'; end if;
  if v_phone2 is not null and v_phone2 !~ '^01[0125][0-9]{8}$' then raise exception 'INVALID_PHONE2'; end if;
  if char_length(v_city) < 2 or char_length(v_city) > 120 then raise exception 'INVALID_CITY'; end if;
  if char_length(v_address) < 5 or char_length(v_address) > 500 then raise exception 'INVALID_ADDRESS'; end if;
  if char_length(coalesce(v_landmark, '')) > 200 or char_length(coalesce(v_notes, '')) > 1000 then
    raise exception 'TEXT_TOO_LONG';
  end if;

  begin
    select * into v_gov from public.governorates
     where id = (p_customer->>'governorate_id')::int and is_active;
  exception when others then
    raise exception 'INVALID_GOVERNORATE';
  end;
  if not found then raise exception 'INVALID_GOVERNORATE'; end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'TOO_MANY_ITEMS'; end if;

  select * into v_settings from public.store_settings where id = 1;

  -- lines ------------------------------------------------------------
  for v_row in
    select case when e ? 'package_id' then 'package' else 'product' end as kind,
           coalesce(e->>'package_id', e->>'product_id')::uuid as id,
           sum((e->>'quantity')::int)::int as qty
      from jsonb_array_elements(p_items) e
     group by 1, 2
     order by 1, 2
  loop
    if v_row.qty is null or v_row.qty < 1 or v_row.qty > 10 then raise exception 'INVALID_QUANTITY'; end if;

    if v_row.kind = 'product' then
      select * into v_product from public.products where id = v_row.id;
      if not found or not v_product.is_active then
        raise exception 'PRODUCT_UNAVAILABLE' using detail = coalesce(v_product.name_ar, v_row.id::text);
      end if;
      v_unit := coalesce(v_product.discount_price, v_product.price);
      v_req := jsonb_set(v_req, array[v_product.id::text],
                         to_jsonb(coalesce((v_req->>v_product.id::text)::int, 0) + v_row.qty));
      v_lines := v_lines || jsonb_build_object(
        'kind', 'product', 'product_id', v_product.id, 'package_id', null,
        'name_ar', v_product.name_ar, 'name_en', v_product.name_en,
        'unit_price', v_unit, 'quantity', v_row.qty, 'line_total', v_unit * v_row.qty, 'components', null);
    else
      select * into v_package from public.packages where id = v_row.id;
      if not found or not v_package.is_active then
        raise exception 'PACKAGE_UNAVAILABLE' using detail = coalesce(v_package.name_ar, v_row.id::text);
      end if;
      v_components := '[]'::jsonb;
      for v_comp in
        select pi.product_id, pi.quantity, p.name_ar, p.name_en, p.is_active
          from public.package_items pi join public.products p on p.id = pi.product_id
         where pi.package_id = v_package.id
         order by p.sort_order
      loop
        if not v_comp.is_active then
          raise exception 'PACKAGE_UNAVAILABLE' using detail = v_package.name_ar;
        end if;
        v_components := v_components || jsonb_build_object(
          'product_id', v_comp.product_id, 'quantity', v_comp.quantity,
          'name_ar', v_comp.name_ar, 'name_en', v_comp.name_en);
        v_req := jsonb_set(v_req, array[v_comp.product_id::text],
                           to_jsonb(coalesce((v_req->>v_comp.product_id::text)::int, 0) + v_row.qty * v_comp.quantity));
      end loop;
      if jsonb_array_length(v_components) = 0 then
        raise exception 'PACKAGE_UNAVAILABLE' using detail = v_package.name_ar;
      end if;
      v_unit := v_package.price;
      v_lines := v_lines || jsonb_build_object(
        'kind', 'package', 'product_id', null, 'package_id', v_package.id,
        'name_ar', v_package.name_ar, 'name_en', v_package.name_en,
        'unit_price', v_unit, 'quantity', v_row.qty, 'line_total', v_unit * v_row.qty, 'components', v_components);
    end if;
    v_subtotal := v_subtotal + v_unit * v_row.qty;
  end loop;

  -- stock: availability check only. Stock is taken when the team confirms
  -- the order (see reserve_order_stock), so unconfirmed orders cannot
  -- empty the shelves.
  for v_row in select key::uuid as pid, value::int as q from jsonb_each_text(v_req) order by key loop
    select * into v_product from public.products where id = v_row.pid;
    if v_product.stock < v_row.q then
      raise exception 'OUT_OF_STOCK'
        using detail = json_build_object('ar', v_product.name_ar, 'en', v_product.name_en, 'stock', v_product.stock)::text;
    end if;
  end loop;

  -- shipping ---------------------------------------------------------
  v_shipping := coalesce(v_gov.shipping_fee, v_settings.default_shipping_fee, 0);
  if coalesce(v_settings.free_shipping_enabled, false)
     and (v_settings.free_shipping_min is null or v_subtotal >= v_settings.free_shipping_min) then
    v_shipping := 0;
  end if;

  -- persist ----------------------------------------------------------
  insert into public.orders (customer_name, phone, phone2, governorate_id, governorate_name_ar,
                             governorate_name_en, city, address, landmark, notes, language,
                             subtotal, shipping_fee, total)
  values (v_name, v_phone, v_phone2, v_gov.id, v_gov.name_ar, v_gov.name_en, v_city, v_address,
          v_landmark, v_notes, v_lang, v_subtotal, v_shipping, v_subtotal + v_shipping)
  returning * into v_order;

  insert into public.order_items (order_id, product_id, package_id, product_name_ar, product_name_en,
                                  unit_price, quantity, line_total, components)
  select v_order.id, (l->>'product_id')::uuid, (l->>'package_id')::uuid, l->>'name_ar', l->>'name_en',
         (l->>'unit_price')::numeric, (l->>'quantity')::int, (l->>'line_total')::numeric,
         case when jsonb_typeof(l->'components') = 'array' then l->'components' end
    from jsonb_array_elements(v_lines) l;

  return jsonb_build_object(
    'order_number', v_order.order_number,
    'customer_name', v_order.customer_name,
    'governorate_ar', v_order.governorate_name_ar,
    'governorate_en', v_order.governorate_name_en,
    'subtotal', v_order.subtotal,
    'shipping_fee', v_order.shipping_fee,
    'total', v_order.total,
    'created_at', v_order.created_at,
    'items', v_lines
  );
end $$;
revoke all on function public.place_order(jsonb, jsonb, text) from public;
grant execute on function public.place_order(jsonb, jsonb, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Least privilege for the public roles
-- ---------------------------------------------------------------------
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
