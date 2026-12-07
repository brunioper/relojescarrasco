-- ============================================================
-- Promociones (pegar en Supabase → SQL Editor → Run)
--
-- Activa Panel → Promociones: descuentos con fecha de inicio y fin
-- (Navidad, fechas especiales). Agrega tablas nuevas y dos columnas a
-- las consultas. No borra ni cambia datos.
-- ============================================================

begin;

-- ============================================================
-- Promociones (Navidad, fechas especiales)
--
-- El dueño crea una promoción en Panel → Promociones: nombre, texto del
-- aviso, % de descuento, fecha de inicio y de fin, y a qué relojes
-- aplica (todos o una selección). El sitio la muestra sola entre esas
-- fechas y la saca sola al terminar: la cuenta regresiva es real.
--
-- El precio "antes" es siempre el precio de lista real del reloj. El
-- precio promocional se calcula: redondeo al dólar de
-- precio_lista × (100 − %) / 100.
--
-- Seguridad: igual que el resto. El público no tiene acceso a las
-- tablas; solo ve la vista public_active_promotion (una promoción, la
-- vigente o la próxima de la semana). Solo staff lee; solo admin edita.
-- ============================================================

create table public.promotions (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null check (char_length(btrim(name)) between 2 and 40),
  headline                text check (headline is null or char_length(headline) <= 120),
  percent_off             integer not null check (percent_off between 1 and 70),
  starts_at               timestamptz not null,
  ends_at                 timestamptz not null,
  -- true: todos los relojes publicados; false: solo los elegidos.
  applies_to_all_watches  boolean not null default false,
  is_active               boolean not null default true,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index idx_promotions_window on public.promotions (is_active, ends_at);

create table public.promotion_products (
  promotion_id  uuid not null references public.promotions (id) on delete cascade,
  product_id    uuid not null references public.products (id) on delete cascade,
  primary key (promotion_id, product_id)
);

create index idx_promotion_products_product on public.promotion_products (product_id);

create trigger trg_promotions_updated_at
  before update on public.promotions
  for each row execute function public.set_updated_at();

create trigger trg_audit_promotions
  after insert or update or delete on public.promotions
  for each row execute function public.audit_row_change('promocion');

alter table public.promotions enable row level security;
alter table public.promotion_products enable row level security;

create policy "promotions_select_staff" on public.promotions
  for select to authenticated using (public.is_active_staff());
create policy "promotions_write_admin" on public.promotions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "promotion_products_select_staff" on public.promotion_products
  for select to authenticated using (public.is_active_staff());
create policy "promotion_products_write_admin" on public.promotion_products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.promotions to authenticated;
grant select, insert, update, delete on public.promotion_products to authenticated;

-- ------------------------------------------------------------
-- Lo que ve el público: UNA promoción. Primero la que está corriendo
-- (la que termina antes); si no hay, la próxima que empieza en los
-- próximos 7 días (el sitio la activa sola al llegar la hora).
-- ------------------------------------------------------------
create or replace view public.public_active_promotion
with (security_barrier = true, security_invoker = false)
as
select
  pr.id,
  pr.name,
  pr.headline,
  pr.percent_off,
  pr.starts_at,
  pr.ends_at,
  pr.applies_to_all_watches,
  coalesce(
    (select jsonb_agg(pp.product_id) from public.promotion_products pp where pp.promotion_id = pr.id),
    '[]'::jsonb
  ) as product_ids
from public.promotions pr
where pr.is_active
  and pr.ends_at > now()
  and pr.starts_at <= now() + interval '7 days'
order by (pr.starts_at <= now()) desc, pr.ends_at asc
limit 1;

grant select on public.public_active_promotion to anon, authenticated;

-- ------------------------------------------------------------
-- Consultas: guardan el precio que vio el cliente si había promoción,
-- para que el dueño sepa qué precio respetar aunque la promo termine.
-- ------------------------------------------------------------
alter table public.inquiries add column quoted_price_usd numeric(14, 2);
alter table public.inquiries add column promotion_name text;

create or replace function public.create_inquiry(
  p_kind public.inquiry_kind,
  p_product_id uuid,
  p_name text,
  p_phone text,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_label text;
  v_price numeric(14, 2);
  v_category public.product_category;
  v_phone text := btrim(coalesce(p_phone, ''));
  v_promo record;
  v_quoted numeric(14, 2);
  v_promo_name text;
begin
  if p_name is null or btrim(p_name) = '' then
    raise exception 'VALIDATION: el nombre es obligatorio.';
  end if;
  if char_length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then
    raise exception 'VALIDATION: revisá el número de WhatsApp.';
  end if;

  if p_product_id is not null then
    select btrim(p.brand || ' ' || p.name), p.listing_price_usd, p.category
      into v_label, v_price, v_category
    from public.products p
    where p.id = p_product_id and p.is_published = true and p.deleted_at is null;
    if v_label is null then
      raise exception 'NOT_FOUND: el reloj ya no está publicado.';
    end if;

    -- Promoción vigente que incluya este producto.
    select pr.name, pr.percent_off into v_promo
    from public.promotions pr
    where pr.is_active
      and pr.starts_at <= now()
      and pr.ends_at > now()
      and (
        (pr.applies_to_all_watches and v_category = 'reloj')
        or exists (
          select 1 from public.promotion_products pp
          where pp.promotion_id = pr.id and pp.product_id = p_product_id
        )
      )
    order by pr.percent_off desc
    limit 1;

    if found and v_price is not null then
      v_quoted := round(v_price * (100 - v_promo.percent_off) / 100);
      v_promo_name := v_promo.name;
    end if;
  end if;

  if (select count(*) from public.inquiries
      where phone = v_phone and created_at > now() - interval '10 minutes') >= 5
     or (select count(*) from public.inquiries
         where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'VALIDATION: recibimos muchas consultas seguidas. Probá de nuevo en unos minutos.';
  end if;

  insert into public.inquiries
    (kind, product_id, product_label, name, phone, message, quoted_price_usd, promotion_name)
  values (
    p_kind,
    p_product_id,
    v_label,
    left(btrim(p_name), 100),
    left(v_phone, 30),
    nullif(left(btrim(coalesce(p_message, '')), 2000), ''),
    v_quoted,
    v_promo_name
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.create_inquiry(
  public.inquiry_kind, uuid, text, text, text
) from public;
grant execute on function public.create_inquiry(
  public.inquiry_kind, uuid, text, text, text
) to anon, authenticated;

commit;

-- Verificación: debe devolver 1 fila con "promotions".
select table_name from information_schema.tables where table_schema = 'public' and table_name = 'promotions';
