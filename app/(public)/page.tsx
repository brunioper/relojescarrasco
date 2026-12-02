import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Eye, Instagram, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { CataloguePrice } from "@/components/products/catalogue-price";
import { ProductCard } from "@/components/products/product-card";
import { ReviewStars, ReviewsSection } from "@/components/public/reviews";
import { formatRating, reviewsSummary } from "@/lib/reviews";
import { getPublicReviews } from "@/services/reviews";
import {
  fetchCatalogueFacets,
  fetchFeaturedProducts,
  fetchLatestProducts,
  fetchSoldProducts,
} from "@/services/catalogue";
import { getCatalogueRate, getPublicSettings } from "@/services/settings";
import { instagramDmUrl, instagramUsernameFromUrl } from "@/lib/inquiry";
import { productImageUrl } from "@/lib/storage";
import { productHighlights } from "@/lib/product-highlights";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Lo que da confianza, en una franja sobria justo debajo del encabezado. */
const PROMISES = [
  { icon: ShieldCheck, title: "Autenticidad verificada", short: "Originales", text: "Referencia y número de serie" },
  { icon: Sparkles, title: "Garantía por escrito", short: "Con garantía", text: "Revisado y en funcionamiento" },
  { icon: Eye, title: "Lo ves antes de decidir", short: "Lo ves antes", text: "En persona, en Carrasco" },
] as const;

const PRIMARY_BUTTON =
  "inline-flex h-13 items-center justify-center gap-2 rounded-sm bg-primary px-7 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const TEXT_LINK =
  "inline-flex items-center gap-1.5 underline decoration-gold underline-offset-8 transition-colors hover:text-gold-deep";

