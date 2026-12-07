import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, ChevronDown, Eye, Minus, ShieldCheck, Truck } from "lucide-react";
import { brandPath } from "@/lib/seo";
import { promoFor } from "@/lib/promo";
import { fetchActivePromotion } from "@/services/promotions";
import { PromoPrice, PromoPriceBlock } from "@/components/public/promo";
import { HISTORICAL_SOLD_MIN } from "@/lib/business-facts";
import { CataloguePrice } from "@/components/products/catalogue-price";
import { ProductCard } from "@/components/products/product-card";
import {
  ProductViewTracker,
  WhatsAppInquiryButton,
} from "@/components/products/inquiry-buttons";
import { VariantInquiry } from "@/components/products/variant-inquiry";
import { InquiryDialog } from "@/components/products/inquiry-dialog";
import { ProductGallery } from "@/components/public/product-gallery";
import { TrustPoints } from "@/components/public/trust-points";
import { JsonLd } from "@/components/public/json-ld";
import { RegMarks } from "@/components/public/micro";
import {
  fetchAccessories,
  fetchCompatibleAccessories,
  fetchProductBySlug,
  fetchRelatedProducts,
  fetchSoldByBrand,
} from "@/services/catalogue";
import { compatibilityLabel, readCompatibility, readPublicVariants } from "@/lib/variants";
import { getCatalogueRate, getPublicSettings } from "@/services/settings";
import { CURRENCY_DISCLAIMER, formatUsd } from "@/lib/formatting/currency";
import { buildInquiryMessage, instagramDmUrl, instagramUsernameFromUrl } from "@/lib/inquiry";
import { siteUrl } from "@/lib/site";
import { productImageUrl } from "@/lib/storage";
import {
  MOVEMENT_LABELS,
  fallbackDescription,
  productHighlights,
  wristFit,
} from "@/lib/product-highlights";
import { BUYER_FAQ } from "@/lib/faq";
import { ReviewTeaser } from "@/components/public/reviews";
import { getPublicReviews } from "@/services/reviews";

