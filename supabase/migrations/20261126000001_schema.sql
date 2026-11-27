-- =====================================================================
-- Dalaa Beauty — core schema, security (RLS) and business logic
-- Run this first in the Supabase SQL editor (or `supabase db push`).
-- =====================================================================

-- gen_random_uuid() is built into Postgres 13+ (no extension needed)

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
do $$ begin
  create type public.order_status as enum
    ('new','contacting','confirmed','preparing','shipped','delivered','cancelled');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Admins (authorization is enforced in the database, not the UI)
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "admins read own row" on public.admins;
create policy "admins read own row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ar        text not null check (char_length(btrim(name_ar)) between 1 and 120),
  name_en        text not null check (char_length(btrim(name_en)) between 1 and 120),
  description_ar text check (char_length(description_ar) <= 1000),
  description_en text check (char_length(description_en) <= 1000),
  image_url      text,
  sort_order     int not null default 0,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists categories_active_sort_idx on public.categories (is_active, sort_order);
drop trigger if exists categories_updated_at on public.categories;
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id          uuid references public.categories(id) on delete set null,
  name_ar              text not null check (char_length(btrim(name_ar)) between 1 and 160),
  name_en              text not null check (char_length(btrim(name_en)) between 1 and 160),
  short_description_ar text check (char_length(short_description_ar) <= 300),
  short_description_en text check (char_length(short_description_en) <= 300),
  description_ar       text check (char_length(description_ar) <= 5000),
  description_en       text check (char_length(description_en) <= 5000),
  usage_ar             text check (char_length(usage_ar) <= 3000),
  usage_en             text check (char_length(usage_en) <= 3000),
  ingredients_ar       text check (char_length(ingredients_ar) <= 3000),
  ingredients_en       text check (char_length(ingredients_en) <= 3000),
  size_ar              text check (char_length(size_ar) <= 60),
  size_en              text check (char_length(size_en) <= 60),
  price                numeric(10,2) not null check (price >= 0),
  discount_price       numeric(10,2) check (discount_price is null or (discount_price >= 0 and discount_price < price)),
  stock                int not null default 0 check (stock >= 0),
  is_featured          boolean not null default false,
  is_active            boolean not null default true,
  sort_order           int not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_active_featured_idx on public.products (is_active, is_featured);
create index if not exists products_sort_idx on public.products (sort_order, created_at desc);
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  url          text not null check (url ~* '^https?://'),
  storage_path text,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images (product_id, sort_order);

-- ---------------------------------------------------------------------
-- Governorates & shipping fees
-- shipping_fee NULL  => use store default shipping fee
-- ---------------------------------------------------------------------
create table if not exists public.governorates (
  id           serial primary key,
  code         text not null unique,
  name_ar      text not null,
  name_en      text not null,
  shipping_fee numeric(10,2) check (shipping_fee is null or shipping_fee >= 0),
  is_active    boolean not null default true,
  sort_order   int not null default 0
);
create index if not exists governorates_sort_idx on public.governorates (sort_order);

-- ---------------------------------------------------------------------
-- Store settings (single row, id = 1)
-- ---------------------------------------------------------------------
create table if not exists public.store_settings (
  id                     smallint primary key default 1 check (id = 1),
  store_name_ar          text not null default 'Dalaa Beauty',
  store_name_en          text not null default 'Dalaa Beauty',
  tagline_ar             text,
  tagline_en             text,
  announcement_ar        text,
  announcement_en        text,
  logo_url               text,
  hero_image_url         text,
  -- shipping
  default_shipping_fee   numeric(10,2) not null default 60 check (default_shipping_fee >= 0),
  free_shipping_enabled  boolean not null default false,
  free_shipping_min      numeric(10,2) check (free_shipping_min is null or free_shipping_min >= 0),
  -- whatsapp
  whatsapp_number        text not null default '01069113801',
  whatsapp_float_enabled boolean not null default true,
  whatsapp_template      text not null default '',
  -- social
  facebook_url           text check (facebook_url  is null or facebook_url  = '' or facebook_url  ~* '^https?://'),
  instagram_url          text check (instagram_url is null or instagram_url = '' or instagram_url ~* '^https?://'),
  tiktok_url             text check (tiktok_url    is null or tiktok_url    = '' or tiktok_url    ~* '^https?://'),
  -- contact
  contact_phone          text,
  contact_email          text,
  address_ar             text,
  address_en             text,
  working_hours_ar       text,
  working_hours_en       text,
  -- localization
  default_language       text not null default 'ar' check (default_language in ('ar','en')),
  updated_at             timestamptz not null default now()
);
drop trigger if exists store_settings_updated_at on public.store_settings;
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id                  uuid primary key default gen_random_uuid(),
  order_number        text not null unique default ('DB-' || nextval('public.order_number_seq')),
  customer_name       text not null check (char_length(btrim(customer_name)) between 2 and 120),
  phone               text not null check (phone ~ '^01[0125][0-9]{8}$'),
  phone2              text check (phone2 is null or phone2 ~ '^01[0125][0-9]{8}$'),
  governorate_id      int references public.governorates(id) on delete set null,
  governorate_name_ar text not null,
  governorate_name_en text not null,
  city                text not null check (char_length(btrim(city)) between 2 and 120),
  address             text not null check (char_length(btrim(address)) between 5 and 500),
  landmark            text check (char_length(landmark) <= 200),
  notes               text check (char_length(notes) <= 1000),
  language            text not null default 'ar' check (language in ('ar','en')),
  subtotal            numeric(10,2) not null check (subtotal >= 0),
  shipping_fee        numeric(10,2) not null check (shipping_fee >= 0),
  total               numeric(10,2) not null check (total = subtotal + shipping_fee),
  payment_method      text not null default 'cod' check (payment_method = 'cod'),
  status              public.order_status not null default 'new',
  admin_notes         text check (char_length(admin_notes) <= 2000),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists orders_status_idx     on public.orders (status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_phone_idx      on public.orders (phone);
create index if not exists orders_governorate_idx on public.orders (governorate_id);
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders(id) on delete cascade,
  product_id      uuid references public.products(id) on delete set null,
  product_name_ar text not null,
  product_name_en text not null,
  unit_price      numeric(10,2) not null check (unit_price >= 0),
  quantity        int not null check (quantity between 1 and 100),
  line_total      numeric(10,2) not null check (line_total = unit_price * quantity)
);
create index if not exists order_items_order_idx   on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

