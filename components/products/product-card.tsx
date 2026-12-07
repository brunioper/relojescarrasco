import Image from "next/image";
import Link from "next/link";
import { Watch } from "lucide-react";
import { PromoBadge, PromoPrice } from "@/components/public/promo";
import { productImageUrl } from "@/lib/storage";
import type { CatalogueCard } from "@/services/catalogue";
import { cardDetails, isNewArrival, isVintage } from "@/lib/product-highlights";

/** Tarjeta de producto del catálogo público. */
export function ProductCard({
  product,
  catalogueRate,
  showUyu,
  priority = false,
  index,
}: {
  product: CatalogueCard;
  catalogueRate: number | null;
  showUyu: boolean;
  priority?: boolean;
  /** Número de orden en la grilla (micrografía: "01", "02"…). */
  index?: number;
}) {
  const imageUrl = productImageUrl(product.cover_image_path);
  // Segunda foto: aparece al pasar el mouse (compu), como en las tiendas de lujo.
  const gallery = Array.isArray(product.images) ? (product.images as { path?: string }[]) : [];
  const secondPath = gallery.map((img) => img?.path).find((path) => path && path !== product.cover_image_path);
  const secondUrl = secondPath ? productImageUrl(secondPath) : null;
  const fresh = isNewArrival(product.published_at);
  const title = `${product.brand} ${product.model}`.trim();
  const isAccessory = product.category === "accesorio";
  const details = isAccessory ? "" : cardDetails(product);
  const lowStock =
    isAccessory && product.stock_quantity !== null && product.stock_quantity <= 2;
  // Una sola etiqueta sobre la foto, por prioridad.
  const badge =
    !isAccessory && product.status === "reservado"
      ? "Reservado"
      : lowStock
        ? product.stock_quantity === 1
          ? "Última unidad"
          : `Últimas ${product.stock_quantity}`
        : fresh
          ? "Nuevo ingreso"
          : !isAccessory && isVintage(product.year_approx)
            ? "Vintage"
            : null;

  return (
    <Link
      href={`/catalogo/${product.slug}`}
      className="group flex flex-col rounded-sm transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 active:scale-[0.985]"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.cover_image_alt ?? `${title} — ${product.name}`}
            fill
            priority={priority}
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.035]"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center text-muted-foreground/40"
            aria-label={`${title} — sin fotografía`}
          >
            <Watch className="h-16 w-16" strokeWidth={1} />
          </div>
        )}
        {imageUrl && secondUrl && (
          <Image
            src={secondUrl}
            alt=""
            fill
            loading="lazy"
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="hidden object-cover opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] [@media(hover:hover)]:block group-hover:opacity-100"
          />
        )}
        {badge && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 border border-white/40 bg-background/75 px-2 py-1 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-foreground shadow-[0_1px_8px_rgba(0,0,0,0.06)] backdrop-blur-md">
            {badge === "Nuevo ingreso" && <span className="live-dot h-1.5 w-1.5 bg-gold" aria-hidden="true" />}
            {badge === "Reservado" && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />}
            {badge}
          </span>
        )}
        <PromoBadge product={product} className="bottom-2.5 left-2.5 right-auto top-auto" />
        {/* Línea champagne que se dibuja al pasar el mouse. */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover:scale-x-100"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 right-2.5 hidden translate-y-1 bg-background/90 px-2.5 py-1 font-mono text-[0.65rem] uppercase tracking-[0.16em] opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 md:block"
        >
          Ver reloj →
        </span>
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <p className="flex items-baseline justify-between gap-3 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground">
          <span>{product.brand}</span>
          {index !== undefined && (
            <span aria-hidden="true" className="tabular text-[0.6rem] tracking-[0.1em] text-muted-foreground/70">
              {String(index).padStart(2, "0")}
            </span>
          )}
        </p>
        <h3 className="mt-1.5 font-serif text-lg leading-[1.15] text-foreground md:text-xl">
          {product.name}
        </h3>
        {details && (
          <p className="mt-1.5 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-muted-foreground">
            {details}
          </p>
        )}
        <div className="mt-auto pt-3">
          <PromoPrice
            product={product}
            catalogueRate={catalogueRate}
            showUyu={showUyu}
            size="md"
            className="tabular"
          />
          {!isAccessory && product.status === "disponible" && (
            <p className="mt-1.5 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-gold-deep">Pieza única</p>
          )}
        </div>
      </div>
    </Link>
  );
}
