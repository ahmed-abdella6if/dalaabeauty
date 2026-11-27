-- =====================================================================
-- Dalaa Beauty — packages (bundles) + neutral payment method
-- Run after 20261126000001_schema.sql and 20261126000002_seed.sql.
-- Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Payment: no fixed method. The team agrees it with the customer
--    on WhatsApp and records it on the order.
--    to_confirm | cod (cash on delivery) | deposit | paid
-- ---------------------------------------------------------------------
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders alter column payment_method set default 'to_confirm';
update public.orders set payment_method = 'to_confirm' where payment_method = 'cod';
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('to_confirm', 'cod', 'deposit', 'paid'));

alter table public.store_settings add column if not exists payment_note_ar text check (char_length(payment_note_ar) <= 500);
alter table public.store_settings add column if not exists payment_note_en text check (char_length(payment_note_en) <= 500);
update public.store_settings set
  payment_note_ar = coalesce(payment_note_ar, 'تفاصيل الدفع هيتم الاتفاق عليها معاكي على الواتساب لما فريقنا يأكد الأوردر.'),
  payment_note_en = coalesce(payment_note_en, 'Payment details will be agreed with you on WhatsApp when our team confirms your order.')
where id = 1;
update public.store_settings
   set announcement_ar = 'شحن لكل محافظات مصر • تأكيد الطلب على الواتساب'
 where id = 1 and announcement_ar = 'الدفع عند الاستلام • شحن لكل محافظات مصر';
update public.store_settings
   set announcement_en = 'Shipping all over Egypt • Order confirmation on WhatsApp'
 where id = 1 and announcement_en = 'Cash on delivery • Shipping all over Egypt';

-- ---------------------------------------------------------------------
-- 2. Packages
-- ---------------------------------------------------------------------
create table if not exists public.packages (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ar          text not null check (char_length(btrim(name_ar)) between 1 and 160),
  name_en          text not null check (char_length(btrim(name_en)) between 1 and 160),
  description_ar   text check (char_length(description_ar) <= 5000),
  description_en   text check (char_length(description_en) <= 5000),
  image_url        text check (image_url is null or image_url ~* '^https?://'),
  price            numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price > price),
  is_active        boolean not null default true,
  is_featured      boolean not null default false,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists packages_active_sort_idx on public.packages (is_active, sort_order);
drop trigger if exists packages_updated_at on public.packages;
create trigger packages_updated_at before update on public.packages
  for each row execute function public.set_updated_at();

