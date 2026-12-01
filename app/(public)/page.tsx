import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  Instagram,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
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

/** Lo que da confianza, arriba de todo (no al final de la página). */
const PROMISES = [
  { icon: ShieldCheck, text: "Autenticidad verificada" },
  { icon: Sparkles, text: "Garantía por escrito" },
  { icon: Eye, text: "Lo ves en persona antes de decidir" },
] as const;

const STEPS = [
  {
    icon: ShieldCheck,
    title: "Revisado antes de publicar",
    text: "Verificamos referencia y número de serie, y el estado estético y mecánico de cada reloj.",
  },
  {
    icon: Eye,
    title: "Lo ves en persona",
    text: "Coordinamos en Carrasco para que lo veas y lo pruebes. Sin compromiso.",
  },
  {
    icon: Sparkles,
    title: "Con garantía por escrito",
    text: "Te lo entregamos en funcionamiento y con garantía. Te atendemos personalmente.",
  },
] as const;

const LIGHT_BUTTON =
  "inline-flex h-13 items-center justify-center gap-2 rounded-sm bg-background px-7 text-base font-medium text-foreground transition-colors hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-soft focus-visible:ring-offset-2 focus-visible:ring-offset-primary";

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
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_85%_10%,oklch(0.4_0.03_78),transparent)]"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-8 pt-7 sm:px-6 md:pb-14 md:pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="max-w-xl">
            <p className="rise text-xs font-medium uppercase tracking-[0.28em] text-gold-soft">
              Carrasco · Montevideo
            </p>
            <h1 className="rise rise-1 mt-3 font-serif text-[2rem] leading-[1.1] sm:text-5xl lg:text-6xl">
              Relojes originales,{" "}
              <em className="font-normal italic text-gold-soft">revisados uno por uno</em>
            </h1>
            <p className="rise rise-2 mt-3 text-base leading-relaxed text-primary-foreground/80 sm:mt-5 sm:text-lg">
              Nuevos, usados y vintage, con garantía. Los podés ver en persona en Carrasco antes de
              comprar.
            </p>
            <div className="rise rise-3 mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <Link href="/catalogo" className={`${LIGHT_BUTTON} w-full sm:w-auto`}>
                {seeAll}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/vende-tu-reloj"
                className="inline-flex h-11 items-center justify-center px-2 text-base underline decoration-gold-soft/60 underline-offset-8 hover:text-gold-soft sm:h-13 sm:px-4"
              >
                ¿Querés vender el tuyo?
              </Link>
            </div>
            {rating.average !== null && (
              <a
                href="#resenas"
                className="rise rise-3 mt-6 inline-flex items-center gap-2 text-sm text-primary-foreground/90 underline-offset-4 hover:underline sm:mt-8"
              >
                <ReviewStars rating={rating.average} className="text-gold-soft" />
                <span className="font-medium">{formatRating(rating.average)}</span>
                <span className="text-primary-foreground/70">· {rating.count} reseñas de clientes</span>
              </a>
            )}
            <ul className="rise rise-3 mt-6 grid gap-2 text-sm text-primary-foreground/85 sm:mt-8 sm:flex sm:flex-wrap sm:gap-x-6">
              {PROMISES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-gold-soft" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          {hero && heroImage && (
            <Link
              href={`/catalogo/${hero.slug}`}
              className="rise rise-2 group relative hidden w-full max-w-[27rem] justify-self-end pb-10 pl-8 focus-visible:outline-none lg:block"
            >
              <span
                aria-hidden="true"
                className="absolute bottom-6 left-0 right-5 top-5 border border-gold/50"
              />
              <div className="relative aspect-[4/5] overflow-hidden bg-primary-foreground/10">
                <Image
                  src={heroImage}
                  alt={hero.cover_image_alt ?? hero.name}
                  fill
                  priority
                  sizes="40vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="absolute bottom-0 left-0 w-[min(88%,21rem)] bg-background p-5 text-foreground shadow-xl ring-2 ring-transparent group-focus-visible:ring-gold-soft">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold-deep">
                  Destacado · {hero.brand}
                </p>
                <p className="mt-1 font-serif text-xl leading-snug">{hero.name}</p>
                {heroHighlights.length > 0 && (
                  <p className="mt-1 text-sm text-muted-foreground">{heroHighlights.join(" · ")}</p>
                )}
                <div className="mt-2 flex items-end justify-between gap-3">
                  <CataloguePrice
                    priceUsd={hero.price_usd}
                    catalogueRate={rate}
                    showUyu={false}
                    size="md"
                  />
                  <span className="inline-flex items-center gap-1 text-sm underline decoration-gold underline-offset-4">
                    Ver reloj
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      {available.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 md:pb-20 md:pt-14">
          <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
            <h2 className="font-serif text-2xl md:text-4xl">Disponibles ahora</h2>
            <Link
              href="/catalogo"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm underline decoration-gold underline-offset-8 hover:text-gold-deep md:text-base"
            >
              Ver todos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {facets.brands.length > 1 && (
            <nav aria-label="Marcas en el catálogo" className="-mx-4 mb-7 sm:mx-0 md:mb-10">
              <ul className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0">
                {facets.brands.slice(0, 14).map((brand) => (
                  <li key={brand} className="shrink-0">
                    <Link
                      href={`/catalogo?marca=${encodeURIComponent(brand)}`}
                      className="inline-flex h-10 items-center rounded-full border bg-card px-4 text-sm transition-colors hover:border-foreground"
                    >
                      {brand}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:gap-x-8 md:gap-y-14 lg:grid-cols-4">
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

          <div className="mt-10 flex justify-center">
            <Link
              href="/catalogo"
              className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-sm bg-primary px-8 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
            >
              {seeAll}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <ReviewsSection data={reviews} className="border-t bg-secondary/40" />

      {sold.length >= 3 && (
        <section aria-labelledby="vendidos-titulo" className="border-t">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="vendidos-titulo" className="font-serif text-2xl md:text-3xl">
                  Vendidos recientemente
                </h2>
                <p className="mt-2 max-w-xl text-base text-muted-foreground">
                  Algunas piezas que ya encontraron dueño. Si buscás algo parecido, escribinos y lo buscamos.
                </p>
              </div>
            </div>
            <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6 md:gap-5">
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
                          className="object-cover grayscale-[40%]"
                        />
                      )}
                      <span className="absolute left-1.5 top-1.5 rounded-sm bg-background/95 px-1.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider">
                        Vendido
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-muted-foreground sm:text-sm">
                      {item.name}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="border-y bg-secondary/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-serif text-2xl leading-tight md:text-3xl">
              Comprar un reloj usado, sin dudas
            </h2>
            <Link
              href="/autenticidad-y-garantia"
              className="inline-flex items-center gap-1.5 text-sm underline decoration-gold underline-offset-8 hover:text-gold-deep md:text-base"
            >
              Autenticidad y garantía
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-8">
            {STEPS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-background text-gold-deep">
                  <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-medium">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-2">
        <div className="flex flex-col justify-between gap-8 border p-7 md:p-10">
          <div>
            <h2 className="font-serif text-2xl leading-tight md:text-3xl">
              ¿Buscás un modelo en particular?
            </h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
              Escribinos qué reloj buscás y tu presupuesto. Te respondemos personalmente y, si no
              lo tenemos, podemos conseguirlo.
            </p>
            {settings.address && (
              <p className="mt-4 flex items-start gap-2 text-base">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                {settings.address}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {instagramUsername && (
              <a
                href={instagramDmUrl(instagramUsername)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-13 items-center gap-2 rounded-sm bg-primary px-6 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90"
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
                className="inline-flex h-13 items-center gap-2 rounded-sm border px-6 text-base font-medium transition-colors hover:border-foreground"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp
              </a>
            )}
            <Link
              href="/contacto"
              className="inline-flex h-13 items-center px-2 text-base underline decoration-gold underline-offset-8 hover:text-gold-deep"
            >
              Otras formas de contacto
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-8 bg-primary p-7 text-primary-foreground md:p-10">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-gold-soft">
              También compramos
            </p>
            <h2 className="mt-3 font-serif text-2xl leading-tight md:text-3xl">
              ¿Tenés un reloj para vender?
            </h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-primary-foreground/80">
              Contanos la marca, el modelo y el estado. Lo evaluamos y te respondemos personalmente.
            </p>
          </div>
          <Link href="/vende-tu-reloj" className={`${LIGHT_BUTTON} w-fit`}>
            Vendé tu reloj
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
