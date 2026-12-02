"use server";

import { createAnonClient } from "@/lib/supabase/server";
import { fail, ok, safeErrorMessage, type ActionResult } from "@/lib/action-result";
import { orderRequestSchema } from "@/lib/validation/schemas";
import { sendOrderNotificationEmail, sendWishNotificationEmail } from "@/services/email";
import { wishRequestSchema } from "@/lib/crm";
import { siteUrl } from "@/lib/site";

/**
 * Server Action pública (sin sesión): crea un pedido desde la ficha
 * de producto. Usa el cliente ANÓNIMO — este código nunca tiene más
 * privilegios que un visitante (mismo principio que services/catalogue.ts).
 * La escritura pasa por la RPC create_order_request (SECURITY DEFINER),
 * no por un insert directo: `anon` no tiene policies de tabla (ver
 * migración de order_requests).
 */
export async function createOrderRequestAction(
  input: unknown,
  productName: string
): Promise<ActionResult<{ id: string }>> {
  const parsed = orderRequestSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Verifique los datos del pedido.", parsed.error.flatten().fieldErrors);
  }
  // Honeypot: si viene completo, es un bot. Se descarta en silencio.
  if (parsed.data.website) {
    return ok({ id: "" });
  }

  const supabase = createAnonClient();
  const { data, error } = await supabase.rpc("create_order_request", {
    p_product_id: parsed.data.product_id,
    p_first_name: parsed.data.first_name,
    p_last_name: parsed.data.last_name,
    p_phone: parsed.data.phone,
    p_instagram_username: parsed.data.instagram_username ?? null,
    p_delivery_method: parsed.data.delivery_method,
    p_shipping_address: parsed.data.shipping_address ?? null,
  });

  if (error) return fail(safeErrorMessage(error));

  await sendOrderNotificationEmail({
    productName,
    firstName: parsed.data.first_name,
    lastName: parsed.data.last_name,
    phone: parsed.data.phone,
    instagramUsername: parsed.data.instagram_username ?? null,
    deliveryMethod: parsed.data.delivery_method,
    shippingAddress: parsed.data.shipping_address ?? null,
  });

  return ok({ id: data as string });
}

/**
 * Server Action pública: "Avisame cuando llegue un [modelo]". Igual que
 * los pedidos, usa el cliente ANÓNIMO y escribe solo vía la RPC
 * create_wish_request (SECURITY DEFINER), que valida y frena abusos.
 */
export async function createWishRequestAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = wishRequestSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Revisá los datos.", parsed.error.flatten().fieldErrors);
  }
  const data = parsed.data;
  if (data.website) return ok(null); // Honeypot: bot.
  if (!data.phone && !data.instagram_username) {
    return fail("Dejanos un teléfono o tu usuario de Instagram para avisarte.");
  }

  const supabase = createAnonClient();
  const { error } = await supabase.rpc("create_wish_request", {
    p_full_name: data.full_name,
    p_phone: data.phone,
    p_instagram_username: data.instagram_username,
    p_brand: data.brand,
    p_model: data.model,
    p_max_price_usd: data.max_price_usd,
    p_notes: data.notes,
  });
  if (error) {
    // Si la Etapa 4 no está aplicada todavía, la función no existe.
    if (error.code === "PGRST202" || error.code === "42883") {
      return fail("Por ahora no podemos guardar avisos desde el sitio. Escribinos por Instagram y te avisamos.");
    }
    return fail(safeErrorMessage(error));
  }

  await sendWishNotificationEmail({
    fullName: data.full_name,
    phone: data.phone,
    instagramUsername: data.instagram_username,
    brand: data.brand,
    model: data.model,
    maxPriceUsd: data.max_price_usd,
    notes: data.notes,
    adminUrl: `${siteUrl()}/admin/clientes`,
  });
  return ok(null);
}
