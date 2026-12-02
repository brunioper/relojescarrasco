"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdminAction } from "@/lib/auth/session";
import { fail, ok, safeErrorMessage, type ActionResult } from "@/lib/action-result";
import { uuidSchema } from "@/lib/validation/money";
import { CRM_STAGES, CUSTOMER_SOURCES, INTERACTION_KINDS, cleanInstagram } from "@/lib/crm";
import { isCrmMissing } from "@/services/crm";
import type { Database } from "@/types/supabase";

/**
 * Acciones del CRM. Solo administradores (la base lo exige también con RLS).
 */

const NOT_SET_UP = "Falta aplicar la actualización del CRM en la base de datos (BLOQUEOS.md, punto 7.1).";

function dbError(error: { code?: string; message?: string }): ActionResult<never> {
  return fail(isCrmMissing(error) ? NOT_SET_UP : safeErrorMessage(error));
}

function revalidateCustomer(id?: string) {
  revalidatePath("/admin/clientes");
  if (id) revalidatePath(`/admin/clientes/${id}`);
  revalidatePath("/admin/contactos");
}

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const stageEnum = z.enum(CRM_STAGES.map((s) => s.value) as [string, ...string[]]);

const customerSchema = z.object({
  full_name: z.string().trim().min(2, "El nombre es obligatorio.").max(200),
  phone: nullableText(40),
  email: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.string().email().safeParse(v).success, "Email inválido."),
  instagram_username: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v ? cleanInstagram(v) ?? "__invalid__" : null))
    .refine((v) => v !== "__invalid__", "Usuario de Instagram inválido (solo letras, números, punto y guion bajo)."),
  stage: stageEnum.default("nuevo"),
  source: z
    .enum(CUSTOMER_SOURCES.map((s) => s.value) as [string, ...string[]])
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  interests: nullableText(1000),
  notes: nullableText(2000),
});

export async function saveCrmCustomerAction(
  customerId: string | null,
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");

  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Revisá los datos del cliente.", parsed.error.flatten().fieldErrors);
  }
  const values = {
    ...parsed.data,
    stage: parsed.data.stage as Database["public"]["Enums"]["crm_stage"],
    source: parsed.data.source ?? null,
  };

  const supabase = await createClient();
  if (customerId) {
    const id = uuidSchema.safeParse(customerId);
    if (!id.success) return fail("Cliente inválido.");
    const { error } = await supabase.from("customers").update({ ...values, updated_by: ctx.userId }).eq("id", id.data);
    if (error) return dbError(error);
    revalidateCustomer(id.data);
    return ok({ id: id.data });
  }

  const { data, error } = await supabase
    .from("customers")
    .insert({ ...values, created_by: ctx.userId, updated_by: ctx.userId })
    .select("id")
    .single();
  if (error || !data) return dbError(error ?? {});
  revalidateCustomer(data.id);
  return ok({ id: data.id });
}

export async function setStageAction(customerId: unknown, stage: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(customerId);
  const parsedStage = stageEnum.safeParse(stage);
  if (!id.success || !parsedStage.success) return fail("Datos inválidos.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({ stage: parsedStage.data as Database["public"]["Enums"]["crm_stage"], updated_by: ctx.userId })
    .eq("id", id.data);
  if (error) return dbError(error);
  revalidateCustomer(id.data);
  return ok(null);
}

const followUpSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .or(z.literal("").transform(() => null)),
  note: nullableText(300),
});

export async function setFollowUpAction(customerId: unknown, input: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(customerId);
  const parsed = followUpSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("Revisá la fecha del seguimiento.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({
      next_follow_up_on: parsed.data.date,
      follow_up_note: parsed.data.date ? parsed.data.note : null,
      updated_by: ctx.userId,
    })
    .eq("id", id.data);
  if (error) return dbError(error);
  revalidateCustomer(id.data);
  revalidatePath("/admin", "layout");
  return ok(null);
}

const manualKinds = INTERACTION_KINDS.filter((k) => k.manual).map((k) => k.value) as [string, ...string[]];

const interactionSchema = z.object({
  kind: z.enum(manualKinds),
  body: z.string().trim().min(1, "Escribí qué pasó.").max(4000),
  occurred_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  product_id: uuidSchema.optional().nullable().or(z.literal("").transform(() => null)),
  /** Si viene, también se agenda el próximo seguimiento. */
  follow_up_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
});

