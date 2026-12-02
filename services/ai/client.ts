import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import { serverEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptToken, deriveTokenKey, encryptToken } from "@/lib/instagram/token-crypto";
import {
  AI_CONNECTION_SETTING,
  AI_KEY_PURPOSE,
  AI_MODEL_SETTING,
  describeAiError,
  keyLast4,
  readStoredConnection,
  resolveAiKey,
  resolveAiModel,
  type AiKeySource,
  type AiStatus,
  type StoredAiConnection,
} from "@/lib/ai/connection";

/**
 * Único punto de entrada a la API de IA. Todas las funciones con IA (fichas
 * desde fotos, Instagram, guiones de reels) piden el cliente acá, así la
 * clave y el modelo se cambian desde el panel sin tocar Vercel ni redeployar.
 *
 * La clave del panel se guarda cifrada con una clave derivada de
 * SUPABASE_SERVICE_ROLE_KEY (igual que el token de Instagram): si esa clave
 * se rota, hay que volver a pegar la de la IA.
 */

export { Anthropic };
export type { AiStatus };

export class AiNotConfiguredError extends Error {
  constructor() {
    super("La IA no está conectada (falta la clave de la API).");
    this.name = "AiNotConfiguredError";
  }
}

const encryptionKey = () => deriveTokenKey(serverEnv().SUPABASE_SERVICE_ROLE_KEY, AI_KEY_PURPOSE);

type Admin = SupabaseClient<Database>;

type LoadedAiSettings = {
  key: string | null;
  source: AiKeySource | null;
  model: string;
  stored: StoredAiConnection | null;
  /** Hay una clave guardada en el panel pero no se puede descifrar (se rotó la clave del servidor). */
  unreadable: boolean;
};

async function loadAiSettings(admin: Admin): Promise<LoadedAiSettings> {
  const { data } = await admin
    .from("application_settings")
    .select("key, value")
    .in("key", [AI_CONNECTION_SETTING, AI_MODEL_SETTING]);
  const byKey = new Map((data ?? []).map((row) => [row.key, row.value]));

  const stored = readStoredConnection(byKey.get(AI_CONNECTION_SETTING));
  let panelKey: string | null = null;
  let unreadable = false;
  if (stored) {
    try {
      panelKey = decryptToken(stored.ciphertext, encryptionKey());
    } catch {
      unreadable = true;
    }
  }

  const resolved = resolveAiKey({ panelKey, envKey: process.env.ANTHROPIC_API_KEY });
  return {
    key: resolved?.key ?? null,
    source: resolved?.source ?? null,
    model: resolveAiModel({ panelModel: byKey.get(AI_MODEL_SETTING), envModel: process.env.ANTHROPIC_MODEL }),
    stored,
    unreadable,
  };
}

export async function getAiStatus(admin: Admin = createAdminClient()): Promise<AiStatus> {
  const settings = await loadAiSettings(admin);
  return {
    connected: settings.key !== null,
    source: settings.source,
    last4: settings.source === "panel" ? (settings.stored?.last4 ?? null) : settings.key ? keyLast4(settings.key) : null,
    connectedAt: settings.source === "panel" ? (settings.stored?.connected_at ?? null) : null,
    model: settings.model,
    unreadable: settings.unreadable,
  };
}

/** Atajo para las páginas: ¿se puede usar la IA? */
export async function isAiConnected(admin?: Admin): Promise<boolean> {
  return (await getAiStatus(admin)).connected;
}

/** Cliente listo para usar con el modelo elegido. Lanza AiNotConfiguredError si no hay clave. */
export async function createAiClient(admin: Admin = createAdminClient()): Promise<{ client: Anthropic; model: string }> {
  const settings = await loadAiSettings(admin);
  if (!settings.key) throw new AiNotConfiguredError();
  return { client: new Anthropic({ apiKey: settings.key }), model: settings.model };
}

/**
 * Prueba una clave con un pedido mínimo (1 token de respuesta, una fracción
 * de centavo). Confirma de una vez que la clave sirve, que la cuenta tiene
 * saldo y que puede usar el modelo elegido.
 */
export async function testAiKey(key: string, model: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const client = new Anthropic({ apiKey: key, maxRetries: 1, timeout: 20_000 });
    await client.messages.create({
      model,
      max_tokens: 1,
      messages: [{ role: "user", content: "Respondé solo: ok" }],
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      return { ok: false, error: describeAiError({ status: error.status ?? null, message: error.message }) };
    }
    return { ok: false, error: describeAiError({ status: null }) };
  }
}

/**
 * Prueba la clave en uso (la del panel o la de Vercel) con el modelo en uso,
 * o con `model` si se quiere confirmar un cambio de modelo antes de guardarlo.
 */
export async function testCurrentAiConnection(admin: Admin = createAdminClient(), model?: string) {
  const settings = await loadAiSettings(admin);
  if (!settings.key) {
    return { ok: false as const, error: "La IA no está conectada: pegá la clave para conectarla." };
  }
  return testAiKey(settings.key, model ?? settings.model);
}

export async function saveAiKey(admin: Admin, key: string, actorId: string): Promise<void> {
  const value: StoredAiConnection = {
    ciphertext: encryptToken(key, encryptionKey()),
    last4: keyLast4(key),
    connected_at: new Date().toISOString(),
    connected_by: actorId,
  };
  const { error } = await admin.from("application_settings").upsert({
    key: AI_CONNECTION_SETTING,
    value,
    description: "Clave de la API de IA (cifrada; la carga un administrador desde Configuración)",
    updated_by: actorId,
  });
  if (error) throw new Error("No se pudo guardar la clave.");
}

export async function removeAiKey(admin: Admin): Promise<void> {
  const { error } = await admin.from("application_settings").delete().eq("key", AI_CONNECTION_SETTING);
  if (error) throw new Error("No se pudo desconectar la IA.");
}

export async function saveAiModel(admin: Admin, model: string, actorId: string): Promise<void> {
  const { error } = await admin.from("application_settings").upsert({
    key: AI_MODEL_SETTING,
    value: { value: model },
    description: "Modelo de IA elegido en Configuración",
    updated_by: actorId,
  });
  if (error) throw new Error("No se pudo guardar el modelo.");
}

/** Modelo en uso (para quien necesita probar otra clave con el mismo modelo). */
export async function currentAiModel(admin: Admin = createAdminClient()): Promise<string> {
  return (await loadAiSettings(admin)).model;
}