-- Return stock when an order is cancelled, take it again if re-opened.
create or replace function public.handle_order_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.products p set stock = p.stock + oi.quantity
      from public.order_items oi
     where oi.order_id = new.id and oi.product_id = p.id;
  elsif old.status = 'cancelled' and new.status <> 'cancelled' then
    update public.products p set stock = greatest(p.stock - oi.quantity, 0)
      from public.order_items oi
     where oi.order_id = new.id and oi.product_id = p.id;
  end if;
  return new;
end $$;
drop trigger if exists orders_status_stock on public.orders;
create trigger orders_status_stock after update of status on public.orders
  for each row execute function public.handle_order_status_change();
-- trigger-only function: not callable through the API
revoke execute on function public.handle_order_status_change() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- place_order: the ONLY way the public can create orders.
-- Prices, discounts, stock and shipping are read from the database —
-- nothing price-related from the client is trusted.
-- ---------------------------------------------------------------------
create or replace function public.normalize_eg_phone(p text)
returns text language plpgsql immutable set search_path = '' as $$
declare d text := regexp_replace(coalesce(p, ''), '\D', '', 'g');
begin
  if d like '0020%' then d := '0' || substr(d, 5);
  elsif d like '20%' and length(d) = 12 then d := '0' || substr(d, 3);
  elsif d like '1%' and length(d) = 10 then d := '0' || d;
  end if;
  return nullif(d, '');
end $$;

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
  v_row      record;
  v_unit     numeric(10,2);
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2);
  v_lines    jsonb := '[]'::jsonb;
  v_order    public.orders%rowtype;
begin
  -- validate customer ------------------------------------------------
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'INVALID_NAME';
  end if;
  if v_phone is null or v_phone !~ '^01[0125][0-9]{8}$' then
    raise exception 'INVALID_PHONE';
  end if;
  if v_phone2 is not null and v_phone2 !~ '^01[0125][0-9]{8}$' then
    raise exception 'INVALID_PHONE2';
  end if;
  if char_length(v_city) < 2 or char_length(v_city) > 120 then
    raise exception 'INVALID_CITY';
  end if;
  if char_length(v_address) < 5 or char_length(v_address) > 500 then
    raise exception 'INVALID_ADDRESS';
  end if;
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

  -- validate items ---------------------------------------------------
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'TOO_MANY_ITEMS';
  end if;

  select * into v_settings from public.store_settings where id = 1;

  for v_row in
    select (e->>'product_id')::uuid as product_id,
           sum((e->>'quantity')::int)::int as qty
      from jsonb_array_elements(p_items) e
     group by 1
     order by 1           -- consistent lock order
  loop
    if v_row.qty is null or v_row.qty < 1 or v_row.qty > 100 then
      raise exception 'INVALID_QUANTITY';
    end if;

    select * into v_product from public.products where id = v_row.product_id for update;
    if not found or not v_product.is_active then
      raise exception 'PRODUCT_UNAVAILABLE' using detail = coalesce(v_product.name_ar, v_row.product_id::text);
    end if;
    if v_product.stock < v_row.qty then
      raise exception 'OUT_OF_STOCK'
        using detail = json_build_object('ar', v_product.name_ar, 'en', v_product.name_en, 'stock', v_product.stock)::text;
    end if;

    v_unit := coalesce(v_product.discount_price, v_product.price);
    v_subtotal := v_subtotal + v_unit * v_row.qty;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'name_ar', v_product.name_ar,
      'name_en', v_product.name_en,
      'unit_price', v_unit,
      'quantity', v_row.qty,
      'line_total', v_unit * v_row.qty
    );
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

  insert into public.order_items (order_id, product_id, product_name_ar, product_name_en, unit_price, quantity, line_total)
  select v_order.id, (l->>'product_id')::uuid, l->>'name_ar', l->>'name_en',
         (l->>'unit_price')::numeric, (l->>'quantity')::int, (l->>'line_total')::numeric
    from jsonb_array_elements(v_lines) l;

  update public.products p
     set stock = p.stock - (l->>'quantity')::int
    from jsonb_array_elements(v_lines) l
   where p.id = (l->>'product_id')::uuid;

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
-- Admin dashboard statistics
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
        select oi.product_id,
               max(oi.product_name_ar) as name_ar,
               max(oi.product_name_en) as name_en,
               sum(oi.quantity)::int   as quantity,
               sum(oi.line_total)      as revenue
          from public.order_items oi
          join public.orders o on o.id = oi.order_id
         where o.status <> 'cancelled'
         group by oi.product_id
         order by 4 desc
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

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_images enable row level security;
alter table public.governorates   enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;