export const revalidate = 120;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) return { title: "Reloj no encontrado" };

  const title = [product.name, product.reference_number ? `ref. ${product.reference_number}` : null]
    .filter(Boolean)
    .join(" ");
  const summary = (product.public_description.trim() || (product.category === "reloj" ? fallbackDescription(product) : ""))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 130);
  const description = `${product.name} en venta en Montevideo, Uruguay: ${formatUsd(product.price_usd)}. Envíos a todo el país.${
    summary ? ` ${summary}` : ""
  }`;
  const image = productImageUrl(product.cover_image_path);

  return {
    title,
    description,
    alternates: { canonical: `/catalogo/${product.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

function Fact({ label, included }: { label: string; included: boolean }) {
  return (
    <li className="flex items-center gap-2.5 text-base">
      {included ? (
        <Check className="h-5 w-5 text-emerald-700" aria-hidden="true" />
      ) : (
        <Minus className="h-5 w-5 text-muted-foreground/60" aria-hidden="true" />
      )}
      <span className={included ? "text-foreground" : "text-muted-foreground"}>{label}</span>
    </li>
  );
}

export default async function ProductDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [product, settings, rate, reviews, promo] = await Promise.all([
    fetchProductBySlug(slug),
    getPublicSettings(),
    getCatalogueRate(),
    getPublicReviews(),
    fetchActivePromotion(),
  ]);

  if (!product) notFound();
  // Promoción vigente al generar la página (para Google); en pantalla se actualiza sola.
  const deal = promoFor(promo, product, Date.now());
  const promoProduct = { id: product.id, category: product.category, price_usd: product.price_usd };

  const isAccessory = product.category === "accesorio";
  const [related, compatibleStraps, latestAccessories, soldSameBrand] = await Promise.all([
    fetchRelatedProducts(product.brand, product.id, product.category, 4),
    isAccessory ? Promise.resolve([]) : fetchCompatibleAccessories(product.brand, 4),
    isAccessory ? Promise.resolve([]) : fetchAccessories(4),
    // Prueba social cerca del botón: ventas reales de la misma marca.
    isAccessory ? Promise.resolve([]) : fetchSoldByBrand(product.brand, 60),
  ]);
  // En la ficha de un reloj: primero las correas compatibles con su marca.
  const hasCompatibleStraps = compatibleStraps.length > 0;
  const accessories = hasCompatibleStraps ? compatibleStraps : latestAccessories;

  const variants = isAccessory ? readPublicVariants(product.variants) : [];
  const compatibility = isAccessory ? readCompatibility(product.compatibility) : [];
  // "catalogo": se muestra sin botones. "comprar" usa la consulta hasta que
  // el pago online esté activo (Etapa 5).
  const showInquiry = product.sale_mode !== "catalogo";
  const isNew = product.is_new === true;

  const images = Array.isArray(product.images)
    ? (product.images as { path: string; alt: string }[])
    : [];
  const galleryImages = images
    .map((img) => ({ url: productImageUrl(img.path), alt: img.alt || product.name }))
    .filter((img): img is { url: string; alt: string } => img.url !== null);

  const specs: Array<[string, string | null]> = isAccessory
    ? [
        ["Marca", product.brand],
        ["Modelo", product.model || null],
        ["Material", product.strap_material],
      ]
    : [
        ["Marca", product.brand],
        ["Modelo", product.model || null],
        ["Referencia", product.reference_number],
        ["Año aproximado", product.year_approx ? String(product.year_approx) : null],
        ["Movimiento", MOVEMENT_LABELS[product.movement] ?? product.movement],
        ["Material de caja", product.case_material],
        ["Correa / brazalete", product.strap_material],
        ["Condición", isNew ? "Nuevo" : null],
        ["Diámetro", product.diameter_mm ? `${product.diameter_mm} mm` : null],
        ["Resistencia al agua", product.water_resistance],
        [
          "Género",
          product.gender ? product.gender.charAt(0).toUpperCase() + product.gender.slice(1) : null,
        ],
      ];

  const base = siteUrl(settings.siteUrl);
  const productUrl = `${base}/catalogo/${product.slug}`;
  const inquiryMessage = buildInquiryMessage(
    {
      brand: product.brand,
      name: product.name,
      model: product.model,
      referenceNumber: product.reference_number,
    },
    productUrl
  );
  const instagramUsername = instagramUsernameFromUrl(settings.instagramUrl);
  const tracked = {
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    priceUsd: product.price_usd,
  };
  const inquiryDialogProps = {
    productId: product.id,
    productName: product.name,
    priceLabel: formatUsd(product.price_usd),
    priceProduct: promoProduct,
    imageUrl: galleryImages[0]?.url ?? null,
    fallbackMessage: inquiryMessage,
    instagramUsername,
    whatsappNumber: settings.whatsappNumber,
    tracked,
  };

  const lowStock =
    isAccessory && product.stock_quantity !== null && product.stock_quantity <= 2;
  const availability = isAccessory
    ? lowStock
      ? product.stock_quantity === 1
        ? "Última unidad"
        : `Últimas ${product.stock_quantity} unidades`
      : "En stock"
    : product.status === "reservado"
      ? "Reservado"
      : "Disponible";
  const looksNew = isNew || /\b(nuevo|nueva|sin uso)\b/i.test(product.condition);
  const highlights = isAccessory ? [] : productHighlights(product);
  const fit = isAccessory ? null : wristFit(product.diameter_mm);
  // Sin texto propio, una descripción hecha solo con los datos cargados.
  const description = product.public_description.trim() || (isAccessory ? "" : fallbackDescription(product));


  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url: productUrl,
    brand: { "@type": "Brand", name: product.brand },
    ...(product.model ? { model: product.model } : {}),
    ...(product.reference_number ? { mpn: product.reference_number } : {}),
    ...(description ? { description } : {}),
    ...(galleryImages.length > 0 ? { image: galleryImages.map((img) => img.url) } : {}),
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "USD",
      price: deal ? deal.price : product.price_usd,
      ...(deal ? { priceValidUntil: deal.endsAt.slice(0, 10) } : {}),
      availability:
        isAccessory || product.status === "disponible"
          ? "https://schema.org/InStock"
          : "https://schema.org/LimitedAvailability",
      itemCondition:
        isAccessory || looksNew
          ? "https://schema.org/NewCondition"
          : "https://schema.org/UsedCondition",
      seller: { "@type": "Organization", name: settings.businessName },
      // Envíos a todo Uruguay (confirmado por el negocio; costo y plazo se coordinan).
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "UY" },
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Catálogo", item: `${base}/catalogo` },
      {
        "@type": "ListItem",
        position: 2,
        name: product.brand,
        item: `${base}${brandPath(product.brand)}`,
      },
      { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
    ],
  };

  const subtitle = [
    product.model && !product.name.toLowerCase().includes(product.model.toLowerCase())
      ? product.model
      : null,
    product.reference_number ? `Ref. ${product.reference_number}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 md:pt-10 lg:pb-16">
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <ProductViewTracker product={tracked} />

      <Link
        href="/catalogo"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground lg:hidden"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Catálogo
      </Link>
      <nav className="mb-6 hidden text-sm text-muted-foreground lg:block" aria-label="Miga de pan">
        <Link href="/catalogo" className="underline-offset-4 hover:text-foreground hover:underline">
          Catálogo
        </Link>
        <span className="mx-2" aria-hidden="true">
          /
        </span>
        <Link
          href={`/catalogo?marca=${encodeURIComponent(product.brand)}`}
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          {product.brand}
        </Link>
        <span className="mx-2" aria-hidden="true">
          /
        </span>
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-14">
        <div className="min-w-0 lg:col-span-7">
          {/* Cruces de registro alrededor de la galería (micrografía). */}
          <div className="relative">
            <RegMarks offset="-10px" />
            <ProductGallery images={galleryImages} productName={product.name} />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
              {product.brand}
            </p>
            <h1 className="mt-2 font-serif text-[2.6rem] leading-[1.02] md:text-6xl">{product.name}</h1>
            {subtitle && <p className="mt-3 font-mono text-xs uppercase tracking-[0.1em] text-muted-foreground">{subtitle}</p>}
            {highlights.length > 0 && (
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.1em] text-muted-foreground" aria-label="Lo principal">
                {highlights.map((item, i) => (
                  <span key={item}>
                    {i > 0 && <span aria-hidden="true"> · </span>}
                    <span className={item.startsWith("Vintage") || item === "Caja y papeles" ? "text-gold-deep" : undefined}>
                      {item}
                    </span>
                  </span>
                ))}
              </p>
            )}

            <div className="mt-5">
              <PromoPriceBlock
                product={promoProduct}
                catalogueRate={settings.showUyuConversion ? rate : null}
                showUyu={settings.showUyuConversion}
              >
                <CataloguePrice
                  priceUsd={product.price_usd}
                  catalogueRate={settings.showUyuConversion ? rate : null}
                  size="lg"
                  className="tabular"
                />
              </PromoPriceBlock>
              <p className="mt-1.5 flex items-center gap-2 text-base">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    availability === "Reservado" ? "inline-block bg-amber-500" : "live-dot bg-emerald-600"
                  }`}
                  aria-hidden="true"
                />
                {availability}
                {!isAccessory && availability === "Disponible" && (
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-gold-deep">· Pieza única</span>
                )}
              </p>
            </div>

            {variants.length > 0 && (
              <div className="mt-7">
                <VariantInquiry
                  variants={variants}
                  product={{
                    brand: product.brand,
                    name: product.name,
                    model: product.model,
                    referenceNumber: product.reference_number,
                  }}
                  tracked={tracked}
                  productUrl={productUrl}
                  instagramUsername={instagramUsername}
                  whatsappNumber={settings.whatsappNumber}
                  basePriceUsd={product.price_usd}
                  showButtons={showInquiry}
                />
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3">
              {showInquiry && variants.length === 0 && (
                <InquiryDialog
                  {...inquiryDialogProps}
                  label={isAccessory ? "Consultar" : "Quiero este reloj"}
                  className="min-h-14 text-lg"
                />
              )}
              {showInquiry && variants.length === 0 && settings.whatsappNumber && (
                <WhatsAppInquiryButton
                  phoneNumber={settings.whatsappNumber}
                  message={inquiryMessage}
                  product={tracked}
                />
              )}
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Eye className="h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                  Lo ves en persona antes de decidir, sin compromiso.
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                  Autenticidad verificada y garantía por escrito.
                </li>
                <li className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                  Envíos a todo el país.
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-gold-deep" aria-hidden="true" />
                  Más de {HISTORICAL_SOLD_MIN} relojes vendidos.
                </li>
              </ul>
              {soldSameBrand.length > 0 && (
                <Link
                  href={brandPath(product.brand)}
                  className="group/sold flex items-center gap-3 border-y py-3"
                >
                  <span className="flex -space-x-2">
                    {soldSameBrand.slice(0, 4).map((item) => {
                      const img = productImageUrl(item.cover_image_path);
                      return img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={item.id}
                          src={img}
                          alt=""
                          loading="lazy"
                          className="h-10 w-10 rounded-full border-2 border-background bg-muted object-cover grayscale"
                        />
                      ) : null;
                    })}
                  </span>
                  <span className="text-sm">
                    <span className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-muted-foreground">Archivo</span>
                    <br />
                    {soldSameBrand.length === 1
                      ? `Ya vendimos otro ${product.brand}`
                      : `Ya vendimos ${soldSameBrand.length} relojes ${product.brand}`}
                    <span className="ml-1 inline-block transition-transform group-hover/sold:translate-x-0.5" aria-hidden="true">→</span>
                  </span>
                </Link>
              )}
              <p className="text-sm text-muted-foreground">
                {showInquiry && variants.length === 0
                  ? "Dejás tu nombre y tu WhatsApp, y te escribimos nosotros."
                  : "Te atendemos personalmente."}{" "}
                {instagramUsername ? (
                  <a
                    href={instagramDmUrl(instagramUsername, inquiryMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-foreground"
                  >
                    ¿Preferís Instagram?
                  </a>
                ) : (
                  <Link href="/contacto" className="underline underline-offset-4 hover:text-foreground">
                    Otras formas de contacto
                  </Link>
                )}
              </p>
            </div>

            <ReviewTeaser data={reviews} className="mt-7" />

            {/* En el celular la descripción va antes que el resto (en compu, abajo). */}
            {description && (
              <section className="mt-8 border-t pt-6 lg:hidden">
                <h2 className="font-serif text-3xl">Descripción</h2>
                <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </section>
            )}

            {!isAccessory && (
              <div className="mt-8 border-t pt-6">
                <h2 className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
                  Estado y qué incluye
                </h2>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Fact
                    label={product.includes_box ? "Caja original" : "Sin caja"}
                    included={product.includes_box}
                  />
                  <Fact
                    label={product.includes_documentation ? "Papeles" : "Sin papeles"}
                    included={product.includes_documentation}
                  />
                </ul>
                {product.includes_accessories && (
                  <p className="mt-3 text-base text-muted-foreground">
                    <span className="text-foreground">También incluye: </span>
                    {product.includes_accessories}
                  </p>
                )}
                {product.condition && (
                  <p className="mt-4 text-base leading-relaxed">
                    <span className="font-medium">Estado: </span>
                    <span className="text-muted-foreground">{product.condition}</span>
                  </p>
                )}
                {fit && (
                  <p className="mt-3 text-base leading-relaxed">
                    <span className="font-medium">En la muñeca ({product.diameter_mm} mm): </span>
                    <span className="text-muted-foreground">
                      {fit} Si querés, te lo probás en Carrasco.
                    </span>
                  </p>
                )}
              </div>
            )}

            {compatibility.length > 0 && (
              <div className="mt-8 border-t pt-6">
                <h2 className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
                  Compatible con
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {compatibility.map((item) => (
                    <li
                      key={`${item.brand}-${item.model ?? ""}`}
                      className="rounded-md border px-3 py-1.5 text-base"
                    >
                      {compatibilityLabel(item)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {isAccessory ? (
              <TrustPoints variant="stack" kind="accesorio" className="mt-8 border-t pt-6" />
            ) : (
              <section className="mt-8 border-t pt-6" aria-labelledby="tranquilidad-titulo">
                <h2
                  id="tranquilidad-titulo"
                  className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground"
                >
                  Comprá con tranquilidad
                </h2>
                <div className="mt-3 divide-y border-y">
                  {BUYER_FAQ.slice(0, 4).map((item) => (
                    <details key={item.q} className="group py-1">
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-base font-medium [&::-webkit-details-marker]:hidden">
                        {item.q}
                        <ChevronDown
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <p className="pb-4 text-base leading-relaxed text-muted-foreground">{item.a}</p>
                    </details>
                  ))}
                </div>
                <Link
                  href="/autenticidad-y-garantia"
                  className="mt-4 inline-block text-sm underline decoration-gold underline-offset-4 hover:text-gold-deep"
                >
                  Cómo verificamos y garantizamos cada reloj
                </Link>
              </section>
            )}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-12 border-t pt-8 lg:mt-14 lg:grid-cols-12 lg:gap-14 lg:pt-12">
        {description && (
          <section className="hidden lg:col-span-7 lg:block">
            <h2 className="font-serif text-3xl">Descripción</h2>
            <p className="mt-4 max-w-prose whitespace-pre-line text-base leading-relaxed text-muted-foreground">
              {description}
            </p>
          </section>
        )}

        <section className={description ? "lg:col-span-5" : "lg:col-span-7"}>
          <h2 className="font-serif text-3xl">Especificaciones</h2>
          <dl className="mt-4">
            {specs
              .filter(([, value]) => value)
              .map(([label, value], i) => (
                <div key={label} className="flex items-baseline justify-between gap-6 border-b py-3 text-base">
                  <dt className="flex items-baseline gap-3 text-muted-foreground">
                    <span aria-hidden="true" className="tabular font-mono text-[0.65rem] text-muted-foreground/70">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {label}
                  </dt>
                  <dd className="tabular text-right font-medium">{value}</dd>
                </div>
              ))}
          </dl>
        </section>
      </div>

      {settings.showUyuConversion && rate !== null && (
        <p className="mt-10 text-sm text-muted-foreground">{CURRENCY_DISCLAIMER}</p>
      )}

      {accessories.length > 0 && (
        <section className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-2xl md:text-3xl">
              {hasCompatibleStraps ? `Correas para tu ${product.brand}` : "Correas y accesorios"}
            </h2>
            <Link
              href={
                hasCompatibleStraps
                  ? `/catalogo?tipo=accesorio&para=${encodeURIComponent(product.brand)}`
                  : "/catalogo?tipo=accesorio"
              }
              className="text-base underline decoration-gold underline-offset-4 hover:text-gold-deep"
            >
              Ver todos
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-8">
            {accessories.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                catalogueRate={rate}
                showUyu={settings.showUyuConversion}
              />
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="relative isolate mt-20 py-2">
          <div
            aria-hidden="true"
            className="guilloche pointer-events-none absolute -inset-x-[50vw] -inset-y-10 -z-10 [mask-image:linear-gradient(to_bottom,transparent,black_15%,black_85%,transparent)]"
          />
          <h2 className="font-serif text-3xl md:text-5xl">También te puede interesar</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-8">
            {related.map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                catalogueRate={rate}
                showUyu={settings.showUyuConversion}
              />
            ))}
          </div>
        </section>
      )}

      {/* Barra fija en el celular: el botón de consulta siempre a mano. */}
      {showInquiry && variants.length === 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/60 bg-background/80 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur-xl backdrop-saturate-150 lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            {galleryImages[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={galleryImages[0].url} alt="" className="h-12 w-10 shrink-0 rounded-sm bg-muted object-cover" />
            )}
            <div className="min-w-0 shrink-0">
              <p className="max-w-[9rem] truncate text-xs text-muted-foreground">{product.name}</p>
              <PromoPrice product={promoProduct} catalogueRate={null} showUyu={false} size="md" className="leading-tight" />
            </div>
            <div className="flex-1">
              <InquiryDialog {...inquiryDialogProps} label={isAccessory ? "Consultar" : "Lo quiero"} />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
