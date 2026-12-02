import type { Metadata } from "next";
import { HOME_DESCRIPTION, HOME_TITLE, brandPath } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Instagram, MessageCircle } from "lucide-react";
import { CataloguePrice } from "@/components/products/catalogue-price";
import { ProductCard } from "@/components/products/product-card";
import { ReviewStars, ReviewsSection } from "@/components/public/reviews";
import { RegMarks } from "@/components/public/micro";
import { MovementBackdrop } from "@/components/public/movement";
import { CountUp } from "@/components/public/count-up";
import { LiveClock } from "@/components/public/live-clock";
import { ScrollDial } from "@/components/public/scroll-dial";
import { CertificateIcon, DialIcon, GearIcon, LoupeIcon, ViewIcon } from "@/components/public/watch-icons";
import { formatRating, reviewsSummary } from "@/lib/reviews";
import { getPublicReviews } from "@/services/reviews";
import {
  fetchCatalogueFacets,
  fetchHeroProduct,
  fetchLatestProducts,
  fetchSoldCount,
  fetchSoldProducts,
} from "@/services/catalogue";
import { getCatalogueRate, getPublicSettings } from "@/services/settings";
import { instagramDmUrl, instagramUsernameFromUrl } from "@/lib/inquiry";
import { productImageUrl } from "@/lib/storage";
import { MOVEMENT_LABELS, productHighlights } from "@/lib/product-highlights";
import { soldToShow } from "@/lib/business-facts";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: HOME_TITLE, description: HOME_DESCRIPTION },
};

/** Las promesas del negocio (confirmadas por el dueño), como índices de una esfera. */
const PROMISES = [
  { n: "01", icon: LoupeIcon, title: "Autenticidad verificada", short: "Originales", text: "Referencia y número de serie" },
  { n: "02", icon: CertificateIcon, title: "Garantía por escrito", short: "Garantía", text: "Revisado y en funcionamiento" },
  { n: "03", icon: ViewIcon, title: "Lo ves antes de decidir", short: "Lo ves antes", text: "En persona, en Carrasco" },
] as const;

const PRIMARY_BUTTON =
  "group/btn inline-flex h-13 items-center justify-center gap-3 bg-primary px-8 text-[0.95rem] font-medium tracking-wide text-primary-foreground transition-colors hover:bg-primary/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const TEXT_LINK =
  "inline-flex items-center gap-1.5 underline decoration-gold decoration-1 underline-offset-[6px] transition-colors hover:decoration-foreground";

/** "(01)  Colección" — rótulo de sección en mono, como un índice. */
function SectionLabel({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
      <span className="text-foreground">({n})</span>
      <span className="ml-3">{children}</span>
    </p>
  );
}

