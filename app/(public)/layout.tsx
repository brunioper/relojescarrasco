import Link from "next/link";
import { Instagram, Mail, MapPin, MessageCircle } from "lucide-react";
import { getPublicSettings } from "@/services/settings";
import { MobileNav } from "@/components/public/mobile-nav";
import { JsonLd } from "@/components/public/json-ld";
import { MetaPixel } from "@/components/public/meta-pixel";
import { LogoMark } from "@/components/brand/logo-mark";
import { instagramDmUrl, instagramUsernameFromUrl } from "@/lib/inquiry";
import { PageChrome } from "@/components/public/page-chrome";
import { siteUrl } from "@/lib/site";
import { HOME_DESCRIPTION, SHIPPING_LINE, brandPath } from "@/lib/seo";
import { fetchBrandIndex } from "@/services/catalogue";
import { fetchActivePromotion } from "@/services/promotions";
import { PromoBar, PromoProvider } from "@/components/public/promo";

const NAV_LINKS = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/vende-tu-reloj", label: "Vendé tu reloj" },
  { href: "/autenticidad-y-garantia", label: "Garantía" },
  { href: "/sobre-nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
] as const;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, brandIndex, promo] = await Promise.all([
    getPublicSettings(),
    fetchBrandIndex(),
    fetchActivePromotion(),
  ]);
  // Hora del render: el navegador la corrige al abrir la página.
  const serverNow = Date.now();
  const footerBrands = brandIndex.slice(0, 10);
  const instagramUsername = instagramUsernameFromUrl(settings.instagramUrl);
  const base = siteUrl(settings.siteUrl);

  // Datos del negocio para buscadores (ficha local en Google).
  const storeJsonLd = {
    "@context": "https://schema.org",
    "@type": "JewelryStore",
    name: settings.businessName,
    url: base,
    logo: `${base}/logo.png`,
    image: `${base}/logo.png`,
    address: {
      "@type": "PostalAddress",
      ...(settings.address ? { streetAddress: settings.address } : {}),
      addressLocality: "Montevideo",
      addressRegion: "Montevideo",
      addressCountry: "UY",
    },
    areaServed: { "@type": "Country", name: "Uruguay" },
    description: settings.seoDescription || HOME_DESCRIPTION,
    currenciesAccepted: "USD, UYU",
    ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
    ...(settings.whatsappNumber ? { telephone: `+${settings.whatsappNumber}` } : {}),
    ...(settings.instagramUrl ? { sameAs: [settings.instagramUrl] } : {}),
  };

  return (
    <PromoProvider promo={promo} serverNow={serverNow}>
    <div className="flex min-h-dvh flex-col">
      <JsonLd data={storeJsonLd} />
      <PromoBar />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2"
            aria-label={`${settings.businessName} — ir al inicio`}
          >
            <LogoMark size={36} invert />
            <span className="truncate whitespace-nowrap font-serif text-base tracking-wide sm:text-lg lg:text-xl">
              {settings.businessName}
            </span>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Navegación principal">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-base text-muted-foreground underline-offset-8 transition-colors hover:text-foreground hover:underline hover:decoration-gold"
              >
                {link.label}
              </Link>
            ))}
            {instagramUsername ? (
              <a
                href={instagramDmUrl(instagramUsername)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-base text-primary-foreground hover:bg-primary/90"
              >
                <Instagram className="h-4 w-4" aria-hidden="true" />
                Escribinos
              </a>
            ) : (
              settings.whatsappNumber && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-base text-primary-foreground hover:bg-primary/90"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              )
            )}
          </nav>

          {/* En el celular, el contacto queda a un toque (no escondido en el menú). */}
          <div className="ml-auto flex items-center gap-1 lg:hidden">
            {instagramUsername ? (
              <a
                href={instagramDmUrl(instagramUsername)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Escribinos por Instagram"
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-3 text-sm text-primary-foreground"
              >
                <Instagram className="h-5 w-5" aria-hidden="true" />
                <span className="hidden min-[420px]:inline">Escribinos</span>
              </a>
            ) : (
              settings.whatsappNumber && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-3 text-sm text-primary-foreground"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              )
            )}
          </div>
          <MobileNav
            links={[...NAV_LINKS]}
            whatsappNumber={settings.whatsappNumber}
            instagramUsername={instagramUsername}
            businessName={settings.businessName}
          />
        </div>
      </header>

      <main id="contenido" className="relative isolate flex-1 overflow-x-clip">
        <PageChrome instagramUsername={instagramUsername} />
        {children}
      </main>

      <footer className="border-t bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-serif text-xl">{settings.businessName}</p>
            {settings.footerText && (
              <p className="mt-3 text-base leading-relaxed text-primary-foreground/75">
                {settings.footerText}
              </p>
            )}
            {settings.address && (
              <p className="mt-3 flex items-start gap-2 text-base text-primary-foreground/75">
                <MapPin className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                {settings.address}
              </p>
            )}
            <p className="mt-3 text-base text-primary-foreground/75">
              Carrasco, Montevideo. {SHIPPING_LINE}.
            </p>
          </div>
          <div>
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-primary-foreground/60">
              Relojes por marca
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-base lg:grid-cols-1">
              {footerBrands.map((b) => (
                <li key={b.slug}>
                  <Link
                    href={brandPath(b.brand)}
                    className="text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                  >
                    {b.brand}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/relojes-vintage"
                  className="text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                >
                  Relojes vintage
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-primary-foreground/60">
              Navegación
            </p>
            <ul className="mt-4 space-y-2.5 text-base">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/privacidad"
                  className="text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                >
                  Política de privacidad
                </Link>
              </li>
              <li>
                <Link
                  href="/terminos"
                  className="text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                >
                  Términos y condiciones
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-primary-foreground/60">
              Contacto
            </p>
            <ul className="mt-4 space-y-2.5 text-base">
              {settings.instagramUrl && (
                <li>
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                  >
                    <Instagram className="h-4 w-4" aria-hidden="true" />
                    {instagramUsername ? `@${instagramUsername}` : "Instagram"}
                  </a>
                </li>
              )}
              {settings.whatsappNumber && (
                <li>
                  <a
                    href={`https://wa.me/${settings.whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
                  </a>
                </li>
              )}
              {settings.contactEmail && (
                <li>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="inline-flex items-center gap-2 text-primary-foreground/75 hover:text-primary-foreground hover:underline"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {settings.contactEmail}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
        {/* Logotipo tipográfico de ancho completo y línea de micrografía. */}
        <div className="mx-auto max-w-7xl overflow-hidden px-4 sm:px-6" aria-hidden="true">
          <p className="whitespace-nowrap pb-[0.16em] font-serif text-[13vw] leading-[0.9] tracking-[-0.04em] text-primary-foreground/90 xl:text-[10.8rem]">
            {settings.businessName}
          </p>
        </div>
        <div className="border-t border-primary-foreground/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-primary-foreground/55 sm:px-6">
            <p>
              © {new Date().getFullYear()} {settings.businessName}
            </p>
            <p className="tabular">Carrasco, Montevideo · 34°53′ S — 56°03′ O</p>
          </div>
        </div>
      </footer>
      {/* Medición de campañas: solo en el sitio público, nunca en el panel. */}
      <MetaPixel />
    </div>
    </PromoProvider>
  );
}