export async function addInteractionAction(customerId: unknown, input: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(customerId);
  const parsed = interactionSchema.safeParse(input);
  if (!id.success) return fail("Cliente inválido.");
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Revisá los datos.");

  const supabase = await createClient();
  const { error } = await supabase.from("customer_interactions").insert({
    customer_id: id.data,
    kind: parsed.data.kind as Database["public"]["Enums"]["crm_interaction_kind"],
    body: parsed.data.body,
    product_id: parsed.data.product_id ?? null,
    // Una fecha pasada se registra a mediodía de Montevideo.
    ...(parsed.data.occurred_on ? { occurred_at: `${parsed.data.occurred_on}T12:00:00-03:00` } : {}),
    created_by: ctx.userId,
  });
  if (error) return dbError(error);

  // Un contacto real (no una nota interna) saca al cliente de "nuevo".
  if (parsed.data.kind !== "nota") {
    await supabase
      .from("customers")
      .update({ stage: "conversando", updated_by: ctx.userId })
      .eq("id", id.data)
      .eq("stage", "nuevo");
  }

  if (parsed.data.follow_up_on) {
    await supabase
      .from("customers")
      .update({ next_follow_up_on: parsed.data.follow_up_on, updated_by: ctx.userId })
      .eq("id", id.data);
  }

  revalidateCustomer(id.data);
  return ok(null);
}

export async function deleteInteractionAction(interactionId: unknown, customerId: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(interactionId);
  const cid = uuidSchema.safeParse(customerId);
  if (!id.success || !cid.success) return fail("Datos inválidos.");
  const supabase = await createClient();
  const { error } = await supabase.from("customer_interactions").delete().eq("id", id.data).eq("customer_id", cid.data);
  if (error) return dbError(error);
  revalidateCustomer(cid.data);
  return ok(null);
}

const wishSchema = z.object({
  brand: z.string().trim().min(1, "Indicá la marca.").max(100),
  model: nullableText(150),
  max_price_usd: z
    .union([z.literal(""), z.coerce.number().positive("El presupuesto tiene que ser mayor a 0.").max(10_000_000)])
    .optional()
    .nullable()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  notes: nullableText(500),
});

export async function saveWishAction(customerId: unknown, input: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(customerId);
  const parsed = wishSchema.safeParse(input);
  if (!id.success) return fail("Cliente inválido.");
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Revisá los datos.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("customer_wishes")
    .insert({ ...parsed.data, customer_id: id.data, source: "panel", created_by: ctx.userId });
  if (error) return dbError(error);
  revalidateCustomer(id.data);
  return ok(null);
}

const wishStatusSchema = z.object({
  status: z.enum(["activo", "avisado", "cerrado"]),
  product_id: uuidSchema.optional().nullable(),
});

/** Marca un aviso como avisado (con el producto que se le ofreció), cerrado o lo reactiva. */
export async function setWishStatusAction(wishId: unknown, input: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("No tiene permisos.");
  const id = uuidSchema.safeParse(wishId);
  const parsed = wishStatusSchema.safeParse(input);
  if (!id.success || !parsed.success) return fail("Datos inválidos.");

  const supabase = await createClient();
  const notified = parsed.data.status === "avisado";
  const { data: wish, error } = await supabase
    .from("customer_wishes")
    .update({
      status: parsed.data.status,
      notified_at: notified ? new Date().toISOString() : null,
      notified_product_id: notified ? (parsed.data.product_id ?? null) : null,
    })
    .eq("id", id.data)
    .select("customer_id, brand, model")
    .single();
  if (error || !wish) return dbError(error ?? {});

  if (notified) {
    let productName: string | null = null;
    if (parsed.data.product_id) {
      const { data: product } = await supabase.from("products").select("name").eq("id", parsed.data.product_id).maybeSingle();
      productName = product?.name ?? null;
    }
    await supabase.from("customer_interactions").insert({
      customer_id: wish.customer_id,
      kind: "aviso",
      body: `Se le avisó${productName ? ` del ${productName}` : ""} (pedido: ${[wish.brand, wish.model].filter(Boolean).join(" ")}).`,
      product_id: parsed.data.product_id ?? null,
      created_by: ctx.userId,
    });
  }

  revalidateCustomer(wish.customer_id);
  if (parsed.data.product_id) revalidatePath(`/admin/productos/${parsed.data.product_id}`);
  return ok(null);
}
