# Bloqueos — cosas que solo puede hacer el dueño

Lista única, ordenada por prioridad. Nunca pegues claves en este archivo ni en el chat de un
issue: este repositorio es público. Las claves van donde indica cada paso.

Última actualización: 18/11/2026

## Urgente para vender: corregir fichas (10 minutos)

Hoy 12 de los 13 relojes no tienen descripción, varias marcas están mal escritas ("Tag Heur",
"Citzen") y un link termina en "-copia" (en relojería, "copia" suena a réplica). El sitio ya lo
muestra corregido, pero conviene arreglarlo en la ficha:

1. Panel → **Productos** → arriba, **Revisar fichas**. Para marca, título y link: **Corregir**
   (un clic). Si el link cambia y lo habías compartido en Instagram, actualizalo ahí.
2. En cada ficha sin descripción: **Completar la ficha con las fotos** (IA) o 2–3 oraciones
   propias. Sumá fotos hasta tener 4 o más (esfera, perfil, fondo, broche).
3. Revisá "Citizen manual": dice manual en el nombre pero el movimiento cargado es automático.

## Urgente para vender: cargar Instagram y WhatsApp (2 minutos)

Hoy el sitio en producción **no muestra ningún botón de consulta**: ni "Consultar por
Instagram" en las fichas, ni el botón "Escribinos" arriba, ni los contactos del pie. No es un
error del sitio: en Configuración del panel esos datos están vacíos (ya pasaba antes de los
cambios). Cuando se publique la portada (PR #3), Instagram aparece igual aunque esté vacío,
porque el sitio usa `relojes_carrasco` por defecto; WhatsApp sigue dependiendo de este paso.

HACÉ ESTO:

1. Entrá al panel → **Configuración**.
2. Completá **Instagram (URL)** con `https://www.instagram.com/relojes_carrasco` y **WhatsApp
   (internacional, sin +)** (solo números, con 598, ej. `59899123456`). Si querés, también
   dirección y email.
3. Guardá. En unos minutos aparecen los botones en todo el sitio.

## Promociones (Navidad y fechas especiales) — 2 minutos, una sola vez

1. Supabase → **SQL Editor** → pegá todo `supabase/produccion/promociones.sql` → **Run**.
   La última línea tiene que devolver una fila con `promotions`.
2. Panel → **Promociones** → **Nueva promoción**:
   - "Navidad" o "Fin de año" completan las fechas;
   - elegí el % y a qué relojes aplica;
   - Guardar.
3. Mientras dura, el sitio muestra sola:
   - la barra negra con la cuenta regresiva;
   - "−10%" en las fotos y el precio tachado;
   - en la ficha, "Ahorrás US$ X" y "Precio válido hasta…".

   Al terminar, desaparece sola.

Reglas para que sea legal y creíble:
- El precio tachado es siempre el precio de lista real del reloj.
- No subas el precio antes de una promo para "bajarlo".
- La fecha de fin es real. Si querés extenderla, hacelo antes de que termine.
- Cada consulta guarda el precio que vio el cliente (Panel → Consultas): respetalo.

## Aparecer en Google en Uruguay (30 minutos, una sola vez)

El sitio ya tiene una página por marca (`/relojes/omega`, `/relojes/rolex`…), una de
`/relojes-vintage` y el mapa del sitio con todas. Para que Google las encuentre rápido:

1. **Google Search Console** (search.google.com/search-console) → Agregar propiedad →
   *Dominio* `relojescarrasco.com` → seguí los pasos para verificar (un registro TXT donde
   compraste el dominio). Después: **Sitemaps** → escribí `sitemap.xml` → Enviar.
2. **Perfil de Empresa de Google** (business.google.com): es lo que más pesa para
   "relojes montevideo". Categoría "Tienda de relojes", zona Carrasco, link a la web, fotos
   reales y horario. Pedile a cada cliente una reseña ahí.
3. Cada reloj que cargues con **marca, modelo, referencia y año** bien escritos suma: esos
   datos van al título y a la descripción que ve Google.

Los resultados en Google tardan semanas, no días.

## Consultas con WhatsApp (2 minutos, hacerlo ANTES de mergear #15)

"Quiero este reloj", Contacto y "Vendé tu reloj" ya no mandan a la gente a pegar un mensaje en
Instagram: dejan su nombre y su WhatsApp, y la consulta queda guardada para vos.

1. Supabase → **SQL Editor** → **New query** → pegá todo el archivo
   `supabase/produccion/consultas.sql` → **Run**. Solo agrega una tabla nueva.
   La última línea tiene que devolver una fila con `inquiries`.
2. Mergeá el PR. Las consultas aparecen en Panel → **Consultas**, con un número al lado cuando
   hay nuevas. El botón **Escribir por WhatsApp** abre el chat con un saludo listo y marca la
   consulta como "Contactada".
3. Opcional: para recibir además un email por cada consulta, en Vercel cargá
   `RESEND_API_KEY` y `ORDER_NOTIFICATION_EMAIL` (las mismas del aviso de pedidos).

Si mergeás sin pegar el SQL, el formulario muestra un aviso con los links de Instagram y
WhatsApp, así que no se pierde ninguna consulta, pero tampoco queda guardada.

## Para vender más: reseñas en el sitio (5 minutos)

Las reseñas de clientes son lo que más tranquiliza a quien compra un reloj usado por internet.
El sitio ya las muestra en la portada y en cada ficha; solo falta cargarlas.

1. Supabase → **SQL Editor** → **New query** → pegá todo el archivo
   `supabase/produccion/resenas.sql` → **Run**. No borra ni cambia datos.
2. Panel → **Reseñas** → **Agregar reseña**. Copiá reseñas **reales** (de Google, Instagram o
   WhatsApp), con nombre e inicial del apellido, y pedile permiso al cliente.
   Si tenés ficha de Google, pegá el link: aparece "Ver todas en Google".
3. Con 3 reseñas o más, el sitio muestra también el promedio de estrellas.

Si no hay reseñas cargadas, el sitio no muestra nada (no queda un bloque vacío).

## 1. Seguridad (hacer primero)

### 1.1 y 1.2 Acciones de seguridad de la cuenta

Hay dos acciones de seguridad pendientes cuyo detalle te pasé **por el chat** (no se escriben
acá porque este repositorio es público). Son rápidas y van primero.

### 1.3 Repositorio público

El repo <https://github.com/brunioper/relojescarrasco> es **público**: cualquiera puede leer
el código del sistema. No hay claves adentro, pero recomiendo hacerlo privado.

HACÉ ESTO (opcional, recomendado): GitHub → repo → Settings → General → abajo de todo, "Change
repository visibility" → Private. Vercel y GitHub Actions siguen funcionando gratis.

## 2. Activar la Etapa 2 (correas con variantes) — 2 minutos

La Etapa 2 está terminada y probada, pero necesita un cambio en la base de datos antes de
publicarse. No hace falta pasarme ninguna clave:

HACÉ ESTO:

1. Abrí <https://github.com/brunioper/relojescarrasco/blob/etapa-2-correas-variantes/supabase/produccion/etapa-2-variantes.sql>
   → botón **Copy raw file** (arriba a la derecha del archivo).
2. Abrí <https://supabase.com/dashboard> → tu proyecto → **SQL Editor** → **New query** → pegá
   → **Run**.
3. Abajo tiene que aparecer una fila que dice **Etapa 2 aplicada**. Avisame y publico el resto.

Es seguro: solo agrega columnas y tablas nuevas, no toca productos, precios, stock, ventas ni
clientes, y si algo falla no queda nada a medias. El sitio actual sigue funcionando igual
después de correrlo.

### 2.1 Respaldos automáticos (opcional, recomendado)

1. <https://supabase.com/dashboard> → tu proyecto → botón **Connect** (arriba) → pestaña
   "Connection string" → tipo **Session pooler** → copiá la cadena (empieza con
   `postgresql://`). Reemplazá `[YOUR-PASSWORD]` por la contraseña de la base (si no la
   recordás: Settings → Database → "Reset database password").
2. GitHub → repo → Settings → Secrets and variables → Actions → **New repository secret**:
   - Nombre `SUPABASE_DB_URL`, valor: la cadena del paso 1.
   - Nombre `BACKUP_PASSPHRASE`, valor: una frase larga inventada por vos. **Anotala en un
     lugar seguro**: sin ella los respaldos no se pueden abrir.

Con esto además puedo aplicar yo las próximas migraciones sin pedirte que pegues nada.

### 2.1 Solo si al subir fotos desde el panel aparece "no se pudo subir"

La regla de permisos original para subir fotos tenía un error (comparaba contra el nombre
del reloj en vez de la ruta del archivo). En el entorno de prueba ya está corregida. Si en
tu panel las fotos se suben bien, no hagas nada. Si fallan, pegá en Supabase → SQL Editor
el contenido de `supabase/migrations/20261115000001_fix_product_image_upload_policy.sql`
y tocá **Run**. No borra datos: solo reemplaza esa regla por la versión correcta.

## 3. Rollback automático de producción

HACÉ ESTO:

1. <https://vercel.com/account/tokens> → Create Token → nombre `github-actions`, scope: tu
   cuenta, vencimiento 1 año → copiá el token.
2. GitHub → repo → Settings → Secrets and variables → Actions → New repository secret:
   - `VERCEL_TOKEN`: el token.
   - `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`: te los paso yo por el chat (no son secretos, pero
     se guardan ahí).

Sin esto, si un deploy sale mal igual te llega el aviso, pero volver atrás es manual
(`scripts/rollback.sh`).

Opcional, para que el smoke test automático también revise la versión de prueba de cada rama
(hoy Vercel la protege con inicio de sesión): Vercel → proyecto → Settings → Deployment
Protection → "Protection Bypass for Automation" → Add Secret → copiá el valor y guardalo en
GitHub como secreto `VERCEL_AUTOMATION_BYPASS_SECRET`.

## 4. Conectar la IA (Etapas 3, 6 y 9) — 5 minutos, sin tocar Vercel

HACÉ ESTO:

1. <https://console.anthropic.com> → creá la cuenta (es aparte de tu suscripción de Claude,
   que no incluye API) → Billing → cargá **US$ 5** (alcanza para meses) → Limits → poné un
   límite mensual de US$ 5.
