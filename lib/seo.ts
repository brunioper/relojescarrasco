/**
 * Posicionamiento en buscadores (Uruguay).
 *
 * Las búsquedas típicas son "relojes omega uruguay", "rolex montevideo",
 * "relojes vintage uruguay". Cada marca con relojes (disponibles o
 * vendidos) tiene su página propia en /relojes/<marca>, con texto que
 * solo afirma lo confirmado por el negocio (ver lib/business-facts.ts).
 */

/** "TAG Heuer" → "tag-heuer", "Patek Philippe" → "patek-philippe". */
export function brandSlug(brand: string): string {
  return brand
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function brandPath(brand: string): string {
  return `/relojes/${brandSlug(brand)}`;
}

export const HOME_TITLE = "Relojes en Uruguay: originales, usados y vintage | Relojes Carrasco";
export const HOME_DESCRIPTION =
  "Relojes originales en Montevideo: Omega, Rolex, TAG Heuer, Seiko y más. Usados, vintage y nuevos, revisados uno por uno, con garantía por escrito. Envíos a todo el país.";

export const SHIPPING_LINE = "Envíos a todo el país";

export function brandTitle(brand: string): string {
  return `Relojes ${brand} en Uruguay`;
}

export function brandDescription(brand: string, available: number): string {
  const stock = available > 0 ? `${available} ${available === 1 ? "reloj" : "relojes"} ${brand} disponibles` : `Relojes ${brand}`;
  return `${stock} en Montevideo: originales, revisados uno por uno y con garantía por escrito. Lo ves en persona en Carrasco o te lo enviamos a todo Uruguay.`;
}
