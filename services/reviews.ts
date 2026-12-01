import "server-only";

import { cache } from "react";
import { createAnonClient } from "@/lib/supabase/server";
import { EMPTY_REVIEWS, REVIEWS_SETTING_KEY, parseReviews, type ReviewsData } from "@/lib/reviews";

/**
 * Reseñas públicas, leídas con el cliente anónimo desde la vista
 * public_settings. Si el SQL de reseñas todavía no se aplicó, la vista
 * no devuelve la clave y el sitio simplemente no muestra reseñas.
 */
export const getPublicReviews = cache(async (): Promise<ReviewsData> => {
  try {
    const supabase = createAnonClient();
    const { data, error } = await supabase
      .from("public_settings")
      .select("value")
      .eq("key", REVIEWS_SETTING_KEY)
      .maybeSingle();
    if (error || !data) return EMPTY_REVIEWS;
    return parseReviews(data.value);
  } catch {
    return EMPTY_REVIEWS;
  }
});
