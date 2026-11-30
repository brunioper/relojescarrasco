-- ============================================================
-- Etapa 4 — CRM (pegar en Supabase → SQL Editor → Run)
--
-- Agrega columnas a clientes, el historial de cada cliente y los
-- avisos "Avisame cuando llegue". No borra nada: lo único que cambia
-- en datos existentes es marcar como "cliente" a quien ya tiene una
-- venta registrada. Es una copia exacta de la migración que prueba el CI.
-- ============================================================

begin;

-- ============================================================
-- Relojes Carrasco — Etapa 4: CRM propio
--
-- - Clientes con etapa del embudo, intereses, Instagram, origen,
--   próximo seguimiento y último contacto.
-- - Historial de interacciones (notas, consultas, llamadas, visitas,
--   pedidos, avisos).
-- - "Avisame cuando llegue un [modelo]": pedidos de aviso, desde el
--   panel o desde el sitio público (RPC create_wish_request).
-- - Los pedidos del sitio crean o enlazan al cliente solos (por
--   teléfono o Instagram) y quedan en su historial. Una venta con
--   cliente lo pasa a la etapa "cliente".
--
-- Migración aditiva: no borra ni cambia datos existentes, salvo
-- marcar como "cliente" a quien ya tiene una venta registrada.
-- ============================================================

create type public.crm_stage as enum (
  'nuevo',        -- recién llegado, sin conversación
  'conversando',  -- hay ida y vuelta
  'negociando',   -- interesado en una pieza concreta
  'cliente',      -- ya compró
  'inactivo'      -- se enfrió o no responde
);

create type public.crm_interaction_kind as enum (
  'nota', 'consulta', 'mensaje', 'llamada', 'visita', 'pedido', 'venta', 'aviso'
);

create type public.crm_wish_status as enum ('activo', 'avisado', 'cerrado');

-- ------------------------------------------------------------
-- Teléfono normalizado para reconocer a la misma persona aunque
-- escriba "099 123 456", "+598 99 123 456" o "59899123456".
-- ------------------------------------------------------------
create or replace function public.crm_phone_key(p_phone text)
returns text
language sql
immutable
set search_path = public
as $$
  select nullif(
    regexp_replace(
      regexp_replace(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), '^598', ''),
      '^0+', ''
    ),
    ''
  );
$$;

-- ------------------------------------------------------------
-- Clientes: columnas nuevas
-- ------------------------------------------------------------
alter table public.customers
  add column if not exists instagram_username text
    check (instagram_username is null or char_length(instagram_username) between 1 and 60),
  add column if not exists stage public.crm_stage not null default 'nuevo',
  add column if not exists interests text
    check (interests is null or char_length(interests) <= 1000),
  add column if not exists source text
    check (source is null or source in ('instagram', 'whatsapp', 'local', 'web', 'referido', 'otro')),
  add column if not exists next_follow_up_on date,
  add column if not exists follow_up_note text
    check (follow_up_note is null or char_length(follow_up_note) <= 300),
  add column if not exists last_contact_at timestamptz,
  add column if not exists phone_key text generated always as (public.crm_phone_key(phone)) stored;

create index if not exists idx_customers_phone_key
  on public.customers (phone_key) where deleted_at is null;
create index if not exists idx_customers_instagram
  on public.customers (lower(instagram_username)) where deleted_at is null;
create index if not exists idx_customers_follow_up
  on public.customers (next_follow_up_on) where deleted_at is null and next_follow_up_on is not null;
create index if not exists idx_customers_stage
  on public.customers (stage) where deleted_at is null;

-- Quien ya compró es cliente.
update public.customers c
set stage = 'cliente'
where c.stage = 'nuevo'
  and exists (select 1 from public.sales s where s.customer_id = c.id);

-- ------------------------------------------------------------
-- Historial de interacciones
-- ------------------------------------------------------------
create table public.customer_interactions (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  kind         public.crm_interaction_kind not null default 'nota',
  body         text not null check (char_length(body) between 1 and 4000),
  product_id   uuid references public.products (id) on delete set null,
  occurred_at  timestamptz not null default now(),
  created_by   uuid references public.profiles (id),
  created_at   timestamptz not null default now()
);

create index idx_customer_interactions_customer
  on public.customer_interactions (customer_id, occurred_at desc);

-- Cada interacción actualiza el "último contacto" del cliente.
create or replace function public.crm_touch_last_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.customers
  set last_contact_at = greatest(coalesce(last_contact_at, new.occurred_at), new.occurred_at)
  where id = new.customer_id;
  return new;
end;
$$;

create trigger trg_customer_interactions_last_contact
  after insert on public.customer_interactions
  for each row execute function public.crm_touch_last_contact();