2. API Keys → **Create Key** → nombre `relojes-carrasco` → copiá la clave.
3. Panel del sitio → **Configuración** → **Inteligencia artificial** → pegá la clave → **Probar
   y conectar**. Tiene que decir "Conectada".

La clave se prueba antes de guardarse (si falta saldo o está mal copiada, te lo dice en
palabras simples), se guarda cifrada y nunca se vuelve a mostrar completa. En la misma tarjeta
elegís el modelo (Opus, Sonnet o Haiku), cambiás el tope de gasto del mes y ves cuánto se usó.
No hace falta redeployar.

Con eso se activan "Completar la ficha con las fotos" (Nuevo reloj y ficha de cada producto),
la lectura de historias de Instagram y los guiones de reels. El sitio tiene además su propio
tope de US$ 5 por mes: si se alcanza, la IA se pausa hasta el mes siguiente y la carga a mano
sigue funcionando.

(La forma vieja, la variable `ANTHROPIC_API_KEY` en Vercel, sigue funcionando como respaldo: si
hay una clave en el panel, manda la del panel.)

Costo estimado: menos de US$ 1 por mes con el volumen actual (ver [COSTOS.md](COSTOS.md)).

## 5. Medición de anuncios (Meta Pixel)

HACÉ ESTO:

1. <https://business.facebook.com/events_manager> → Orígenes de datos → tu Pixel (o "Conectar
   datos" → Web → crear uno) → copiá el **ID del Pixel** (un número).
