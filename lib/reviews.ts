/**
 * Reseñas de clientes (lógica pura).
 *
 * Las carga el dueño en Panel → Reseñas, copiadas de reseñas REALES
 * (Google, Instagram, WhatsApp o en persona) y con permiso del cliente.
 * Se guardan en application_settings, clave `customer_reviews`, que la
 * vista public_settings expone: todo lo que se guarda ahí es público.
 *
 * No se publica AggregateRating en JSON-LD: Google no muestra estrellas
 * de reseñas que el propio negocio carga sobre sí mismo.
 */

import { z } from "zod";

export const REVIEWS_SETTING_KEY = "customer_reviews";

export const REVIEW_SOURCES = ["google", "instagram", "whatsapp", "en-persona"] as const;
export type ReviewSource = (typeof REVIEW_SOURCES)[number];

export const REVIEW_SOURCE_LABELS: Record<ReviewSource, string> = {
  google: "Google",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  "en-persona": "En persona",
};

const trimmed = (max: number) => z.string().trim().max(max);

export const reviewSchema = z.object({
  id: z.string().trim().min(1).max(40),
  name: trimmed(60).min(2, "Poné el nombre (o nombre e inicial del apellido)."),
  location: trimmed(60).default(""),
  text: trimmed(600).min(10, "La reseña es muy corta."),
  rating: z.coerce.number().int().min(1).max(5),
  source: z.enum(REVIEW_SOURCES),
  /** Reloj que compró o vendió (opcional). */
  watch: trimmed(80).default(""),
  /** Mes de la reseña, "AAAA-MM". */
  month: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Elegí el mes de la reseña."),
});

export type Review = z.infer<typeof reviewSchema>;

export const reviewsDataSchema = z.object({
  items: z.array(reviewSchema).max(60, "Hasta 60 reseñas."),
  /** Link a la ficha de Google con todas las reseñas (opcional). */
  googleUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^https:\/\/(www\.)?(google\.[a-z.]+|g\.page|maps\.app\.goo\.gl|goo\.gl)\//i.test(v), {
      message: "Pegá el link de Google (empieza con https://g.page, https://maps.app.goo.gl o https://www.google…).",
    })
    .default(""),
});

export type ReviewsData = z.infer<typeof reviewsDataSchema>;

export const EMPTY_REVIEWS: ReviewsData = { items: [], googleUrl: "" };

/** Lee el JSON guardado sin romper nunca la página: lo inválido se descarta. */
export function parseReviews(raw: unknown): ReviewsData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return EMPTY_REVIEWS;
  const obj = raw as { items?: unknown; googleUrl?: unknown };
  const items = Array.isArray(obj.items)
    ? obj.items.flatMap((item) => {
        const parsed = reviewSchema.safeParse(item);
        return parsed.success ? [parsed.data] : [];
      })
    : [];
  const google = reviewsDataSchema.shape.googleUrl.safeParse(obj.googleUrl ?? "");
  return { items: sortReviews(items), googleUrl: google.success ? google.data : "" };
}

/** Más recientes primero. */
export function sortReviews(items: Review[]): Review[] {
  return [...items].sort((a, b) => b.month.localeCompare(a.month));
}

/** Promedio y cantidad. El promedio solo se muestra con 3 reseñas o más. */
export function reviewsSummary(items: Review[]): { count: number; average: number | null } {
  if (items.length === 0) return { count: 0, average: null };
  const avg = items.reduce((sum, r) => sum + r.rating, 0) / items.length;
  return { count: items.length, average: items.length >= 3 ? Math.round(avg * 10) / 10 : null };
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "2026-11" → "noviembre de 2026". */
export function formatReviewMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return "";
  return `${MONTHS[m - 1]} de ${y}`;
}

/** "4,9" (coma decimal, como se escribe en Uruguay). */
export function formatRating(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

/** Reseña destacada para la ficha: la más reciente de 5 estrellas y no muy larga. */
export function featuredReview(items: Review[]): Review | null {
  return sortReviews(items).find((r) => r.rating === 5 && r.text.length <= 260) ?? sortReviews(items)[0] ?? null;
}
