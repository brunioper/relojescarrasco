import "server-only";

import { cache } from "react";
import { createAnonClient } from "@/lib/supabase/server";
import { toActivePromotion, type ActivePromotion } from "@/lib/promo";

/**
 * La promoción vigente (o la próxima de la semana) desde la vista
 * pública. null si no hay o si todavía no se pegó el SQL de promociones.
 */
export const fetchActivePromotion = cache(async (): Promise<ActivePromotion | null> => {
  const { data, error } = await createAnonClient()
    .from("public_active_promotion")
    .select("id, name, headline, percent_off, starts_at, ends_at, applies_to_all_watches, product_ids")
    .maybeSingle();
  if (error || !data) return null;
  return toActivePromotion(data);
});
