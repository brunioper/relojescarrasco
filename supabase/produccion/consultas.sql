-- ============================================================
-- Consultas desde el sitio (pegar en Supabase → SQL Editor → Run)
--
-- Guarda las consultas de "Quiero este reloj", Contacto y "Vendé tu
-- reloj" (nombre + WhatsApp) para que las veas en Panel → Consultas.
-- Solo agrega una tabla nueva: no borra ni cambia datos.
-- ============================================================

begin;

-- ============================================================
-- Consultas desde el sitio (nombre + WhatsApp)
--
-- Antes, "Quiero este reloj", Contacto y "Vendé tu reloj" abrían
-- Instagram y el cliente tenía que pegar el mensaje: mucha gente no
-- sabe hacerlo. Ahora la consulta queda guardada acá y el dueño la ve
-- en Panel → Consultas, con un botón para escribirle por WhatsApp.
--
-- Mismo patrón de seguridad que order_requests: el público no tiene
-- policies sobre la tabla; la única vía de escritura es la RPC
-- create_inquiry (SECURITY DEFINER), otorgada a anon. Solo el staff
-- lee; solo el admin cambia el estado.
-- ============================================================

create type public.inquiry_kind as enum ('reloj', 'contacto', 'vender');

create type public.inquiry_status as enum ('nueva', 'contactada', 'cerrada');

create table public.inquiries (
  id             uuid primary key default gen_random_uuid(),
  kind           public.inquiry_kind not null,
  product_id     uuid references public.products (id) on delete set null,
  -- Nombre del reloj al momento de la consulta (queda aunque se borre).
  product_label  text,
  name           text not null check (char_length(name) between 1 and 100),
  phone          text not null check (char_length(phone) between 6 and 30),
  message        text check (message is null or char_length(message) <= 2000),
  status         public.inquiry_status not null default 'nueva',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index idx_inquiries_status on public.inquiries (status);
create index idx_inquiries_created on public.inquiries (created_at desc);
create index idx_inquiries_phone_created on public.inquiries (phone, created_at desc);

create trigger trg_inquiries_updated_at
  before update on public.inquiries
  for each row execute function public.set_updated_at();

create trigger trg_audit_inquiries
  after insert or update or delete on public.inquiries
  for each row execute function public.audit_row_change('consulta');

alter table public.inquiries enable row level security;

create policy "inquiries_select_staff" on public.inquiries
  for select to authenticated using (public.is_active_staff());
create policy "inquiries_update_admin" on public.inquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ------------------------------------------------------------
-- Crear una consulta pública. Valida los datos mínimos y frena
-- envíos repetidos (mismo teléfono) o masivos (bots).
-- ------------------------------------------------------------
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
  v_phone text := btrim(coalesce(p_phone, ''));
begin
  if p_name is null or btrim(p_name) = '' then
    raise exception 'VALIDATION: el nombre es obligatorio.';
  end if;
  if char_length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then
    raise exception 'VALIDATION: revisá el número de WhatsApp.';
  end if;

  if p_product_id is not null then
    select btrim(p.brand || ' ' || p.name) into v_label
    from public.products p
    where p.id = p_product_id and p.is_published = true and p.deleted_at is null;
    if v_label is null then
      raise exception 'NOT_FOUND: el reloj ya no está publicado.';
    end if;
  end if;

  if (select count(*) from public.inquiries
      where phone = v_phone and created_at > now() - interval '10 minutes') >= 5
     or (select count(*) from public.inquiries
         where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'VALIDATION: recibimos muchas consultas seguidas. Probá de nuevo en unos minutos.';
  end if;

  insert into public.inquiries (kind, product_id, product_label, name, phone, message)
  values (
    p_kind,
    p_product_id,
    v_label,
    left(btrim(p_name), 100),
    left(v_phone, 30),
    nullif(left(btrim(coalesce(p_message, '')), 2000), '')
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

-- Verificación: debe devolver 1 fila con "inquiries".
select table_name from information_schema.tables where table_schema = 'public' and table_name = 'inquiries';
