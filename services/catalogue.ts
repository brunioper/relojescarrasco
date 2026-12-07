import "server-only";

import { cache } from "react";
import { createAnonClient } from "@/lib/supabase/server";
import { brandLabel, brandVariants, displayName, uniqueBrands } from "@/lib/brands";
import type { CatalogueProduct, SoldProduct } from "@/types/supabase";
import { readCompatibility, readPublicVariants } from "@/lib/variants";
import { brandSlug } from "@/lib/seo";
import { pickHeroSlides } from "@/lib/hero";
import { isPromoRunning } from "@/lib/promo";
import { fetchActivePromotion } from "@/services/promotions";
import { VINTAGE_AGE_YEARS } from "@/lib/product-highlights";
import {
  PRICE_RANGES,
  SIZE_RANGES,
  type CatalogueFilters,
  type CatalogueSort,
} from "@/lib/catalogue-params";

export type { CatalogueFilters, CatalogueSort };
export { PRICE_RANGES, SIZE_RANGES };

/**
 * Consultas del catálogo PÚBLICO.
 *
 * Siempre contra la vista public_catalogue_products (columnas seguras,
 * filas autorizadas) con el cliente ANÓNIMO: aunque este código corre
 * en el servidor, nunca tiene más privilegios que un visitante.
 * Nunca select("*") sobre tablas base en código público.
 */

export const CATALOGUE_PAGE_SIZE = 12;

/**
 * Marca y título como los ve el cliente: corrige errores de tipeo
 * ("Tag Heur" → "TAG Heuer") sin tocar la base. Todo lo que sale de este
 * módulo pasa por acá (tarjetas, ficha, títulos de página, datos para Google).
 */
function present<T extends { brand: string; name: string; reference_number?: string | null }>(row: T): T {
  const reference = row.reference_number?.trim();
  return {
    ...row,
    brand: brandLabel(row.brand),
    name: displayName(row.name, row.brand),
    // Las referencias se escriben en mayúscula ("wk2116" → "WK2116").
    ...(reference ? { reference_number: reference === reference.toLowerCase() ? reference.toUpperCase() : reference } : {}),
  };
}

/** "acero" y "Acero" son el mismo material: se muestran una vez, con mayúscula inicial. */
function uniqueMaterials(values: (string | null)[]): string[] {
  const byKey = new Map<string, string>();
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, trimmed.charAt(0).toUpperCase() + trimmed.slice(1));
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b, "es"));
}

function presentAll<T extends { brand: string; name: string }>(rows: T[] | null | undefined): T[] {
  return (rows ?? []).map(present);
}

/** Todas las formas en que está cargada cada marca (una consulta por pedido). */
const loadedBrands = cache(async (): Promise<string[]> => {
  const { data } = await createAnonClient().from("public_catalogue_products").select("brand");
  return (data ?? []).map((row) => row.brand);
});

async function variantsOf(brand: string): Promise<string[]> {
  return brandVariants(brand, await loadedBrands());
}

const SELECT_CARD_COLUMNS =
  "id, slug, name, brand, model, reference_number, year_approx, movement, case_material, diameter_mm, condition, includes_box, includes_documentation, status, category, stock_quantity, is_featured, price_usd, published_at, cover_image_path, cover_image_alt, images" as const;

export type CatalogueCard = Pick<
  CatalogueProduct,
  | "id"
  | "slug"
  | "name"
  | "brand"
  | "model"
  | "reference_number"
  | "year_approx"
  | "movement"
  | "case_material"
  | "diameter_mm"
  | "condition"
  | "includes_box"
  | "includes_documentation"
  | "status"
  | "category"
  | "stock_quantity"
  | "is_featured"
  | "price_usd"
  | "published_at"
  | "cover_image_path"
  | "cover_image_alt"
  | "images"
>;