-- categories
drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories
  for select using (is_active or (select public.is_admin()));
drop policy if exists "categories admin write" on public.categories;
drop policy if exists "categories admin insert" on public.categories;
drop policy if exists "categories admin update" on public.categories;
drop policy if exists "categories admin delete" on public.categories;
create policy "categories admin insert" on public.categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "categories admin update" on public.categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categories admin delete" on public.categories
  for delete to authenticated using ((select public.is_admin()));

-- products
drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products
  for select using (is_active or (select public.is_admin()));
drop policy if exists "products admin write" on public.products;
drop policy if exists "products admin insert" on public.products;
drop policy if exists "products admin update" on public.products;
drop policy if exists "products admin delete" on public.products;
create policy "products admin insert" on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy "products admin update" on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "products admin delete" on public.products
  for delete to authenticated using ((select public.is_admin()));

-- product images
drop policy if exists "product images public read" on public.product_images;
create policy "product images public read" on public.product_images
  for select using (
    (select public.is_admin()) or exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );
drop policy if exists "product images admin write" on public.product_images;
drop policy if exists "product images admin insert" on public.product_images;
drop policy if exists "product images admin update" on public.product_images;
drop policy if exists "product images admin delete" on public.product_images;
create policy "product images admin insert" on public.product_images
  for insert to authenticated with check ((select public.is_admin()));
create policy "product images admin update" on public.product_images
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "product images admin delete" on public.product_images
  for delete to authenticated using ((select public.is_admin()));

-- governorates
drop policy if exists "governorates public read" on public.governorates;
create policy "governorates public read" on public.governorates
  for select using (true);
drop policy if exists "governorates admin write" on public.governorates;
drop policy if exists "governorates admin insert" on public.governorates;
drop policy if exists "governorates admin update" on public.governorates;
drop policy if exists "governorates admin delete" on public.governorates;
create policy "governorates admin insert" on public.governorates
  for insert to authenticated with check ((select public.is_admin()));
create policy "governorates admin update" on public.governorates
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "governorates admin delete" on public.governorates
  for delete to authenticated using ((select public.is_admin()));

-- settings
drop policy if exists "settings public read" on public.store_settings;
create policy "settings public read" on public.store_settings
  for select using (true);
drop policy if exists "settings admin update" on public.store_settings;
create policy "settings admin update" on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- orders: NO public read, NO direct public insert (use place_order)
drop policy if exists "orders admin all" on public.orders;
create policy "orders admin all" on public.orders
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "order items admin all" on public.order_items;
create policy "order items admin all" on public.order_items
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Belt and braces: anonymous visitors have no table privileges on orders at all.
revoke all on public.orders, public.order_items, public.admins from anon;

-- ---------------------------------------------------------------------
-- Table privileges for the Data API.
-- New Supabase projects no longer grant these automatically.
-- Row Level Security (above) still decides which ROWS each role can see/change.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.categories, public.products, public.product_images,
                public.governorates, public.store_settings
  to anon, authenticated;

grant insert, update, delete on public.categories, public.products,
                                public.product_images, public.governorates
  to authenticated;
grant update on public.store_settings to authenticated;

grant select, insert, update, delete on public.orders, public.order_items to authenticated;
grant select on public.admins to authenticated;

grant usage, select on all sequences in schema public to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.place_order(jsonb, jsonb, text) to anon, authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;

-- ---------------------------------------------------------------------
-- Realtime: admins get new orders live (RLS still applies)
-- ---------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when others then null; end $$;

-- ---------------------------------------------------------------------
-- Storage bucket for product images & branding
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg','image/png','image/webp','image/avif','image/gif'])
on conflict (id) do nothing;

drop policy if exists "product images admin select" on storage.objects;
create policy "product images admin select" on storage.objects
  for select to authenticated using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images admin insert" on storage.objects;
create policy "product images admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images admin update" on storage.objects;
create policy "product images admin update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images admin delete" on storage.objects;
create policy "product images admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
