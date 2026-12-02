"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdminAction } from "@/lib/auth/session";
import { fail, ok, safeErrorMessage, type ActionResult } from "@/lib/action-result";
import { uuidSchema } from "@/lib/validation/money";
import { inquiryStatusSchema } from "@/lib/validation/schemas";

export async function updateInquiryStatusAction(
  inquiryId: unknown,
  newStatus: unknown
): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");

  const id = uuidSchema.safeParse(inquiryId);
  const status = inquiryStatusSchema.safeParse(newStatus);
  if (!id.success || !status.success) return fail("Datos inválidos.");

  const supabase = await createClient();
  const { error } = await supabase.from("inquiries").update({ status: status.data }).eq("id", id.data);

  if (error) return fail(safeErrorMessage(error));
  revalidatePath("/admin/consultas");
  revalidatePath("/admin", "layout");
  return ok(null);
}