export async function fetchCataloguePage(
  filters: Partial<CatalogueFilters>
): Promise<{
  products: CatalogueCard[];
  total: number;
  page: number;
  pageCount: number;
}> {
  const supabase = createAnonClient();
  const page = Math.max(1, filters.page ?? 1);
  const from = (page - 1) * CATALOGUE_PAGE_SIZE;
  const to = from + CATALOGUE_PAGE_SIZE - 1;

  let query = supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS, { count: "exact" });

  if (filters.q) {
    const term = filters.q.replace(/[%_,]/g, " ").trim();
    if (term) {
      query = query.or(
        `name.ilike.%${term}%,brand.ilike.%${term}%,model.ilike.%${term}%,reference_number.ilike.%${term}%`
      );
    }
  }
  if (filters.brand) query = query.in("brand", await variantsOf(filters.brand));
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.movement) query = query.eq("movement", filters.movement);
  // Sin distinguir mayúsculas ("acero" = "Acero"); se escapan los comodines.
  if (filters.material) query = query.ilike("case_material", filters.material.replace(/[%_\\]/g, "\\$&"));
  if (filters.size) {
    const range = SIZE_RANGES.find((r) => r.value === filters.size);
    if (range?.min !== undefined) query = query.gte("diameter_mm", range.min);
    if (range?.max !== undefined) query = query.lte("diameter_mm", range.max);
  }
  if (filters.condition) query = query.eq("is_new", filters.condition === "nuevo");
  if (filters.strapWidth !== undefined) {
    query = query.contains("variants", JSON.stringify([{ width_mm: filters.strapWidth }]));
  }
  if (filters.compatibleWith) {
    query = query.contains("compatibility", JSON.stringify([{ brand: filters.compatibleWith }]));
  }
  if (filters.box !== undefined) query = query.eq("includes_box", filters.box);
  if (filters.docs !== undefined) query = query.eq("includes_documentation", filters.docs);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.promo) {
    // Sin promoción corriendo, el filtro no se aplica (mejor el catálogo que una página vacía).
    const promo = await fetchActivePromotion();
    if (promo && isPromoRunning(promo, Date.now())) {
      query = promo.appliesToAllWatches
        ? query.eq("category", "reloj")
        : query.in("id", promo.productIds.length > 0 ? promo.productIds : ["00000000-0000-0000-0000-000000000000"]);
    }
  }
  if (filters.minPrice !== undefined) query = query.gte("price_usd", filters.minPrice);
  if (filters.maxPrice !== undefined) query = query.lte("price_usd", filters.maxPrice);

  switch (filters.sort ?? "newest") {
    case "oldest":
      query = query.order("published_at", { ascending: true, nullsFirst: false });
      break;
    case "price_asc":
      query = query.order("price_usd", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price_usd", { ascending: false });
      break;
    case "updated":
      query = query.order("updated_at", { ascending: false });
      break;
    default:
      query = query.order("published_at", { ascending: false, nullsFirst: false });
  }

  const { data, count, error } = await query.range(from, to);
  if (error) {
    console.error("[catalogue] error consultando catálogo", { code: error.code });
    return { products: [], total: 0, page: 1, pageCount: 0 };
  }

  const total = count ?? 0;
  return {
    products: presentAll(data as CatalogueCard[]),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / CATALOGUE_PAGE_SIZE)),
  };
}

export async function fetchFeaturedProducts(limit = 4): Promise<CatalogueCard[]> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .eq("is_featured", true)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  return presentAll(data as CatalogueCard[]);
}

/** Slider de portada: ver lib/hero.ts (2º, 3º y 4º más caros, marcas distintas). */
export async function fetchHeroProducts(count = 3): Promise<CatalogueCard[]> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .eq("category", "reloj")
    .eq("status", "disponible")
    .not("cover_image_path", "is", null)
    .order("price_usd", { ascending: false })
    .limit(30);
  return pickHeroSlides(presentAll((data ?? []) as CatalogueCard[]), count);
}

