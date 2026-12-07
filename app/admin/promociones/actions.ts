"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdminAction } from "@/lib/auth/session";
import { fail, ok, safeErrorMessage, type ActionResult } from "@/lib/action-result";
import { uuidSchema } from "@/lib/validation/money";
import { promotionSchema } from "@/lib/validation/schemas";

/** Toda la web pública muestra la promoción: se refresca entera. */
function refreshSite() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/promociones");
}

export async function savePromotionAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");

  const parsed = promotionSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Revisá los datos.";
    return fail(first, parsed.error.flatten().fieldErrors);
  }
  const d = parsed.data;
  const row = {
    name: d.name,
    headline: d.headline ?? null,
    percent_off: d.percent_off,
    starts_at: d.starts_at,
    ends_at: d.ends_at,
    applies_to_all_watches: d.applies_to_all_watches,
    is_active: d.is_active,
  };

  const supabase = await createClient();
  let id = d.id ?? null;
  if (id) {
    const { error } = await supabase.from("promotions").update(row).eq("id", id);
    if (error) return fail(safeErrorMessage(error));
  } else {
    const { data, error } = await supabase.from("promotions").insert(row).select("id").single();
    if (error || !data) return fail(safeErrorMessage(error));
    id = data.id;
  }

  // Relojes de la promoción: se reemplaza la lista completa.
  const { error: delError } = await supabase.from("promotion_products").delete().eq("promotion_id", id);
  if (delError) return fail(safeErrorMessage(delError));
  if (!d.applies_to_all_watches && d.product_ids.length > 0) {
    const { error: insError } = await supabase
      .from("promotion_products")
      .insert(d.product_ids.map((product_id) => ({ promotion_id: id!, product_id })));
    if (insError) return fail(safeErrorMessage(insError));
  }

  refreshSite();
  return ok({ id });
}

export async function setPromotionActiveAction(promotionId: unknown, active: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(promotionId);
  if (!id.success || typeof active !== "boolean") return fail("Datos inválidos.");

  const supabase = await createClient();
  const { error } = await supabase.from("promotions").update({ is_active: active }).eq("id", id.data);
  if (error) return fail(safeErrorMessage(error));
  refreshSite();
  return ok(null);
}

export async function deletePromotionAction(promotionId: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(promotionId);
  if (!id.success) return fail("Datos inválidos.");

  const supabase = await createClient();
  const { error } = await supabase.from("promotions").delete().eq("id", id.data);
  if (error) return fail(safeErrorMessage(error));
  refreshSite();
  return ok(null);
}
