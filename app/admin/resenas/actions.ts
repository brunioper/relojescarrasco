"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdminAction } from "@/lib/auth/session";
import { fail, ok, safeErrorMessage, type ActionResult } from "@/lib/action-result";
import { REVIEWS_SETTING_KEY, reviewsDataSchema, sortReviews } from "@/lib/reviews";

/** Guarda todas las reseñas (la lista completa) y el link de Google. */
export async function saveReviewsAction(input: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos para modificar las reseñas.");

  const parsed = reviewsDataSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first?.message ?? "Revisá los datos de las reseñas.");
  }

  const ids = new Set(parsed.data.items.map((r) => r.id));
  if (ids.size !== parsed.data.items.length) return fail("Hay reseñas repetidas. Recargá la página.");

  const supabase = await createClient();
  const { error } = await supabase.from("application_settings").upsert({
    key: REVIEWS_SETTING_KEY,
    value: { items: sortReviews(parsed.data.items), googleUrl: parsed.data.googleUrl },
    description: "Reseñas de clientes que se muestran en el sitio (públicas).",
    updated_by: ctx.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) return fail(safeErrorMessage(error));

  revalidatePath("/admin/resenas");
  revalidatePath("/", "layout");
  return ok(null);
}