export async function fetchLatestProducts(limit = 8): Promise<CatalogueCard[]> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  return presentAll(data as CatalogueCard[]);
}

export async function fetchProductBySlug(slug: string): Promise<CatalogueProduct | null> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("public_catalogue_products")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  // select("*") es seguro AQUÍ: la vista solo contiene columnas públicas.
  return data ? present(data as CatalogueProduct) : null;
}

/**
 * Productos relacionados de la misma categoría: primero los de la misma
 * marca y, si no alcanzan, se completa con los más recientes.
 */
export async function fetchRelatedProducts(
  brand: string,
  excludeId: string,
  category: CatalogueProduct["category"],
  limit = 4
): Promise<CatalogueCard[]> {
  const supabase = createAnonClient();
  const { data: sameBrand } = await supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .eq("category", category)
    .in("brand", await variantsOf(brand))
    .neq("id", excludeId)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  const related = presentAll(sameBrand as CatalogueCard[]);
  if (related.length >= limit) return related;

  const { data: latest } = await supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .eq("category", category)
    .neq("id", excludeId)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit * 2);

  const seen = new Set(related.map((p) => p.id));
  for (const product of presentAll(latest as CatalogueCard[])) {
    if (related.length >= limit) break;
    if (!seen.has(product.id)) related.push(product);
  }
  return related;
}

export type CatalogueFacets = {
  brands: string[];
  materials: string[];
  hasAccessories: boolean;
  /** Anchos de correa con stock (mm). */
  strapWidths: number[];
  /** Marcas de reloj para las que hay correas compatibles. */
  compatibleBrands: string[];
  /** true si hay relojes marcados como nuevos (para ofrecer el filtro). */
  hasNewWatches: boolean;
  /** Relojes publicados hoy (para la portada). */
  watchCount: number;
};

/** Valores disponibles para los filtros (marcas y materiales con stock publicado). */
export async function fetchCatalogueFacets(): Promise<CatalogueFacets> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("public_catalogue_products")
    .select("brand, case_material, category");

  const rows = data ?? [];
  // Facetas de la Etapa 2 (variantes, compatibilidad, nuevo/usado). Se leen
  // aparte y con tolerancia a errores: si la base aún no tiene esas columnas,
  // el catálogo sigue funcionando sin esos filtros.
  const strapWidths = new Set<number>();
  const compatibleBrands = new Set<string>();
  let hasNewWatches = false;
  const { data: extra, error: extraError } = await supabase
    .from("public_catalogue_products")
    .select("category, is_new, variants, compatibility");
  if (!extraError) {
    for (const row of extra ?? []) {
      if (row.category === "reloj" && row.is_new) hasNewWatches = true;
      for (const v of readPublicVariants(row.variants)) {
        if (v.width_mm !== null && v.stock > 0) strapWidths.add(v.width_mm);
      }
      for (const c of readCompatibility(row.compatibility)) compatibleBrands.add(c.brand);
    }
  }

  return {
    brands: uniqueBrands(rows.map((r) => r.brand)),
    materials: uniqueMaterials(rows.filter((r) => r.category === "reloj").map((r) => r.case_material)),
    hasAccessories: rows.some((r) => r.category === "accesorio"),
    strapWidths: [...strapWidths].sort((a, b) => a - b),
    compatibleBrands: [...compatibleBrands].sort((a, b) => a.localeCompare(b, "es")),
    hasNewWatches,
    watchCount: rows.filter((r) => r.category === "reloj").length,
  };
}

export type SoldCard = Pick<SoldProduct, "id" | "name" | "brand" | "cover_image_path" | "sold_month">;

/** Relojes vendidos recientemente (prueba social). Nunca incluye precio. */
export async function fetchSoldProducts(limit = 8): Promise<SoldCard[]> {
  const supabase = createAnonClient();
  const { data, error } = await supabase
    .from("public_sold_products")
    .select("id, name, brand, cover_image_path, sold_month")
    .order("sold_month", { ascending: false })
    .limit(limit);
  if (error) return [];
  return presentAll(data as SoldCard[]);
}