-- ------------------------------------------------------------
-- "Avisame cuando llegue"
-- ------------------------------------------------------------
create table public.customer_wishes (
  id                   uuid primary key default gen_random_uuid(),
  customer_id          uuid not null references public.customers (id) on delete cascade,
  brand                text not null check (char_length(brand) between 1 and 100),
  model                text check (model is null or char_length(model) <= 150),
  max_price_usd        numeric(12, 2) check (max_price_usd is null or max_price_usd > 0),
  notes                text check (notes is null or char_length(notes) <= 500),
  status               public.crm_wish_status not null default 'activo',
  source               text not null default 'panel' check (source in ('panel', 'web')),
  notified_product_id  uuid references public.products (id) on delete set null,
  notified_at          timestamptz,
  created_by           uuid references public.profiles (id),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index idx_customer_wishes_customer on public.customer_wishes (customer_id);
create index idx_customer_wishes_active on public.customer_wishes (lower(brand)) where status = 'activo';

create trigger trg_customer_wishes_updated_at
  before update on public.customer_wishes
  for each row execute function public.set_updated_at();

create trigger trg_audit_customer_wishes
  after insert or update or delete on public.customer_wishes
  for each row execute function public.audit_row_change('aviso_llegada');

-- ------------------------------------------------------------
-- RLS: igual que customers. Staff lee, admin escribe. anon nada
-- (la única vía pública es la RPC create_wish_request).
-- ------------------------------------------------------------
alter table public.customer_interactions enable row level security;
alter table public.customer_wishes enable row level security;

create policy "customer_interactions_select_staff" on public.customer_interactions
  for select to authenticated using (public.is_active_staff());
create policy "customer_interactions_insert_admin" on public.customer_interactions
  for insert to authenticated with check (public.is_admin());
create policy "customer_interactions_update_admin" on public.customer_interactions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "customer_interactions_delete_admin" on public.customer_interactions
  for delete to authenticated using (public.is_admin());

create policy "customer_wishes_select_staff" on public.customer_wishes
  for select to authenticated using (public.is_active_staff());
create policy "customer_wishes_insert_admin" on public.customer_wishes
  for insert to authenticated with check (public.is_admin());
create policy "customer_wishes_update_admin" on public.customer_wishes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "customer_wishes_delete_admin" on public.customer_wishes
  for delete to authenticated using (public.is_admin());

-- ------------------------------------------------------------
-- Buscar o crear un cliente por teléfono o Instagram. Uso interno
-- (lo llaman los triggers y la RPC pública); nadie lo ejecuta directo.
-- ------------------------------------------------------------
create or replace function public.crm_find_or_create_customer(
  p_full_name text,
  p_phone text,
  p_instagram_username text,
  p_source text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_key text := public.crm_phone_key(p_phone);
  v_ig text := nullif(lower(regexp_replace(btrim(coalesce(p_instagram_username, '')), '^@+', '')), '');
begin
  if v_key is not null then
    select id into v_id from public.customers
    where phone_key = v_key and deleted_at is null
    order by created_at
    limit 1;
  end if;

  if v_id is null and v_ig is not null then
    select id into v_id from public.customers
    where lower(instagram_username) = v_ig and deleted_at is null
    order by created_at
    limit 1;
  end if;

  if v_id is not null then
    -- Completa lo que falte, sin pisar lo que ya cargó una persona.
    update public.customers
    set phone = coalesce(phone, nullif(btrim(coalesce(p_phone, '')), '')),
        instagram_username = coalesce(instagram_username, v_ig)
    where id = v_id;
    return v_id;
  end if;

  insert into public.customers (full_name, phone, instagram_username, source, stage)
  values (
    coalesce(nullif(btrim(coalesce(p_full_name, '')), ''), 'Sin nombre'),
    nullif(btrim(coalesce(p_phone, '')), ''),
    v_ig,
    p_source,
    'nuevo'
  )
  returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.crm_find_or_create_customer(text, text, text, text) from public, anon, authenticated;

-- ------------------------------------------------------------
-- Pedidos del sitio → cliente + historial
-- ------------------------------------------------------------
alter table public.order_requests
  add column if not exists customer_id uuid references public.customers (id) on delete set null;

create index if not exists idx_order_requests_customer on public.order_requests (customer_id);

create or replace function public.crm_link_order_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product text;
begin
  if new.customer_id is null then
    new.customer_id := public.crm_find_or_create_customer(
      btrim(new.first_name || ' ' || new.last_name), new.phone, new.instagram_username, 'web'
    );
  end if;

  select name into v_product from public.products where id = new.product_id;

  insert into public.customer_interactions (customer_id, kind, body, product_id)
  values (
    new.customer_id,
    'pedido',
    'Pedido desde el sitio: ' || coalesce(v_product, 'producto') ||
      case when new.delivery_method = 'envio' then ' (envío)' else ' (retiro en el local)' end,
    new.product_id
  );
  return new;
end;
$$;

create trigger trg_order_requests_crm
  before insert on public.order_requests
  for each row execute function public.crm_link_order_request();

-- ------------------------------------------------------------
-- Venta con cliente → etapa "cliente"
-- ------------------------------------------------------------
create or replace function public.crm_mark_customer_on_sale()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.customer_id is not null then
    update public.customers set stage = 'cliente'
    where id = new.customer_id and stage <> 'cliente';
  end if;
  return new;
end;
$$;

create trigger trg_sales_crm_stage
  after insert or update of customer_id on public.sales
  for each row execute function public.crm_mark_customer_on_sale();

-- ------------------------------------------------------------
-- Pedido público de aviso ("Avisame cuando llegue"). Igual que
-- create_order_request: SECURITY DEFINER y otorgada a anon.
-- ------------------------------------------------------------
create or replace function public.create_wish_request(
  p_full_name text,
  p_phone text,
  p_instagram_username text,
  p_brand text,
  p_model text,
  p_max_price_usd numeric,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer uuid;
  v_id uuid;
  v_brand text := btrim(coalesce(p_brand, ''));
  v_model text := nullif(btrim(coalesce(p_model, '')), '');
begin
  if p_full_name is null or btrim(p_full_name) = '' then
    raise exception 'VALIDATION: escribí tu nombre.';
  end if;
  if char_length(btrim(p_full_name)) > 120 then
    raise exception 'VALIDATION: el nombre es demasiado largo.';
  end if;
  if public.crm_phone_key(p_phone) is null
     and nullif(btrim(coalesce(p_instagram_username, '')), '') is null then
    raise exception 'VALIDATION: dejanos un teléfono o tu usuario de Instagram para avisarte.';
  end if;
  if char_length(coalesce(p_phone, '')) > 40 or char_length(coalesce(p_instagram_username, '')) > 60 then
    raise exception 'VALIDATION: revisá el teléfono o el usuario de Instagram.';
  end if;
  if v_brand = '' or char_length(v_brand) > 100 then
    raise exception 'VALIDATION: indicá la marca.';
  end if;
  if v_model is not null and char_length(v_model) > 150 then
    raise exception 'VALIDATION: el modelo es demasiado largo.';
  end if;
  if p_max_price_usd is not null and (p_max_price_usd <= 0 or p_max_price_usd > 10000000) then
    raise exception 'VALIDATION: revisá el presupuesto.';
  end if;
  if p_notes is not null and char_length(p_notes) > 500 then
    raise exception 'VALIDATION: el comentario es demasiado largo.';
  end if;

  -- Freno contra abuso: pocos pedidos por hora desde el sitio.
  if (select count(*) from public.customer_wishes
      where source = 'web' and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'VALIDATION: recibimos muchos pedidos en este momento. Probá de nuevo más tarde o escribinos por Instagram.';
  end if;

  v_customer := public.crm_find_or_create_customer(p_full_name, p_phone, p_instagram_username, 'web');

  if (select count(*) from public.customer_wishes
      where customer_id = v_customer and status = 'activo') >= 10 then
    raise exception 'VALIDATION: ya tenés muchos avisos activos. Escribinos por Instagram y lo vemos juntos.';
  end if;

  insert into public.customer_wishes (customer_id, brand, model, max_price_usd, notes, source)
  values (v_customer, v_brand, v_model, p_max_price_usd, nullif(btrim(coalesce(p_notes, '')), ''), 'web')
  returning id into v_id;

  insert into public.customer_interactions (customer_id, kind, body)
  values (
    v_customer,
    'aviso',
    'Pidió aviso desde el sitio: ' || v_brand || coalesce(' ' || v_model, '') ||
      coalesce(' (hasta US$ ' || trim(to_char(p_max_price_usd, 'FM999G999G999')) || ')', '')
  );

  return v_id;
end;
$$;

grant execute on function public.create_wish_request(text, text, text, text, text, numeric, text)
  to anon, authenticated;

commit;

-- Verificación: debe devolver 3 filas (las 2 tablas nuevas y la función pública).
select 'tabla' as que, table_name as nombre from information_schema.tables
where table_schema = 'public' and table_name in ('customer_interactions', 'customer_wishes')
union all
select 'funcion', routine_name from information_schema.routines
where routine_schema = 'public' and routine_name = 'create_wish_request';
