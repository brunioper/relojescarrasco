"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminAction } from "@/lib/auth/session";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { createAdminClient } from "@/lib/supabase/admin";
import { apiKeyFormatError, isSelectableModel, keyLast4, normalizeApiKey } from "@/lib/ai/connection";
import {
  currentAiModel,
  getAiStatus,
  removeAiKey,
  saveAiKey,
  saveAiModel,
  testAiKey,
  testCurrentAiConnection,
} from "@/services/ai/client";

/**
 * Conexión de la IA desde el panel (Configuración → Inteligencia artificial).
 * Solo administradores. La clave se prueba ANTES de guardarse y nunca vuelve
 * al navegador: solo se muestran sus últimos 4 caracteres.
 */

const AI_PATHS = ["/admin/configuracion", "/admin/productos", "/admin/instagram", "/admin/videos"];
const revalidateAi = () => AI_PATHS.forEach((path) => revalidatePath(path, "layout"));

const connectSchema = z.object({
  key: z.string().max(400),
  model: z.string().max(60).optional(),
});

/** Prueba la clave pegada y, si funciona, la guarda cifrada. */
export async function connectAiAction(input: unknown): Promise<ActionResult<{ last4: string }>> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("Solo un administrador puede conectar la IA.");

  const parsed = connectSchema.safeParse(input);
  if (!parsed.success) return fail("No se pudo leer la clave.");

  const key = normalizeApiKey(parsed.data.key);
  const formatError = apiKeyFormatError(key);
  if (formatError) return fail(formatError);

  const admin = createAdminClient();
  const model = isSelectableModel(parsed.data.model) ? parsed.data.model : await currentAiModel(admin);

  const test = await testAiKey(key, model);
  if (!test.ok) return fail(test.error);

  try {
    await saveAiKey(admin, key, ctx.userId);
    if (isSelectableModel(parsed.data.model)) await saveAiModel(admin, model, ctx.userId);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "No se pudo guardar la clave.");
  }

  revalidateAi();
  return ok({ last4: keyLast4(key) });
}

/** Hace un pedido mínimo con la clave y el modelo en uso. */
export async function testAiAction(): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("Solo un administrador puede probar la conexión.");
  const result = await testCurrentAiConnection(createAdminClient());
  return result.ok ? ok(null) : fail(result.error);
}

/** Cambia el modelo. Si la IA ya está conectada, primero confirma que la cuenta puede usarlo. */
export async function setAiModelAction(input: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("Solo un administrador puede cambiar el modelo.");

  const model = z.object({ model: z.string().max(60) }).safeParse(input);
  if (!model.success || !isSelectableModel(model.data.model)) return fail("Modelo desconocido.");

  const admin = createAdminClient();
  if ((await getAiStatus(admin)).connected) {
    // Se prueba la clave en uso con el modelo nuevo antes de cambiarlo.
    const test = await testCurrentAiConnection(admin, model.data.model);
    if (!test.ok) return fail(test.error);
  }

  try {
    await saveAiModel(admin, model.data.model, ctx.userId);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "No se pudo guardar el modelo.");
  }
  revalidateAi();
  return ok(null);
}

/** Borra la clave guardada en el panel (la de Vercel, si existe, no se toca). */
export async function disconnectAiAction(): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("Solo un administrador puede desconectar la IA.");
  try {
    await removeAiKey(createAdminClient());
  } catch (error) {
    return fail(error instanceof Error ? error.message : "No se pudo desconectar la IA.");
  }
  revalidateAi();
  return ok(null);
}

const budgetSchema = z.object({
  budget: z.coerce.number().min(0, "El tope no puede ser negativo.").max(500, "El tope máximo es US$ 500."),
});

/** Tope de gasto mensual (compartido por todas las funciones con IA). */
export async function setAiBudgetAction(input: unknown): Promise<ActionResult> {
  const ctx = await requireAdminAction();
  if (!ctx) return fail("Solo un administrador puede cambiar el tope.");

  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Tope inválido.");

  const { error } = await createAdminClient().from("application_settings").upsert({
    key: "ai_monthly_budget_usd",
    value: { value: parsed.data.budget },
    updated_by: ctx.userId,
  });
  if (error) return fail("No se pudo guardar el tope.");
  revalidateAi();
  return ok(null);
}