2. Vercel → proyecto → Settings → Environment Variables → agregar
   `NEXT_PUBLIC_META_PIXEL_ID` con ese número (Production) → Redeploy.

3. **Verificar el dominio** (lo pide Meta para optimizar campañas por conversiones):
   Configuración del negocio → Seguridad de la marca → Dominios → Agregar
   `relojescarrasco.com` → opción **Etiqueta meta**. Copiá solo el código que está entre
   comillas en `content="..."` → en Vercel agregá `META_DOMAIN_VERIFICATION` con ese código →
   Redeploy → en Meta tocá **Verificar**.

El sitio envía en cuanto exista la variable:
- **PageView**: cada página que se ve, incluso al navegar sin recargar.
- **ViewContent**: se abre la ficha de un reloj.
- **Contact**: se envía "Quiero este reloj" o se toca Instagram/WhatsApp.
- **Lead**: se envía "Vendé tu reloj" o Contacto.

## 6. Historias y publicaciones de Instagram → catálogo (Etapa 6) — 20 minutos

Con esto, cada historia o publicación nueva de @relojes_carrasco con un reloj o una correa se
convierte sola en un producto del catálogo (cómo decide: [docs/INSTAGRAM.md](docs/INSTAGRAM.md)).
Necesita la IA conectada (punto 4) y las Etapas 2 y 3 aplicadas.

HACÉ ESTO:

Antes de publicar:

1. **Cuenta profesional y pública.** En la app de Instagram: perfil → ☰ → Configuración y
   actividad → **Tipo de cuenta y herramientas**. Si ofrece "Cambiar a cuenta profesional",
   cambiala a Empresa; si ya es profesional, no toques nada. No hace falta página de Facebook.
2. **SQL.** Supabase → SQL Editor → New query → pegá el contenido de
   `supabase/produccion/etapa-6-instagram.sql` → **Run**. Abajo aparecen 2 tablas. No borra nada.
