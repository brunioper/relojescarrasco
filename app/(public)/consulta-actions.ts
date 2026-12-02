"use server";

import { createAnonClient } from "@/lib/supabase/server";
import { fail, ok, safeErrorMessage, type ActionResult } from "@/lib/action-result";
import { inquirySchema } from "@/lib/validation/schemas";
import { siteUrl } from "@/lib/site";
import { sendInquiryNotificationEmail } from "@/services/email";

/**
 * Server Action pública (sin sesión): guarda una consulta del sitio
 * (nombre + WhatsApp) para que el dueño la vea en Panel → Consultas.
 * Usa el cliente ANÓNIMO y escribe solo vía la RPC create_inquiry
 * (SECURITY DEFINER): `anon` no tiene policies sobre la tabla.
 *
 * Si la tabla todavía no existe (falta pegar el SQL), devuelve un error
 * y el formulario ofrece Instagram/WhatsApp como alternativa.
 */
export async function createInquiryAction(
  input: unknown,
  productName?: string | null
): Promise<ActionResult<{ id: string }>> {
  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) {
    const fields = parsed.error.flatten().fieldErrors;
    const first = fields.name?.[0] ?? fields.phone?.[0] ?? "Revisá los datos.";
    return fail(first, fields);
  }
  // Campo trampa completo = bot. Se descarta en silencio.
  if (parsed.data.website) return ok({ id: "" });

  const supabase = createAnonClient();
  const { data, error } = await supabase.rpc("create_inquiry", {
    p_kind: parsed.data.kind,
    p_product_id: parsed.data.product_id ?? null,
    p_name: parsed.data.name,
    p_phone: parsed.data.phone,
    p_message: parsed.data.message ?? null,
  });

  if (error) {
    const message = safeErrorMessage(error);
    // Errores propios (validación, reloj ya vendido) se muestran tal cual;
    // cualquier otro (p. ej. falta el SQL) da un mensaje con alternativa.
    if (/VALIDATION|NOT_FOUND/.test(error.message)) {
      return fail(/NOT_FOUND/.test(error.message) ? "Este reloj ya no está publicado." : message);
    }
    return fail("No pudimos guardar tu consulta.");
  }

  await sendInquiryNotificationEmail({
    kind: parsed.data.kind,
    productName: productName ?? null,
    name: parsed.data.name,
    phone: parsed.data.phone,
    message: parsed.data.message ?? null,
    adminUrl: `${siteUrl()}/admin/consultas`,
  });

  return ok({ id: data as string });
}
