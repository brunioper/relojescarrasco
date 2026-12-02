-- ============================================================
-- Reseñas de clientes visibles en el sitio
--
-- Agrega la clave 'customer_reviews' a la allowlist de la vista
-- public_settings. Las reseñas las carga el dueño en Panel → Reseñas
-- (copiadas de reseñas reales) y se guardan en application_settings.
-- Solo se agrega esa clave: el resto de la allowlist queda igual.
-- ============================================================

create or replace view public.public_settings
with (security_barrier = true, security_invoker = false)
as
select s.key, s.value
from public.application_settings s
where s.key in (
  'business_name',
  'contact_email',
  'whatsapp_number',
  'instagram_url',
  'address',
  'catalogue_intro',
  'footer_text',
  'privacy_text',
  'terms_text',
  'seo_title',
  'seo_description',
  'site_url',
  'show_uyu_conversion',
  'customer_reviews'
);

comment on view public.public_settings is
  'Solo claves de configuración explícitamente públicas. Nunca agregar claves financieras.';

grant select on public.public_settings to anon, authenticated;
