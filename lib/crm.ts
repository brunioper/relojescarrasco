import { z } from "zod";
import { daysBetween } from "@/lib/formatting/date";
import type { CrmInteractionKind, CrmStage } from "@/types/supabase";

/**
 * CRM (lógica pura, testeable): etapas, contacto rápido, coincidencias
 * entre avisos y productos, seguimientos y plantillas de mensajes.
 */

// ------------------------------------------------------------
// Etapas e interacciones
// ------------------------------------------------------------

export const CRM_STAGES: { value: CrmStage; label: string; hint: string; tone: string }[] = [
  { value: "nuevo", label: "Nuevo", hint: "Llegó, todavía sin conversación", tone: "bg-sky-100 text-sky-900" },
  { value: "conversando", label: "Conversando", hint: "Hay ida y vuelta", tone: "bg-violet-100 text-violet-900" },
  { value: "negociando", label: "Negociando", hint: "Interesado en una pieza concreta", tone: "bg-amber-100 text-amber-900" },
  { value: "cliente", label: "Cliente", hint: "Ya compró", tone: "bg-emerald-100 text-emerald-900" },
  { value: "inactivo", label: "Inactivo", hint: "Se enfrió o no responde", tone: "bg-muted text-muted-foreground" },
];

export const stageInfo = (stage: CrmStage) => CRM_STAGES.find((s) => s.value === stage) ?? CRM_STAGES[0]!;

export const INTERACTION_KINDS: { value: CrmInteractionKind; label: string; manual: boolean }[] = [
  { value: "nota", label: "Nota", manual: true },
  { value: "mensaje", label: "Mensaje (Instagram / WhatsApp)", manual: true },
  { value: "llamada", label: "Llamada", manual: true },
  { value: "visita", label: "Visita al local", manual: true },
  { value: "consulta", label: "Consulta", manual: true },
  { value: "pedido", label: "Pedido desde el sitio", manual: false },
  { value: "venta", label: "Venta", manual: false },
  { value: "aviso", label: "Aviso de llegada", manual: false },
];

export const interactionLabel = (kind: CrmInteractionKind) =>
  INTERACTION_KINDS.find((k) => k.value === kind)?.label ?? kind;

export const CUSTOMER_SOURCES = [
  { value: "instagram", label: "Instagram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "local", label: "Local" },
  { value: "web", label: "Sitio web" },
  { value: "referido", label: "Recomendación" },
  { value: "otro", label: "Otro" },
] as const;

// ------------------------------------------------------------
// Contacto
// ------------------------------------------------------------

/** Igual que public.crm_phone_key en la base: misma persona, distinto formato. */
export function phoneKey(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "").replace(/^598/, "").replace(/^0+/, "");
  return digits || null;
}

