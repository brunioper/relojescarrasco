import { brandKey } from "@/lib/brands";

/**
 * Relojes del slider de portada (pedido del dueño, 2026-12-02): el 2º, 3º
 * y 4º reloj disponible de mayor valor, SIEMPRE de marcas distintas. Si
 * dos seguidos son de la misma marca, se pasa al siguiente más caro.
 * El más caro de todos no va (queda para el catálogo). Con un solo reloj
 * publicado, se muestra ese.
 *
 * `rows` debe venir ordenado por precio, de mayor a menor.
 */
export function pickHeroSlides<T extends { brand: string }>(rows: T[], count = 3): T[] {
  if (rows.length <= 1) return rows.slice(0, 1);
  const picked: T[] = [];
  const brands = new Set<string>();
  for (const row of rows.slice(1)) {
    const key = brandKey(row.brand);
    if (brands.has(key)) continue;
    brands.add(key);
    picked.push(row);
    if (picked.length === count) break;
  }
  return picked;
}
