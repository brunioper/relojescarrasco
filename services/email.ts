import "server-only";

import { Resend } from "resend";
import { serverEnv } from "@/lib/env";

/**
 * Aviso por email de un pedido nuevo. Best-effort: si falta la
 * configuración (RESEND_API_KEY / ORDER_NOTIFICATION_EMAIL) o falla
 * el envío, se registra en el servidor pero no se propaga el error —
 * el pedido ya quedó guardado y visible en /admin/pedidos de todas
 * formas, el email es solo una notificación.
 */
export async function sendOrderNotificationEmail(details: {
  productName: string;
  firstName: string;
  lastName: string;
  phone: string;
  instagramUsername: string | null;
  deliveryMethod: "envio" | "retiro";
  shippingAddress: string | null;
}): Promise<void> {
  const env = serverEnv();
  if (!env.RESEND_API_KEY || !env.ORDER_NOTIFICATION_EMAIL) {
    console.error("[email] RESEND_API_KEY u ORDER_NOTIFICATION_EMAIL no configurados; no se envió el aviso.");
    return;
  }

  const deliveryLine =
    details.deliveryMethod === "envio"
      ? `Envío a: ${details.shippingAddress}`
      : "Retira en el local";

  const lines = [
    `Producto: ${details.productName}`,
    `Nombre: ${details.firstName} ${details.lastName}`,
    `Teléfono: ${details.phone}`,
    details.instagramUsername ? `Instagram: @${details.instagramUsername}` : null,
    deliveryLine,
    "Método de pago: transferencia o efectivo",
  ].filter(Boolean);

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: "Relojes Carrasco <onboarding@resend.dev>",
      to: env.ORDER_NOTIFICATION_EMAIL,
      subject: `Nuevo pedido: ${details.productName}`,
      text: lines.join("\n"),
    });
    if (error) {
      console.error("[email] error enviando aviso de pedido", { message: error.message });
    }
  } catch (error) {
    console.error("[email] excepción enviando aviso de pedido", {
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Resumen de una revisión de Instagram: qué se publicó solo y qué espera
 * una decisión. Best-effort, igual que el aviso de pedidos.
 */
export async function sendInstagramDigestEmail(summary: {
  publicados: number;
  borradores: number;
  pendientes: number;
  adminUrl: string;
}): Promise<void> {
  const env = serverEnv();
  if (!env.RESEND_API_KEY || !env.ORDER_NOTIFICATION_EMAIL) return;

  const lines = [
    summary.publicados > 0 ? `Publicados solos: ${summary.publicados}` : null,
    summary.borradores > 0 ? `Creados sin publicar (falta el precio): ${summary.borradores}` : null,
    summary.pendientes > 0 ? `Esperan tu aprobación: ${summary.pendientes}` : null,
    "",
    `Revisalos en ${summary.adminUrl}`,
  ].filter((line) => line !== null);

  const subject =
    summary.pendientes > 0
      ? `Instagram: ${summary.pendientes} para aprobar`
      : `Instagram: ${summary.publicados + summary.borradores} productos nuevos`;

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: "Relojes Carrasco <onboarding@resend.dev>",
      to: env.ORDER_NOTIFICATION_EMAIL,
      subject,
      text: lines.join("\n"),
    });
    if (error) console.error("[email] error enviando resumen de Instagram", { message: error.message });
  } catch (error) {
    console.error("[email] excepción enviando resumen de Instagram", {
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Aviso por email de un pedido "Avisame cuando llegue" hecho desde el sitio.
 * Best-effort, igual que el de pedidos: el aviso ya quedó guardado en el CRM.
 */
export async function sendWishNotificationEmail(details: {
  fullName: string;
  phone: string | null;
  instagramUsername: string | null;
  brand: string;
  model: string | null;
  maxPriceUsd: number | null;
  notes: string | null;
  adminUrl: string;
}): Promise<void> {
  const env = serverEnv();
  if (!env.RESEND_API_KEY || !env.ORDER_NOTIFICATION_EMAIL) return;

  const wanted = [details.brand, details.model].filter(Boolean).join(" ");
  const lines = [
    `${details.fullName} quiere que le avises cuando llegue: ${wanted}`,
    details.maxPriceUsd ? `Presupuesto: hasta US$ ${details.maxPriceUsd.toLocaleString("es-UY")}` : null,
    details.notes ? `Detalle: ${details.notes}` : null,
    details.phone ? `Teléfono: ${details.phone}` : null,
    details.instagramUsername ? `Instagram: @${details.instagramUsername.replace(/^@/, "")}` : null,
    "",
    `Quedó guardado en el CRM: ${details.adminUrl}`,
    "Cuando cargues un reloj que coincida, aparece en su ficha con el mensaje listo.",
  ].filter((line) => line !== null);

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: "Relojes Carrasco <onboarding@resend.dev>",
      to: env.ORDER_NOTIFICATION_EMAIL,
      subject: `Avisame cuando llegue: ${wanted}`,
      text: lines.join("\n"),
    });
    if (error) console.error("[email] error enviando aviso de llegada", { message: error.message });
  } catch (error) {
    console.error("[email] excepción enviando aviso de llegada", {
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