export default async function HomePage() {
  const [settings, rate, facets, featured, latest, reviews, sold] = await Promise.all([
    getPublicSettings(),
    getCatalogueRate(),
    fetchCatalogueFacets(),
    fetchFeaturedProducts(1),
    fetchLatestProducts(9),
    getPublicReviews(),
    fetchSoldProducts(6),
  ]);

  const watches = latest.filter((p) => p.category === "reloj");
  const hero =
    featured.find((p) => p.cover_image_path) ?? watches.find((p) => p.cover_image_path) ?? null;
  const heroImage = hero ? productImageUrl(hero.cover_image_path) : null;
  // En el celular el destacado no se muestra arriba: va primero en la grilla.
  const available = [
    ...(hero && hero.category === "reloj" ? [hero] : []),
    ...watches.filter((p) => p.id !== hero?.id),
  ].slice(0, 8);

  const instagramUsername = instagramUsernameFromUrl(settings.instagramUrl);
  const heroHighlights = hero ? productHighlights(hero).slice(0, 3) : [];
  const rating = reviewsSummary(reviews.items);
  const seeAll = facets.watchCount > 1 ? `Ver los ${facets.watchCount} relojes` : "Ver el catálogo";

  return (
    <>
      {/* Encabezado: claro, mucho aire, una sola acción principal. */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-7 pt-7 sm:px-6 md:pb-14 md:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div className="max-w-xl">
          <p className="rise text-xs font-medium uppercase tracking-[0.28em] text-gold-deep">
            Carrasco · Montevideo
          </p>
          <h1 className="rise rise-1 mt-4 font-serif text-[2.1rem] leading-[1.1] sm:text-5xl lg:text-[3.6rem]">
            Relojes originales,{" "}
            <em className="font-normal italic text-gold-deep">revisados uno por uno</em>
          </h1>
          <p className="rise rise-2 mt-3 max-w-md text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
            Nuevos, usados y vintage, con garantía. Los podés ver en persona antes de comprar.
          </p>
          <div className="rise rise-3 mt-6 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:items-center sm:gap-7">
            <Link href="/catalogo" className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>
              {seeAll}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/vende-tu-reloj" className={`${TEXT_LINK} justify-center text-base`}>
              Vender tu reloj
            </Link>
          </div>
          {rating.average !== null && (
            <a
              href="#resenas"
              className="rise rise-3 mt-5 inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline sm:mt-7"
            >
              <ReviewStars rating={rating.average} />
              <span className="font-medium">{formatRating(rating.average)}</span>
              <span className="text-muted-foreground">· {rating.count} reseñas de clientes</span>
            </a>
          )}
        </div>

        {hero && heroImage && (
          <Link
            href={`/catalogo/${hero.slug}`}
            className="rise rise-2 group hidden focus-visible:outline-none lg:block"
          >
            <div className="relative aspect-square overflow-hidden rounded-sm bg-muted">
              <Image
                src={heroImage}
                alt={hero.cover_image_alt ?? hero.name}
                fill
                priority
                sizes="45vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
            </div>
            <div className="mt-4 flex items-end justify-between gap-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold-deep">
                  Destacado · {hero.brand}
                </p>
                <p className="mt-1 font-serif text-xl leading-snug group-hover:underline group-hover:decoration-gold group-hover:underline-offset-4">
                  {hero.name}
                </p>
                {heroHighlights.length > 0 && (
                  <p className="mt-0.5 text-sm text-muted-foreground">{heroHighlights.join(" · ")}</p>
                )}
              </div>
              <CataloguePrice priceUsd={hero.price_usd} catalogueRate={rate} showUyu={false} size="md" className="shrink-0" />
            </div>
          </Link>
        )}
      </section>

      <section aria-label="Por qué comprar acá" className="border-y">
        <ul className="mx-auto grid max-w-7xl grid-cols-3 divide-x sm:px-6">
          {PROMISES.map(({ icon: Icon, title, short, text }) => (
            <li
              key={title}
              className="flex flex-col items-center gap-1.5 px-2 py-4 text-center sm:flex-row sm:justify-center sm:gap-3 sm:px-4 sm:py-6 sm:text-left"
            >
              <Icon className="h-5 w-5 shrink-0 text-gold-deep" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-xs sm:text-sm">
                <span className="font-medium sm:hidden">{short}</span>
                <span className="hidden font-medium sm:inline">{title}</span>
                <span className="hidden text-muted-foreground lg:inline"> · {text}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {available.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-16">
          <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
            <h2 className="font-serif text-2xl md:text-4xl">Disponibles ahora</h2>
            <Link href="/catalogo" className={`${TEXT_LINK} shrink-0 text-sm md:text-base`}>
              Ver todos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {facets.brands.length > 1 && (
            <nav aria-label="Marcas en el catálogo" className="-mx-4 mb-8 sm:mx-0 md:mb-10">
              <ul className="flex gap-x-6 gap-y-2 overflow-x-auto px-4 pb-1 text-sm text-muted-foreground [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0">
                {facets.brands.slice(0, 14).map((brand) => (
                  <li key={brand} className="shrink-0">
                    <Link
                      href={`/catalogo?marca=${encodeURIComponent(brand)}`}
                      className="inline-flex h-9 items-center uppercase tracking-[0.14em] underline-offset-8 transition-colors hover:text-foreground hover:underline hover:decoration-gold"
                    >
                      {brand}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-14 lg:grid-cols-4">
            {available.map((product, i) => (
              <ProductCard
                key={product.id}
                product={product}
                catalogueRate={rate}
                showUyu={settings.showUyuConversion}
                priority={i < 2}
              />
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Link href="/catalogo" className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>
              {seeAll}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* La promesa del negocio, en su voz y con criterios concretos. */}
      <section className="border-t bg-secondary/50">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 md:py-24">
          <p className="font-serif text-2xl leading-snug md:text-[2.4rem] md:leading-tight">
            “Preferimos vender menos relojes, pero venderlos bien.”
          </p>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Verificamos referencia y número de serie, revisamos el estado estético y mecánico y, cuando
            hace falta, el reloj pasa por service con relojeros de confianza. Lo que no cumple nuestro
            estándar, no se publica.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3 text-base">
            <Link href="/autenticidad-y-garantia" className={TEXT_LINK}>
              Autenticidad y garantía
            </Link>
            <Link href="/sobre-nosotros" className={TEXT_LINK}>
              Quiénes somos
            </Link>
          </div>
        </div>
      </section>

      <ReviewsSection data={reviews} className="border-t" />

      {sold.length >= 3 && (
        <section aria-labelledby="vendidos-titulo" className="border-t">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
            <h2 id="vendidos-titulo" className="font-serif text-2xl md:text-3xl">
              Vendidos recientemente
            </h2>
            <p className="mt-2 max-w-xl text-base text-muted-foreground">
              Algunas piezas que ya encontraron dueño. Si buscás algo parecido, escribinos y lo
              buscamos.
            </p>
            <ul className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6 md:gap-5">
              {sold.map((item) => {
                const url = productImageUrl(item.cover_image_path);
                return (
                  <li key={item.id}>
                    <div className="relative aspect-square overflow-hidden rounded-sm bg-muted">
                      {url && (
                        <Image
                          src={url}
                          alt={`${item.name} (vendido)`}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 33vw, 16vw"
                          className="object-cover opacity-80 grayscale-[40%]"
                        />
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-snug text-muted-foreground sm:text-sm">
                      <span className="uppercase tracking-wider">Vendido</span> · {item.name}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="border-t">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-2 md:gap-16 md:py-20">
          <div>
            <h2 className="font-serif text-2xl leading-tight md:text-3xl">
              ¿Buscás un modelo en particular?
            </h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
              Contanos qué reloj buscás y tu presupuesto. Te respondemos personalmente y, si no lo
              tenemos, podemos conseguirlo.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
              {instagramUsername && (
                <a
                  href={instagramDmUrl(instagramUsername)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={PRIMARY_BUTTON}
                >
                  <Instagram className="h-4 w-4" aria-hidden="true" />
                  Escribir por Instagram
                </a>
              )}
              {settings.whatsappNumber && (
                <a
                  href={`https://wa.me/${settings.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={TEXT_LINK}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>
          <div className="md:border-l md:pl-16">
            <h2 className="font-serif text-2xl leading-tight md:text-3xl">¿Querés vender tu reloj?</h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
              Contanos la marca, el modelo y el estado. Lo evaluamos y te respondemos personalmente.
            </p>
            <Link href="/vende-tu-reloj" className={`${TEXT_LINK} mt-6 text-base`}>
              Vender tu reloj
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