export default async function HomePage() {
  const [settings, rate, facets, hero, latest, reviews, sold, soldCount] = await Promise.all([
    getPublicSettings(),
    getCatalogueRate(),
    fetchCatalogueFacets(),
    fetchHeroProduct(),
    fetchLatestProducts(9),
    getPublicReviews(),
    fetchSoldProducts(6),
    fetchSoldCount(),
  ]);

  const watches = latest.filter((p) => p.category === "reloj");
  const heroImage = hero ? productImageUrl(hero.cover_image_path) : null;
  // En el celular el destacado no se muestra arriba: va primero en la grilla.
  const available = [
    ...(hero && hero.category === "reloj" ? [hero] : []),
    ...watches.filter((p) => p.id !== hero?.id),
  ].slice(0, 8);

  const instagramUsername = instagramUsernameFromUrl(settings.instagramUrl);
  const heroHighlights = hero ? productHighlights(hero).slice(0, 3) : [];
  const rating = reviewsSummary(reviews.items);
  const seeAll = facets.watchCount > 1 ? "Ver todos los relojes" : "Ver el catálogo";
  const brands = facets.brands.slice(0, 14);

  return (
    <>
      {/* ── Encabezado editorial ───────────────────────────────────── */}
      <section className="mx-auto max-w-7xl overflow-x-clip px-4 sm:px-6">
        <div className="rise flex items-center justify-between gap-4 whitespace-nowrap border-b py-3 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground sm:text-[0.7rem] sm:tracking-[0.2em]">
          <span className="inline-flex items-center gap-3">
            <span>
              <span className="hidden sm:inline">Carrasco · </span>Montevideo
            </span>
            <LiveClock className="inline-flex items-center gap-1.5 text-foreground/80" />
          </span>
          <span className="hidden tabular md:inline">34°53′ S — 56°03′ O</span>
          {facets.watchCount > 0 && (
            <span className="tabular">
              {facets.watchCount} {facets.watchCount === 1 ? "reloj disponible" : "relojes disponibles"}
            </span>
          )}
        </div>

        {/* Celular primero: título → reloj destacado → botón (todo en la primera pantalla).
            En compu: texto a la izquierda y el destacado a la derecha. */}
        <div className="relative isolate grid gap-5 pb-8 pt-5 md:pb-16 md:pt-14 lg:grid-cols-12 lg:grid-rows-[auto_auto] lg:gap-x-12 lg:gap-y-0">
          {/* Movimiento mecánico en gris claro, animado: se ve sin hacer scroll. */}
          <MovementBackdrop className="absolute -right-16 -top-10 -z-10 w-[22rem] text-foreground/[0.17] sm:-right-24 sm:w-[38rem] lg:-left-20 lg:right-auto lg:top-1/2 lg:w-[44rem] lg:-translate-y-1/2 lg:text-foreground/[0.24] xl:-left-16" />

          <h1 className="rise rise-1 relative font-serif text-[2.5rem] leading-[0.98] sm:text-6xl lg:col-span-7 lg:row-start-1 lg:self-end lg:text-[3.9rem] xl:text-[4.3rem]">
            Relojes originales,
            <br />
            <span className="text-muted-foreground">revisados uno{"\u00a0"}por{"\u00a0"}uno.</span>
          </h1>

          {hero && heroImage && (
            <>
              {/* Celular: composición de ficha técnica (datos a la izquierda, foto a la derecha). */}
              <Link
                href={`/catalogo/${hero.slug}`}
                className="rise rise-2 group relative grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 focus-visible:outline-none lg:hidden"
              >
                <div className="flex min-w-0 flex-col border-t border-foreground pt-2">
                  <p className="flex justify-between font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
                    <span>Fig. 01</span>
                    <span>Destacado</span>
                  </p>
                  <p className="mt-3 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">{hero.brand}</p>
                  <p className="mt-1 text-[1.05rem] font-medium leading-[1.15] tracking-[-0.02em]">{hero.name}</p>
                  <dl className="mt-3 space-y-1 font-mono text-[0.6rem] uppercase tracking-[0.08em]">
                    {[
                      ["Año", hero.year_approx ? String(hero.year_approx) : null],
                      ["Caja", hero.diameter_mm ? `${hero.diameter_mm} mm` : null],
                      ["Mov.", hero.movement && hero.movement !== "otro" ? (MOVEMENT_LABELS[hero.movement] ?? null) : null],
                    ]
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 border-b border-dashed border-foreground/15 pb-1">
                          <dt className="text-muted-foreground">{k}</dt>
                          <dd className="truncate text-foreground">{v}</dd>
                        </div>
                      ))}
                  </dl>
                  <div className="mt-auto pt-3">
                    <p className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">Precio</p>
                    <CataloguePrice priceUsd={hero.price_usd} catalogueRate={rate} showUyu={false} size="md" className="tabular" />
                    <p className="mt-1 inline-flex items-center gap-1 text-xs underline decoration-gold underline-offset-4">
                      Ver reloj <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </p>
                  </div>
                </div>
                <div className="relative">
                  <RegMarks offset="-8px" />
                  <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                    <Image
                      src={heroImage}
                      alt={hero.cover_image_alt ?? hero.name}
                      fill
                      priority
                      sizes="60vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              </Link>

              {/* Compu: el destacado grande a la derecha. */}
              <Link
                href={`/catalogo/${hero.slug}`}
                className="rise rise-2 group relative hidden focus-visible:outline-none lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:block lg:self-center"
              >
                <div className="relative">
                  <RegMarks />
                  <div className="relative aspect-[4/5] overflow-hidden bg-muted">
                    <div className="scroll-drift absolute inset-[-6%]">
                      <Image
                        src={heroImage}
                        alt={hero.cover_image_alt ?? hero.name}
                        fill
                        sizes="40vw"
                        className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-start justify-between gap-6 border-t pt-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground">
                      Fig. 01 — Destacado · {hero.brand}
                    </p>
                    <p className="mt-1 font-serif text-2xl leading-tight">{hero.name}</p>
                    {heroHighlights.length > 0 && (
                      <p className="mt-1 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-muted-foreground">
                        {heroHighlights.join(" · ")}
                      </p>
                    )}
                  </div>
                  <CataloguePrice priceUsd={hero.price_usd} catalogueRate={rate} showUyu={false} size="md" className="tabular shrink-0" />
                </div>
              </Link>
            </>
          )}

          <div className="rise rise-3 relative flex max-w-md flex-col lg:col-span-7 lg:row-start-2 lg:mt-10 lg:self-start">
            <p className="order-2 mt-4 text-[0.95rem] leading-relaxed text-muted-foreground sm:text-base lg:order-none lg:mt-0 lg:text-lg">
              Nuevos, usados y vintage, con garantía. Los ves en persona en Carrasco o te los enviamos a todo el país.
            </p>
            <div className="order-1 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8 lg:order-none lg:mt-7">
              <Link href="/catalogo" className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>
                {seeAll}
                <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" aria-hidden="true" />
              </Link>
              <span className="hidden sm:inline-flex">
                <Link href="/vende-tu-reloj" className={`${TEXT_LINK} text-[0.95rem]`}>
                  Vender tu reloj
                </Link>
              </span>
            </div>
            {rating.average !== null && (
              <a
                href="#resenas"
                className="order-3 mt-4 inline-flex items-center gap-2 text-sm underline-offset-4 hover:underline lg:mt-6"
              >
                <ReviewStars rating={rating.average} />
                <span className="tabular font-medium">{formatRating(rating.average)}</span>
                <span className="text-muted-foreground">· {rating.count} reseñas de clientes</span>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ── Promesas, como índices ─────────────────────────────────── */}
      <section aria-label="Por qué comprar acá" className="border-y">
        <ul className="mx-auto grid max-w-7xl grid-cols-3 divide-x sm:px-6">
          {PROMISES.map(({ n, icon: Icon, title, short, text }) => (
            <li key={n} className="px-3 py-4 sm:px-6 sm:py-6">
              <p className="flex items-center justify-between font-mono text-[0.65rem] tracking-[0.2em] text-muted-foreground">
                <span>{n}</span>
                <Icon className="h-5 w-5 text-foreground/70 sm:h-6 sm:w-6" />
              </p>
              <p className="mt-1 text-sm font-medium sm:text-base">
                <span className="sm:hidden">{short}</span>
                <span className="hidden sm:inline">{title}</span>
              </p>
              <p className="mt-0.5 hidden text-sm text-muted-foreground sm:block">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Disponibles ────────────────────────────────────────────── */}
      {available.length > 0 && (
        <section className="relative isolate pb-16 pt-12 md:pb-28 md:pt-20">
          <div
            aria-hidden="true"
            className="guilloche pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)]"
          />
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionLabel n="01">Colección</SectionLabel>
            <div className="mt-4 flex items-end justify-between gap-4">
              <h2 className="font-serif text-4xl leading-none md:text-6xl">Disponibles ahora</h2>
              <Link href="/catalogo" className={`${TEXT_LINK} shrink-0 text-sm md:text-base`}>
                Ver todos
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {brands.length > 1 && (
            <nav aria-label="Marcas en el catálogo" className="mt-8 overflow-hidden border-y py-4 md:mt-10">
              <ul className="marquee flex w-max gap-10 font-serif text-2xl md:gap-14 md:text-3xl">
                {[...brands, ...brands].map((brand, i) => (
                  <li key={`${brand}-${i}`} aria-hidden={i >= brands.length ? true : undefined}>
                    <Link
                      href={brandPath(brand)}
                      tabIndex={i >= brands.length ? -1 : undefined}
                      className="whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {brand}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="mx-auto mt-10 grid max-w-7xl grid-cols-2 gap-x-4 gap-y-12 px-4 sm:px-6 md:mt-14 md:gap-x-8 md:gap-y-16 lg:grid-cols-4">
            {available.map((product, i) => (
              <div key={product.id} className="reveal">
                <ProductCard
                  product={product}
                  catalogueRate={rate}
                  showUyu={settings.showUyuConversion}
                  priority={i < 2}
                  index={i + 1}
                />
              </div>
            ))}
          </div>

          <div className="mx-auto mt-14 flex max-w-7xl justify-center px-4 sm:px-6">
            <Link href="/catalogo" className={`${PRIMARY_BUTTON} w-full sm:w-auto`}>
              {seeAll}
              <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* ── Volumen y originalidad: datos reales y esfera que gira con el scroll ── */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <ScrollDial className="absolute -right-44 top-40 h-[26rem] w-[26rem] text-primary-foreground/[0.09] sm:text-primary-foreground/[0.13] sm:-right-32 sm:top-24 sm:h-[34rem] sm:w-[34rem] lg:-right-40 lg:top-1/2 lg:h-[44rem] lg:w-[44rem] lg:-translate-y-1/2 xl:-right-24" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-32">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-primary-foreground/60">
            <span className="text-primary-foreground">(02)</span>
            <span className="ml-3">Cómo trabajamos</span>
          </p>
          <h2 className="reveal mt-8 max-w-5xl font-serif text-[2.2rem] leading-[1.02] md:text-5xl lg:text-[4.1rem]">
            Detrás de cada reloj hay una decisión importante.
            <br />
            <span className="text-primary-foreground/55">Nos ocupamos de que la tomes tranquilo.</span>
          </h2>

          <dl className="mt-10 grid max-w-4xl grid-cols-3 gap-x-4 border-t border-primary-foreground/15 pt-6 sm:mt-14 sm:gap-x-6 sm:pt-8">
              <div>
                <dt className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-primary-foreground/60 sm:text-[0.7rem] sm:tracking-[0.2em]">Vendidos</dt>
                <dd className="mt-2 font-serif text-[2.1rem] leading-none tabular sm:text-5xl md:text-6xl">
                  <CountUp value={soldToShow(soldCount)} suffix="+" />
                </dd>
              </div>
            {facets.watchCount > 0 && (
              <div>
                <dt className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-primary-foreground/60 sm:text-[0.7rem] sm:tracking-[0.2em]">
                  Disponibles<span className="hidden sm:inline"> hoy</span>
                </dt>
                <dd className="mt-2 font-serif text-[2.1rem] leading-none tabular sm:text-5xl md:text-6xl">
                  <CountUp value={facets.watchCount} />
                </dd>
              </div>
            )}
            <div>
              <dt className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-primary-foreground/60 sm:text-[0.7rem] sm:tracking-[0.2em]">Verificados</dt>
              {/* En champagne: se distingue del "100+" de vendidos. */}
              <dd className="mt-2 font-serif text-[2.1rem] leading-none text-gold tabular sm:text-5xl md:text-6xl">
                <CountUp value={100} suffix="%" />
              </dd>
            </div>
          </dl>

          <div className="mt-16 grid max-w-5xl gap-10 md:grid-cols-3 md:gap-12">
            {[
              { icon: LoupeIcon, title: "Verificación", text: "Revisamos referencia y número de serie, y que caja, esfera, movimiento y brazalete correspondan al modelo.", spin: false },
              { icon: GearIcon, title: "Funcionamiento", text: "Evaluamos el estado estético y mecánico. Cuando hace falta, el reloj pasa por service con relojeros de confianza.", spin: true },
              { icon: DialIcon, title: "Criterio", text: "Lo que no cumple nuestro estándar, no se publica. Fotos reales y el estado descripto tal cual es.", spin: false },
            ].map(({ icon: Icon, title, text, spin }) => (
              <div key={title} className="reveal">
                <Icon className={`h-9 w-9 text-primary-foreground/85 ${spin ? "animate-[spin_14s_linear_infinite] motion-reduce:animate-none" : ""}`} />
                <p className="mt-5 font-mono text-[0.7rem] uppercase tracking-[0.2em] text-primary-foreground/60">{title}</p>
                <p className="mt-2 text-base leading-relaxed text-primary-foreground/85">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 flex flex-wrap gap-x-10 gap-y-3 text-[0.95rem]">
            <Link href="/autenticidad-y-garantia" className="inline-flex items-center gap-1.5 underline decoration-primary-foreground/40 underline-offset-[6px] hover:decoration-primary-foreground">
              Autenticidad y garantía
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/sobre-nosotros" className="inline-flex items-center gap-1.5 underline decoration-primary-foreground/40 underline-offset-[6px] hover:decoration-primary-foreground">
              Quiénes somos
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <ReviewsSection data={reviews} />

      {/* ── Archivo: vendidos ──────────────────────────────────────── */}
      {sold.length >= 3 && (
        <section aria-labelledby="vendidos-titulo" className="border-t">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
            <SectionLabel n="04">Archivo</SectionLabel>
            <h2 id="vendidos-titulo" className="mt-4 font-serif text-4xl leading-none md:text-5xl">
              Vendidos recientemente
            </h2>
            <ul className="mt-10 grid grid-cols-3 gap-3 sm:grid-cols-6 md:gap-5">
              {sold.map((item) => {
                const url = productImageUrl(item.cover_image_path);
                return (
                  <li key={item.id} className="reveal">
                    <div className="relative aspect-square overflow-hidden bg-muted">
                      {url && (
                        <Image
                          src={url}
                          alt={`${item.name} (vendido)`}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 33vw, 16vw"
                          className="object-cover opacity-75 grayscale"
                        />
                      )}
                    </div>
                    <p className="mt-2 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
                      Vendido
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-snug sm:text-sm">{item.name}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {/* ── Cierre: contacto y venta ───────────────────────────────── */}
      <section className="border-t">
        <div className="mx-auto grid max-w-7xl md:grid-cols-2">
          <div className="border-b px-4 py-14 sm:px-6 md:border-b-0 md:border-r md:py-20 md:pr-16">
            <SectionLabel n="05">Consultas</SectionLabel>
            <h2 className="mt-4 font-serif text-4xl leading-none md:text-5xl">¿Tenés una consulta?</h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
              Escribinos por Instagram y te respondemos personalmente.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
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
          <div className="px-4 py-14 sm:px-6 md:py-20 md:pl-16">
            <SectionLabel n="06">Compramos</SectionLabel>
            <h2 className="mt-4 font-serif text-4xl leading-none md:text-5xl">¿Querés vender tu reloj?</h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
              Contanos la marca, el modelo y el estado. Lo evaluamos y te respondemos personalmente.
            </p>
            <Link href="/vende-tu-reloj" className={`${TEXT_LINK} mt-8 text-[0.95rem]`}>
              Vender tu reloj
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