3. **Clave de la revisión automática.** En la Mac, Terminal → `openssl rand -hex 32` → copiá el
   resultado y cargalo **igual en dos lugares**:
   - Vercel → tu proyecto → Settings → Environment Variables → `CRON_SECRET` (solo Production,
     Sensitive).
   - GitHub → el repo → Settings → Secrets and variables → Actions → **New repository
     secret** → `CRON_SECRET`.
4. **App de Meta.** <https://developers.facebook.com> → **Mis apps** → **Crear app** → portfolio
   comercial: el tuyo o "todavía no" → caso de uso **Otro** → tipo **Empresa** → nombre y email →
   **Crear app**. En la app, producto **Instagram** → **Configurar**. Después, en Instagram →
   **Configuración de la API con inicio de sesión para empresas de Instagram** → **Agregar
   cuenta** → iniciá sesión con @relojes_carrasco. Si Meta pide aceptar una invitación de
   tester: instagram.com → Configuración → Apps y sitios web → Invitaciones de tester → Aceptar.
5. Avisame y publico la Etapa 6 (va después de la 2 y la 3).

Después de publicar:

6. En la misma pantalla de Meta tocá **Generar token** junto a la cuenta y copialo (dura 60 días;
   el sitio lo renueva solo).
7. Panel del sitio → **Instagram** → pegá el token → **Conectar**. Tiene que decir "Conectado como
   @relojes_carrasco". Desde ese momento se importa solo lo nuevo, nunca lo viejo.

Opcional: si cargás `RESEND_API_KEY` y `ORDER_NOTIFICATION_EMAIL` en Vercel (los mismos del
aviso de pedidos), te llega un email cuando algo se publica solo o espera tu aprobación.

Más adelante, para leer y responder DMs desde el panel, hará falta la revisión de la app por
Meta (permiso `instagram_business_manage_messages`); lo preparo yo y te aviso qué aprobar.

## 7. Estudio de reels (Etapa 9) — 2 minutos

Con esto, en el panel → **Videos** subís un video del reloj, la IA te escribe el guion, lo
grabás con tu voz y se arman solas 3 versiones con subtítulos y animaciones para reels de
prueba (cómo funciona: [docs/REELS.md](docs/REELS.md)). Usa la misma clave `CRON_SECRET` del
punto 6 y la IA del punto 4; sin IA, el guion se escribe a mano.

HACÉ ESTO:

1. **SQL.** Supabase → SQL Editor → New query → pegá el contenido de
   `supabase/produccion/etapa-9-reels.sql` → **Run**. Abajo aparecen 2 filas (la tabla y el
   bucket). No borra nada.
2. Si no lo hiciste en el punto 6, cargá `CRON_SECRET` en Vercel y en GitHub (punto 6, paso 3).
3. Avisame y publico la Etapa 9 (va después de la 6).

No se paga nada nuevo: el armado corre gratis en GitHub y los archivos se borran solos a los
15 días.

## 8. Pago online de correas (Etapa 5)

HACÉ ESTO:

1. Entrá a <https://www.mercadopago.com.uy/developers/panel/app> con la cuenta de Mercado Pago
   del negocio → Crear aplicación → "Pagos online" → Checkout Pro.
2. En la app → Credenciales de prueba → copiá el **Access Token de prueba** y cargalo en
   Supabase → Edge Functions → Secrets como `MERCADOPAGO_ACCESS_TOKEN`.
3. Las credenciales de producción recién se cargan cuando todo el flujo pase en modo prueba.

## 9. Análisis de Meta Ads (Etapa 8)

HACÉ ESTO: <https://business.facebook.com/settings> → Usuarios → Socios o Personas → dar acceso
de **solo lectura/analista** a la cuenta publicitaria, o exportar desde el Administrador de
anuncios (Informes → Exportar) los últimos 90 días por campaña, conjunto y anuncio, y pasarme
el archivo.

## 10. Datos del negocio que necesito confirmar

No invento datos. Respondeme por el chat:

1. **Garantía**: ¿cuántos meses y qué cubre? (Hoy el sitio dice "garantía por escrito, plazo
   según la pieza".)
2. **Dirección y horario** del local, si querés que figuren en el sitio y en Google.
3. **Envíos de correas**: ¿con qué agencia (DAC, Correo Uruguayo, otra) y qué costo fijo?
4. **Reseñas**: ¿tenés reseñas en Google o testimonios que quieras mostrar?
5. Revisá los textos nuevos de **Autenticidad y garantía** y **Vendé tu reloj** y decime si
   algo no refleja cómo trabajás.