/**
 * Cantidad de relojes vendidos registrados en el panel (dato real, para la
 * portada). Es un mínimo: solo cuenta las ventas cargadas. 0 si falla.
 */
export async function fetchSoldCount(): Promise<number> {
  const supabase = createAnonClient();
  const { count, error } = await supabase
    .from("public_sold_products")
    .select("id", { count: "exact", head: true });
  if (error || count === null) return 0;
  return count;
}

/** Correas compatibles con la marca de un reloj (venta cruzada en la ficha). */
export async function fetchCompatibleAccessories(brand: string, limit = 4): Promise<CatalogueCard[]> {
  const supabase = createAnonClient();
  const { data, error } = await supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .eq("category", "accesorio")
    .contains("compatibility", JSON.stringify([{ brand }]))
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) return [];
  return presentAll(data as CatalogueCard[]);
}

/** Correas y accesorios en stock (venta cruzada en la ficha de un reloj). */
export async function fetchAccessories(limit = 4): Promise<CatalogueCard[]> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .eq("category", "accesorio")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  return presentAll(data as CatalogueCard[]);
}

export async function fetchAllSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("public_catalogue_products")
    .select("slug, updated_at");
  return data ?? [];
}

export type BrandSummary = { brand: string; slug: string; available: number; sold: number };

/**
 * Marcas con relojes en el sitio (disponibles o vendidos), para las
 * páginas /relojes/<marca>, el sitemap y los links del pie.
 */
export const fetchBrandIndex = cache(async (): Promise<BrandSummary[]> => {
  const supabase = createAnonClient();
  const [{ data: live }, { data: sold }] = await Promise.all([
    supabase.from("public_catalogue_products").select("brand, category"),
    supabase.from("public_sold_products").select("brand"),
  ]);
  const byKey = new Map<string, BrandSummary>();
  const add = (raw: string | null | undefined, field: "available" | "sold") => {
    const label = brandLabel(raw);
    if (!label) return;
    const slug = brandSlug(label);
    if (!slug) return;
    const entry = byKey.get(slug) ?? { brand: label, slug, available: 0, sold: 0 };
    entry[field] += 1;
    byKey.set(slug, entry);
  };
  for (const row of live ?? []) if (row.category === "reloj") add(row.brand, "available");
  for (const row of sold ?? []) add((row as { brand: string | null }).brand, "sold");
  return [...byKey.values()].sort((a, b) => b.available - a.available || b.sold - a.sold || a.brand.localeCompare(b.brand, "es"));
});

/** Relojes disponibles de una marca (todas las formas en que esté cargada). */
export async function fetchBrandWatches(brand: string, limit = 48): Promise<CatalogueCard[]> {
  const { data, error } = await createAnonClient()
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .in("brand", await variantsOf(brand))
    .eq("category", "reloj")
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) return [];
  return presentAll(data as CatalogueCard[]);
}

/** Vendidos de una marca (prueba social en su página). */
export async function fetchSoldByBrand(brand: string, limit = 12): Promise<SoldCard[]> {
  const sold = await fetchSoldProducts(60);
  const key = brandSlug(brandLabel(brand));
  return sold.filter((item) => brandSlug(item.brand) === key).slice(0, limit);
}

/** Relojes vintage disponibles (30 años o más). */
export async function fetchVintageWatches(limit = 48): Promise<CatalogueCard[]> {
  const maxYear = new Date().getFullYear() - VINTAGE_AGE_YEARS;
  const { data, error } = await createAnonClient()
    .from("public_catalogue_products")
    .select(SELECT_CARD_COLUMNS)
    .eq("category", "reloj")
    .gt("year_approx", 1800)
    .lte("year_approx", maxYear)
    .order("year_approx", { ascending: true })
    .limit(limit);
  if (error) return [];
  return presentAll(data as CatalogueCard[]);
}