/** Link de WhatsApp para un teléfono uruguayo (o internacional si ya trae el código). */
export function whatsappUrl(phone: string | null | undefined, text?: string): string | null {
  const raw = (phone ?? "").replace(/\D/g, "");
  if (raw.length < 7) return null;
  const international = raw.startsWith("598") || (raw.length > 9 && !raw.startsWith("0")) ? raw : `598${raw.replace(/^0+/, "")}`;
  return `https://wa.me/${international}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function cleanInstagram(username: string | null | undefined): string | null {
  const value = (username ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@+/, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(value) ? value : null;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

// ------------------------------------------------------------
// Seguimientos
// ------------------------------------------------------------

export type FollowUpState = "vencido" | "hoy" | "proximo";

export function followUpState(date: string | null | undefined, today: string): FollowUpState | null {
  if (!date) return null;
  const diff = daysBetween(today, date);
  if (diff < 0) return "vencido";
  if (diff === 0) return "hoy";
  return "proximo";
}

// ------------------------------------------------------------
// "Avisame cuando llegue": coincidencias con productos
// ------------------------------------------------------------

export function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export type WishLike = { brand: string; model: string | null; max_price_usd: number | null };
export type ProductLike = {
  brand: string;
  name: string;
  model?: string | null;
  reference_number?: string | null;
  listing_price_usd?: number | null;
};

/** Margen sobre el presupuesto que igual vale la pena avisar (se marca "por encima"). */
export const BUDGET_TOLERANCE = 0.15;

/**
 * ¿Este producto es lo que pidió la persona? La marca tiene que coincidir;
 * si pidió un modelo, todas sus palabras tienen que aparecer en el nombre,
 * modelo o referencia del producto. Si el precio supera el presupuesto en
 * más de 15 % no se cuenta; si lo supera un poco, se marca.
 */
export function matchWish(wish: WishLike, product: ProductLike): { match: boolean; overBudget: boolean } {
  const no = { match: false, overBudget: false };
  const brand = normalizeText(wish.brand);
  const productBrand = normalizeText(product.brand);
  if (!brand || !productBrand || !(productBrand === brand || productBrand.includes(brand) || brand.includes(productBrand))) {
    return no;
  }

  const haystack = ` ${normalizeText([product.name, product.model, product.reference_number].filter(Boolean).join(" "))} `;
  const words = normalizeText(wish.model)
    .split(" ")
    .filter((word) => word.length > 0 && word !== brand);
  if (!words.every((word) => haystack.includes(` ${word} `) || (word.length >= 4 && haystack.includes(word)))) {
    return no;
  }

  const price = product.listing_price_usd ?? null;
  if (wish.max_price_usd && price) {
    if (price > wish.max_price_usd * (1 + BUDGET_TOLERANCE)) return no;
    return { match: true, overBudget: price > wish.max_price_usd };
  }
  return { match: true, overBudget: false };
}

// ------------------------------------------------------------
// Plantillas de mensajes
// ------------------------------------------------------------

export type TemplateVars = {
  nombre: string;
  producto?: string | null;
  precio?: string | null;
  link?: string | null;
};

export const MESSAGE_TEMPLATES: { id: string; label: string; needsProduct: boolean; text: string }[] = [
  {
    id: "llego",
    label: "Llegó lo que buscabas",
    needsProduct: true,
    text: "Hola {nombre}, ¿cómo estás? Te escribo de Relojes Carrasco: nos entró el {producto}{precio} que nos habías pedido. Te paso las fotos acá: {link}\nSi te interesa, te lo reservo unos días sin compromiso.",
  },
  {
    id: "consulta",
    label: "Respuesta a una consulta",
    needsProduct: true,
    text: "Hola {nombre}, gracias por escribirnos. El {producto} está disponible{precio}. Lo podés ver en el local cuando quieras o te mando más fotos y detalles por acá. {link}",
  },
  {
    id: "reserva",
    label: "Reserva con seña",
    needsProduct: true,
    text: "Hola {nombre}, para reservarte el {producto} alcanza con una seña. Te paso los datos para transferir y lo dejamos apartado a tu nombre hasta que coordinemos la entrega.",
  },
  {
    id: "seguimiento",
    label: "Seguimiento",
    needsProduct: false,
    text: "Hola {nombre}, ¿cómo estás? Te escribo de Relojes Carrasco para saber si pudiste pensar lo que hablamos. Cualquier duda, acá estoy.",
  },
  {
    id: "resena",
    label: "Pedido de reseña (después de la compra)",
    needsProduct: false,
    text: "Hola {nombre}, ¿cómo venís con el reloj? Si estás contento con la compra, nos ayudaría muchísimo una reseña corta en Google. ¡Gracias por confiar en nosotros!",
  },
];

export function renderTemplate(text: string, vars: TemplateVars): string {
  return text
    .replace(/\{nombre\}/g, vars.nombre.trim() || "")
    .replace(/\{producto\}/g, vars.producto?.trim() || "reloj")
    .replace(/\{precio\}/g, vars.precio ? ` a ${vars.precio}` : "")
    .replace(/\s*\{link\}/g, vars.link ? ` ${vars.link}` : "")
    .replace(/Hola ,/g, "Hola,")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

// ------------------------------------------------------------
// Validación de formularios del panel y del sitio
// ------------------------------------------------------------

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const wishRequestSchema = z.object({
  full_name: z.string().trim().min(1, "Escribí tu nombre.").max(120),
  phone: optionalText(40),
  instagram_username: optionalText(60),
  brand: z.string().trim().min(1, "Indicá la marca.").max(100),
  model: optionalText(150),
  max_price_usd: z
    .union([z.literal(""), z.coerce.number().positive("El presupuesto tiene que ser mayor a 0.").max(10_000_000)])
    .optional()
    .nullable()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  notes: optionalText(500),
  // Honeypot anti-bots: una persona nunca lo ve ni lo completa.
  website: z.string().max(300).optional(),
});

export type WishRequestInput = z.input<typeof wishRequestSchema>;
