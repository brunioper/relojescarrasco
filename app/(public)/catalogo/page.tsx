import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { ProductCard } from "@/components/products/product-card";
import { CatalogueFilters } from "@/components/public/catalogue-filters";
import { TrustPoints } from "@/components/public/trust-points";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { fetchCataloguePage, fetchCatalogueFacets, fetchSoldProducts, CATALOGUE_PAGE_SIZE } from "@/services/catalogue";
import { productImageUrl } from "@/lib/storage";
import { getCatalogueRate, getPublicSettings } from "@/services/settings";
import { parseCatalogueParams } from "@/lib/catalogue-params";
import { CURRENCY_DISCLAIMER } from "@/lib/formatting/currency";
import { brandDescription, brandPath, brandTitle } from "@/lib/seo";
import { isPromoRunning } from "@/lib/promo";
import { fetchActivePromotion } from "@/services/promotions";
import { Countdown } from "@/components/public/promo";

export const revalidate = 120;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const filters = parseCatalogueParams(await searchParams);

  if (filters.category === "accesorio") {
    return {
      title: "Correas y accesorios para relojes",
      description:
        "Correas, hebillas y accesorios para relojes en Relojes Carrasco, Montevideo. Stock disponible y precios en dólares.",
      alternates: { canonical: "/catalogo?tipo=accesorio" },
    };
  }

  const brand = filters.brand;
  return {
    title: brand ? brandTitle(brand) : "Catálogo de relojes en Uruguay: usados, vintage y nuevos",
    description: brand
      ? brandDescription(brand, 0)
      : "Todos los relojes disponibles en Montevideo: Omega, Rolex, TAG Heuer, Seiko y más. Originales, revisados uno por uno y con garantía por escrito. Envíos a todo el país.",
    // Con marca, la página que cuenta para Google es /relojes/<marca>.
    alternates: {
      canonical: brand ? brandPath(brand) : "/catalogo",
    },
  };
}

export default async function CataloguePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = parseCatalogueParams(params);

  const [settings, rate, facets, result, sold, promo] = await Promise.all([
    getPublicSettings(),
    getCatalogueRate(),
    fetchCatalogueFacets(),
    fetchCataloguePage(filters),
    filters.category === "accesorio" ? Promise.resolve([]) : fetchSoldProducts(8),
    fetchActivePromotion(),
  ]);
  const renderedAt = Date.now();

  const buildPageHref = (page: number) => {
    const url = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === "string" && value !== "") url.set(key, value);
    }
    url.set("pagina", String(page));
    return `/catalogo?${url.toString()}`;
  };

  const heading =
    filters.category === "accesorio"
      ? "Correas y accesorios"
      : filters.brand
        ? `Relojes ${filters.brand}`
        : "Catálogo";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-6 md:pt-14">
      <header className="mb-5 max-w-2xl md:mb-10">
        <p className="hidden font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground md:block">
          Relojes Carrasco · Montevideo
        </p>
        <h1 className="font-serif text-[2.6rem] leading-[1] md:mt-3 md:text-7xl">{heading}</h1>
        {settings.catalogueIntro && (
          <p className="mt-2 hidden text-base leading-relaxed text-muted-foreground sm:block md:mt-4">
            {settings.catalogueIntro}
          </p>
        )}
      </header>

      <CatalogueFilters
        brands={facets.brands}
        materials={facets.materials}
        showCategoryTabs={facets.hasAccessories}
        strapWidths={facets.strapWidths}
        compatibleBrands={facets.compatibleBrands}
        showCondition={facets.hasNewWatches}
      />

      {result.products.length === 0 ? (
        <div className="flex flex-col items-center gap-5 rounded-sm border border-dashed px-4 py-20 text-center">
          <SearchX className="h-10 w-10 text-muted-foreground/50" strokeWidth={1.5} />
          <div>
            <p className="text-lg font-medium">No encontramos productos con esos filtros</p>
            <p className="mt-2 text-base text-muted-foreground">
              Probá quitar algún filtro o ver el catálogo completo.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/catalogo">Ver todo el catálogo</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/contacto">Escribinos</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          {promo && isPromoRunning(promo, renderedAt) && filters.category !== "accesorio" && (
            <div className="mb-6 flex flex-col gap-3 border border-gold/50 bg-gradient-to-r from-gold/10 to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-base">
                <span className="shine mr-2 bg-foreground px-2 py-0.5 font-mono text-xs text-gold">−{promo.percentOff}%</span>
                <span className="font-medium">{promo.name}</span>
                <span className="text-muted-foreground">
                  {" "}· {promo.appliesToAllWatches ? "en todos los relojes" : "en relojes seleccionados"} · termina en{" "}
                </span>
                <Countdown to={promo.endsAt} className="font-mono text-sm" />
              </p>
              <Link
                href={filters.promo ? "/catalogo" : "/catalogo?promo=1"}
                className="shrink-0 font-mono text-xs uppercase tracking-[0.14em] underline underline-offset-4"
              >
                {filters.promo ? "Ver todos los relojes" : "Ver solo la promoción"}
              </Link>
            </div>
          )}
          <p className="mb-4 text-sm text-muted-foreground md:mb-6" aria-live="polite">
            {result.total} {result.total === 1 ? "producto" : "productos"}
          </p>
          <div className="relative isolate">
            {/* Guilloché "Clous de Paris" muy tenue detrás de la grilla. */}
            <div
              aria-hidden="true"
              className="guilloche pointer-events-none absolute -inset-x-[50vw] -inset-y-10 -z-10 [mask-image:linear-gradient(to_bottom,transparent,black_8%,black_92%,transparent)]"
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-8 md:gap-y-16 xl:grid-cols-4">
              {result.products.map((product, i) => (
                <div key={product.id} className="reveal">
                  <ProductCard
                    product={product}
                    catalogueRate={rate}
                    showUyu={settings.showUyuConversion}
                    priority={i < 4}
                    index={(result.page - 1) * CATALOGUE_PAGE_SIZE + i + 1}
                  />
                </div>
              ))}
            </div>
          </div>

          {result.pageCount > 1 && (
            <nav className="mt-14 flex items-center justify-center gap-3" aria-label="Paginación">
              {result.page > 1 && (
                <Button asChild variant="outline" size="lg">
                  <Link href={buildPageHref(result.page - 1)}>← Anterior</Link>
                </Button>
              )}
              <span className="px-3 text-base text-muted-foreground">
                Página {result.page} de {result.pageCount}
              </span>
              {result.page < result.pageCount && (
                <Button asChild variant="outline" size="lg">
                  <Link href={buildPageHref(result.page + 1)}>Siguiente →</Link>
                </Button>
              )}
            </nav>
          )}
        </>
      )}

      {sold.length >= 3 && (
        <section className="mt-20 border-t pt-12" aria-labelledby="vendidos-titulo">
          <h2 id="vendidos-titulo" className="font-serif text-2xl">
            Vendidos recientemente
          </h2>
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">
            Algunas de las piezas que pasaron por nuestras manos.
          </p>
          <ul className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-4 md:gap-5 lg:grid-cols-8">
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
                        sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 12vw"
                        className="object-cover grayscale-[35%]"
                      />
                    )}
                    <span className="absolute left-2 top-2 rounded-sm bg-background/95 px-2 py-0.5 text-xs font-medium uppercase tracking-wider">
                      Vendido
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-snug text-muted-foreground">{item.name}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <TrustPoints className="mt-20 border-t pt-12" />

      {settings.showUyuConversion && rate !== null && (
        <p className="mt-10 text-sm text-muted-foreground">{CURRENCY_DISCLAIMER}</p>
      )}
    </div>
  );
}
