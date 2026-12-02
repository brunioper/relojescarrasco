import Image from "next/image";
import Link from "next/link";
import { Watch } from "lucide-react";
import { CataloguePrice } from "@/components/products/catalogue-price";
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
        : isNewArrival(product.published_at)
          ? "Nuevo ingreso"
          : !isAccessory && isVintage(product.year_approx)
            ? "Vintage"
            : null;

  return (
    <Link
      href={`/catalogo/${product.slug}`}
      className="group flex flex-col rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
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
        {badge && (
          <span className="absolute left-2.5 top-2.5 bg-background/90 px-2 py-1 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-foreground backdrop-blur-sm">
            {badge}
          </span>
        )}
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
          <CataloguePrice
            priceUsd={product.price_usd}
            catalogueRate={catalogueRate}
            showUyu={showUyu}
            size="md"
            className="tabular"
          />
        </div>
      </div>
    </Link>
  );
}
