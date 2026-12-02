import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/products/product-card";
import { JsonLd } from "@/components/public/json-ld";
import { CertificateIcon, LoupeIcon, ViewIcon } from "@/components/public/watch-icons";
import { productImageUrl } from "@/lib/storage";
import { brandPath, SHIPPING_LINE } from "@/lib/seo";
import type { BrandSummary, CatalogueCard, SoldCard } from "@/services/catalogue";

/**
 * Página de aterrizaje para buscadores ("relojes omega uruguay",
 * "relojes vintage uruguay"): título claro, texto corto y verdadero,
 * los relojes disponibles, vendidos de muestra y links a otras marcas.
 */

const FACTS = [
  { icon: LoupeIcon, text: "Autenticidad verificada" },
  { icon: CertificateIcon, text: "Garantía por escrito" },
  { icon: ViewIcon, text: "Lo ves en persona en Carrasco" },
] as const;

function TruckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" className={className} aria-hidden="true">
      <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7" />
      <circle cx="6.5" cy="17" r="1.6" />
      <circle cx="17" cy="17" r="1.6" />
    </svg>
  );
}

export function SeoLanding({
  base,
  path,
  eyebrow,
  title,
  intro,
  crumb,
  watches,
  sold,
  emptyText,
  sellLine,
  otherBrands,
  rate,
  showUyu,
}: {
  base: string;
  path: string;
  eyebrow: string;
  title: string;
  intro: string;
  crumb: string;
  watches: CatalogueCard[];
  sold: SoldCard[];
  emptyText: string;
  sellLine: string;
  otherBrands: BrandSummary[];
  rate: number | null;
  showUyu: boolean;
}) {
  const url = `${base}${path}`;
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: base },
      { "@type": "ListItem", position: 2, name: "Catálogo", item: `${base}/catalogo` },
      { "@type": "ListItem", position: 3, name: crumb, item: url },
    ],
  };
  const listJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    url,
    numberOfItems: watches.length,
    itemListElement: watches.map((w, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${base}/catalogo/${w.slug}`,
      name: w.name,
    })),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 md:pt-12">
      <JsonLd data={breadcrumbJsonLd} />
      {watches.length > 0 && <JsonLd data={listJsonLd} />}

      <nav aria-label="Ubicación" className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Inicio</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/catalogo" className="hover:text-foreground">Catálogo</Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">{crumb}</span>
      </nav>

      <header className="mt-8 max-w-3xl">
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-[2.6rem] leading-[1] md:text-7xl">{title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{intro}</p>
      </header>

      <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden border bg-border text-sm md:grid-cols-4">
        {FACTS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3 bg-background px-4 py-4">
            <Icon className="h-5 w-5 shrink-0 text-gold-deep" />
            {text}
          </li>
        ))}
        <li className="flex items-center gap-3 bg-background px-4 py-4">
          <TruckIcon className="h-5 w-5 shrink-0 text-gold-deep" />
          {SHIPPING_LINE}
        </li>
      </ul>

      {watches.length > 0 ? (
        <section aria-label="Disponibles" className="mt-14">
          <p className="mb-6 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
            {watches.length} {watches.length === 1 ? "disponible" : "disponibles"}
          </p>
          <div className="relative isolate">
            <div
              aria-hidden="true"
              className="guilloche pointer-events-none absolute -inset-x-[50vw] -inset-y-10 -z-10 [mask-image:linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)]"
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-8 md:gap-y-16 xl:grid-cols-4">
              {watches.map((product, i) => (
                <div key={product.id} className="reveal">
                  <ProductCard product={product} catalogueRate={rate} showUyu={showUyu} priority={i < 4} index={i + 1} />
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="mt-14 border-y py-12 text-center">
          <p className="text-lg">{emptyText}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/catalogo"
              className="inline-flex h-12 items-center gap-2 bg-primary px-6 text-base font-medium text-primary-foreground hover:bg-primary/85"
            >
              Ver todos los relojes <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/contacto" className="inline-flex h-12 items-center border px-6 text-base hover:bg-accent">
              Escribinos
            </Link>
          </div>
        </section>
      )}

      {sold.length > 0 && (
        <section aria-labelledby="vendidos-titulo" className="mt-20 border-t pt-12">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">Archivo</p>
          <h2 id="vendidos-titulo" className="mt-3 font-serif text-3xl md:text-4xl">
            Vendidos recientemente
          </h2>
          <ul className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6 md:gap-5">
            {sold.map((item) => {
              const img = productImageUrl(item.cover_image_path);
              return (
                <li key={item.id}>
                  <div className="relative aspect-square overflow-hidden bg-muted">
                    {img && (
                      <Image
                        src={img}
                        alt={`${item.name} (vendido)`}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 33vw, 16vw"
                        className="object-cover opacity-75 grayscale"
                      />
                    )}
                  </div>
                  <p className="mt-2 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">Vendido</p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-snug sm:text-sm">{item.name}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-20 grid gap-10 border-t pt-12 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-2xl md:text-3xl">{sellLine}</h2>
          <p className="mt-3 text-base text-muted-foreground">
            Compramos relojes. Contanos cuál tenés y te respondemos personalmente.
          </p>
          <Link href="/vende-tu-reloj" className="mt-5 inline-flex items-center gap-2 border-b border-gold pb-0.5 text-base">
            Vendé tu reloj <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {otherBrands.length > 0 && (
          <nav aria-label="Otras marcas">
            <h2 className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">Relojes por marca</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {otherBrands.map((b) => (
                <li key={b.slug}>
                  <Link href={brandPath(b.brand)} className="inline-flex min-h-10 items-center border px-3 text-sm hover:bg-accent">
                    {b.brand}
                    {b.available > 0 && <span className="ml-2 font-mono text-xs text-muted-foreground tabular">{b.available}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </section>
    </div>
  );
}
