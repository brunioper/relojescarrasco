/**
 * Números de WhatsApp que deja la gente en las consultas del sitio.
 *
 * La mayoría escribe el celular uruguayo como lo conoce ("099 123 456",
 * "99123456", "+598 99 123 456"). Para abrir el chat desde el panel
 * hace falta el formato internacional sin "+" ni espacios (59899123456).
 */

/** Solo los dígitos. */
export function phoneDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

/** Mínimo razonable para un teléfono (8 dígitos: celular uruguayo sin el 0). */
export function isPlausiblePhone(raw: string): boolean {
  const digits = phoneDigits(raw);
  return digits.length >= 8 && digits.length <= 15;
}

/**
 * Formato internacional para wa.me. Celulares uruguayos: 09XXXXXXX
 * (9 dígitos) o 9XXXXXXX (8) → 5989XXXXXXX. Lo demás se deja como vino
 * (ya trae código de país, p. ej. Argentina o Brasil).
 */
export function toWhatsAppNumber(raw: string): string {
  let digits = phoneDigits(raw);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (/^09\d{7}$/.test(digits)) return `598${digits.slice(1)}`;
  if (/^9\d{7}$/.test(digits)) return `598${digits}`;
  return digits;
}

/** Link para abrir el chat de WhatsApp con ese número (y un saludo opcional). */
export function whatsAppChatUrl(raw: string, text?: string | null): string {
  const base = `https://wa.me/${toWhatsAppNumber(raw)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
