import { Suspense } from "react";
import Script from "next/script";
import { MetaPixelPageView } from "@/components/public/meta-pixel-pageview";

/**
 * Pixel de Relojes Carrasco (Events Manager, dado por el dueño el
 * 2026-12-07). Es público por diseño: aparece en el HTML de cualquier
 * sitio que lo use. NEXT_PUBLIC_META_PIXEL_ID lo reemplaza si se carga.
 */
const RELOJES_CARRASCO_PIXEL_ID = "1799305794692300";

/**
 * ID a usar: el de la variable, o el de la tienda solo en PRODUCCIÓN
 * (las vistas previas y la compu de desarrollo no mandan datos a Meta).
 * Se valida como numérico antes de insertarlo en el script.
 */
export function metaPixelId(): string | null {
  const fromEnv = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  const id = fromEnv || (process.env.VERCEL_ENV === "production" ? RELOJES_CARRASCO_PIXEL_ID : "");
  return /^\d{5,20}$/.test(id) ? id : null;
}

/** Meta Pixel (medición de campañas de Instagram/Facebook). */
export function MetaPixel() {
  const pixelId = metaPixelId();
  if (!pixelId) return null;

  return (
    <>
      <Script id="meta-pixel" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${pixelId}');fbq('track','PageView');`}
      </Script>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          height="1"
          width="1"
          style={{ display: "none" }}
          alt=""
          src={`https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1`}
        />
      </noscript>
      <Suspense fallback={null}>
        <MetaPixelPageView />
      </Suspense>
    </>
  );
}

/** true si el Pixel está activo (para adaptar el texto de privacidad). */
export function isMetaPixelEnabled(): boolean {
  return metaPixelId() !== null;
}
