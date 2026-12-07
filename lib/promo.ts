/**
 * Promociones (lógica pura, igual en servidor y navegador).
 *
 * - El precio "antes" es el precio de lista real del reloj.
 * - El precio promocional se redondea al dólar, igual que en la base
 *   (create_inquiry guarda el mismo número en la consulta).
 * - Una promoción solo cuenta entre su inicio y su fin: la cuenta
 *   regresiva del sitio es real.
 */

export type ActivePromotion = {
  id: string;
  name: string;
  headline: string | null;
  percentOff: number;
  startsAt: string;
  endsAt: string;
  appliesToAllWatches: boolean;
  productIds: string[];
};

export type PromoProduct = { id: string; category: string; price_usd: number | null };

export function promoPriceUsd(listUsd: number, percentOff: number): number {
  return Math.round((listUsd * (100 - percentOff)) / 100);
}

export function isPromoRunning(promo: ActivePromotion | null, now: number): boolean {
  if (!promo) return false;
  return Date.parse(promo.startsAt) <= now && now < Date.parse(promo.endsAt);
}

export function promoAppliesTo(promo: ActivePromotion, product: Pick<PromoProduct, "id" | "category">): boolean {
  if (promo.appliesToAllWatches && product.category === "reloj") return true;
  return promo.productIds.includes(product.id);
}

/** Precio con promoción para un producto, o null si no aplica ahora. */
export function promoFor(
  promo: ActivePromotion | null,
  product: PromoProduct,
  now: number
): { price: number; list: number; savings: number; percentOff: number; name: string; endsAt: string } | null {
  if (!promo || product.price_usd === null || product.price_usd <= 0) return null;
  if (!isPromoRunning(promo, now) || !promoAppliesTo(promo, product)) return null;
  const price = promoPriceUsd(product.price_usd, promo.percentOff);
  return {
    price,
    list: product.price_usd,
    savings: product.price_usd - price,
    percentOff: promo.percentOff,
    name: promo.name,
    endsAt: promo.endsAt,
  };
}

/** Días, horas, minutos y segundos que faltan (nunca negativos). */
export function countdown(ms: number): { d: number; h: number; m: number; s: number } {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "2d 04:12:09" o "04:12:09" si falta menos de un día. */
export function formatCountdown(ms: number): string {
  const { d, h, m, s } = countdown(ms);
  const clock = `${pad(h)}:${pad(m)}:${pad(s)}`;
  return d > 0 ? `${d}d ${clock}` : clock;
}

/** Convierte la fila de la vista pública al tipo del sitio. */
export function toActivePromotion(row: {
  id: string;
  name: string;
  headline: string | null;
  percent_off: number;
  starts_at: string;
  ends_at: string;
  applies_to_all_watches: boolean;
  product_ids: unknown;
}): ActivePromotion {
  return {
    id: row.id,
    name: row.name,
    headline: row.headline,
    percentOff: row.percent_off,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    appliesToAllWatches: row.applies_to_all_watches,
    productIds: Array.isArray(row.product_ids) ? row.product_ids.filter((x): x is string => typeof x === "string") : [],
  };
}