create table if not exists public.package_items (
  package_id uuid not null references public.packages(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity   int  not null default 1 check (quantity between 1 and 20),
  primary key (package_id, product_id)
);
create index if not exists package_items_product_idx on public.package_items (product_id);

alter table public.packages      enable row level security;
alter table public.package_items enable row level security;

drop policy if exists "packages public read" on public.packages;
create policy "packages public read" on public.packages
  for select using (is_active or (select public.is_admin()));
drop policy if exists "packages admin insert" on public.packages;
create policy "packages admin insert" on public.packages
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "packages admin update" on public.packages;
create policy "packages admin update" on public.packages
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "packages admin delete" on public.packages;
create policy "packages admin delete" on public.packages
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists "package items public read" on public.package_items;
create policy "package items public read" on public.package_items
  for select using (
    (select public.is_admin()) or exists (select 1 from public.packages k where k.id = package_id and k.is_active)
  );
drop policy if exists "package items admin insert" on public.package_items;
create policy "package items admin insert" on public.package_items
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "package items admin update" on public.package_items;
create policy "package items admin update" on public.package_items
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "package items admin delete" on public.package_items;
create policy "package items admin delete" on public.package_items
  for delete to authenticated using ((select public.is_admin()));

grant select on public.packages, public.package_items to anon, authenticated;
grant insert, update, delete on public.packages, public.package_items to authenticated;

-- order lines can now be a product OR a package (with a snapshot of its contents)
alter table public.order_items add column if not exists package_id uuid references public.packages(id) on delete set null;
alter table public.order_items add column if not exists components jsonb;
create index if not exists order_items_package_idx on public.order_items (package_id);

-- ---------------------------------------------------------------------
-- 3. Stock on cancel / re-open, including package contents
-- ---------------------------------------------------------------------
create or replace function public.order_stock_requirements(p_order_id uuid)
returns table (product_id uuid, quantity int)
language sql stable set search_path = '' as $$
  select r.pid, sum(r.q)::int from (
    select oi.product_id as pid, oi.quantity as q
      from public.order_items oi
     where oi.order_id = p_order_id and oi.package_id is null and oi.product_id is not null
    union all
    select (c->>'product_id')::uuid, oi.quantity * (c->>'quantity')::int
      from public.order_items oi
      cross join lateral jsonb_array_elements(coalesce(oi.components, '[]'::jsonb)) c
     where oi.order_id = p_order_id and oi.components is not null
  ) r
  where r.pid is not null
  group by r.pid;
$$;
revoke execute on function public.order_stock_requirements(uuid) from public, anon, authenticated;

create or replace function public.handle_order_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.products p set stock = p.stock + r.quantity
      from public.order_stock_requirements(new.id) r where p.id = r.product_id;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    update public.products p set stock = greatest(p.stock - r.quantity, 0)
      from public.order_stock_requirements(new.id) r where p.id = r.product_id;
  end if;
  return new;
end $$;
revoke execute on function public.handle_order_status_change() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. place_order: products and packages. Prices, stock and shipping are
--    always taken from the database.
--    item: {"product_id": uuid, "quantity": n} | {"package_id": uuid, "quantity": n}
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
    if v_row.qty is null or v_row.qty < 1 or v_row.qty > 100 then raise exception 'INVALID_QUANTITY'; end if;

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

  -- stock: lock every product involved (consistent order), then check
  for v_row in select key::uuid as pid, value::int as q from jsonb_each_text(v_req) order by key loop
    select * into v_product from public.products where id = v_row.pid for update;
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

  update public.products p
     set stock = p.stock - r.value::int
    from jsonb_each_text(v_req) r
   where p.id = r.key::uuid;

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
-- 5. Dashboard: best sellers include packages
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'total_orders', (select count(*) from public.orders),
    'by_status', (select coalesce(jsonb_object_agg(status, c), '{}'::jsonb)
                    from (select status, count(*) c from public.orders group by status) s),
    'revenue_delivered', (select coalesce(sum(total), 0) from public.orders where status = 'delivered'),
    'products_count', (select count(*) from public.products),
    'low_stock', (select count(*) from public.products where is_active and stock <= 5),
    'best_sellers', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select coalesce(oi.product_id, oi.package_id) as product_id,
               bool_or(oi.package_id is not null) as is_package,
               max(oi.product_name_ar) as name_ar,
               max(oi.product_name_en) as name_en,
               sum(oi.quantity)::int   as quantity,
               sum(oi.line_total)      as revenue
          from public.order_items oi
          join public.orders o on o.id = oi.order_id
         where o.status <> 'cancelled'
         group by coalesce(oi.product_id, oi.package_id)
         order by 5 desc
         limit 5) x),
    'daily', (select coalesce(jsonb_agg(d order by d.day), '[]'::jsonb) from (
        select g.day::date as day,
               count(o.id)::int as orders,
               coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0) as sales
          from generate_series(current_date - 13, current_date, interval '1 day') g(day)
          left join public.orders o
            on (o.created_at at time zone 'Africa/Cairo')::date = g.day::date
         group by g.day) d)
  );
end $$;
revoke all on function public.admin_dashboard_stats() from public;
revoke execute on function public.admin_dashboard_stats() from anon;
grant execute on function public.admin_dashboard_stats() to authenticated;
