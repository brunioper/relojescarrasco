import { DEFAULT_AI_MODEL } from "@/lib/ai/product-suggestion";

/**
 * Conexión con la API de IA (lógica pura, sin red ni base): modelos que se
 * pueden elegir en el panel, de dónde sale la clave y cómo explicar los
 * errores de la API en palabras simples.
 *
 * La clave se puede cargar de dos formas:
 *  - En el panel (Configuración → Inteligencia artificial): se guarda cifrada.
 *  - En Vercel, como variable ANTHROPIC_API_KEY (la forma original).
 * Si están las dos, manda la del panel: es la que la persona cargó a propósito.
 */

export const AI_MODEL_OPTIONS = [
  {
    id: "claude-opus-4-8",
    label: "Opus: el más preciso",
    hint: "Recomendado. Lee mejor referencias y esferas. Unos US$ 0,02 a 0,05 por ficha.",
  },
  {
    id: "claude-sonnet-4-6",
    label: "Sonnet: equilibrado",
    hint: "Casi tan preciso y algo más barato. Unos US$ 0,015 a 0,03 por ficha.",
  },
  {
    id: "claude-haiku-4-5",
    label: "Haiku: el más económico",
    hint: "Unas 5 veces más barato que Opus, a costa de algo de precisión. Menos de 1 centavo por ficha.",
  },
] as const;

export type AiModelId = (typeof AI_MODEL_OPTIONS)[number]["id"];

export function isSelectableModel(value: unknown): value is AiModelId {
  return AI_MODEL_OPTIONS.some((option) => option.id === value);
}

/** Claves de application_settings que usa la conexión. */
export const AI_CONNECTION_SETTING = "ai_connection";
export const AI_MODEL_SETTING = "ai_model";

/** Propósito de cifrado (separa esta clave de la del token de Instagram). */
export const AI_KEY_PURPOSE = "anthropic-api-key";

/** Lo que se guarda en la base: la clave cifrada y datos para mostrar, nunca la clave en claro. */
export type StoredAiConnection = {
  ciphertext: string;
  last4: string;
  connected_at: string;
  connected_by: string | null;
};

export function readStoredConnection(raw: unknown): StoredAiConnection | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.ciphertext !== "string" || !r.ciphertext) return null;
  return {
    ciphertext: r.ciphertext,
    last4: typeof r.last4 === "string" ? r.last4 : "",
    connected_at: typeof r.connected_at === "string" ? r.connected_at : "",
    connected_by: typeof r.connected_by === "string" ? r.connected_by : null,
  };
}

/** Limpia lo pegado: espacios, saltos de línea y comillas que se cuelan al copiar. */
export function normalizeApiKey(raw: string): string {
  return raw.trim().replace(/^["'`]+|["'`]+$/g, "").replace(/\s+/g, "");
}

/** Chequeo de forma (no de validez): evita pegar otra cosa por error. */
export function apiKeyFormatError(key: string): string | null {
  if (!key) return "Pegá la clave.";
  if (key.startsWith("sk-ant-admin")) {
    return "Esa es una clave de administración. Creá una clave común en API Keys → Create Key.";
  }
  if (!key.startsWith("sk-ant-")) {
    return "Esa no parece una clave de Anthropic: empieza con «sk-ant-». Copiala de nuevo desde console.anthropic.com → API Keys.";
  }
  if (key.length < 40) return "La clave parece incompleta. Copiala de nuevo con el botón de copiar.";
  return null;
}

export function keyLast4(key: string): string {
  return key.slice(-4);
}

/** "sk-ant-…a1b2": lo único que se muestra de una clave. */
export function maskedKey(last4: string): string {
  return last4 ? `sk-ant-…${last4}` : "sk-ant-…";
}

export type AiKeySource = "panel" | "vercel";

/** Estado para mostrar en el panel. Nunca incluye la clave. */
export type AiStatus = {
  connected: boolean;
  source: AiKeySource | null;
  last4: string | null;
  connectedAt: string | null;
  model: string;
  /** Hay una clave guardada en el panel que ya no se puede descifrar. */
  unreadable: boolean;
};

export function resolveAiKey(input: {
  panelKey: string | null;
  envKey: string | undefined;
}): { key: string; source: AiKeySource } | null {
  if (input.panelKey) return { key: input.panelKey, source: "panel" };
  const env = input.envKey?.trim();
  if (env) return { key: env, source: "vercel" };
  return null;
}

/** Modelo: el elegido en el panel, si no ANTHROPIC_MODEL, si no el de siempre. */
export function resolveAiModel(input: { panelModel: unknown; envModel: string | undefined }): string {
  if (input.panelModel && typeof input.panelModel === "object" && !Array.isArray(input.panelModel)) {
    const value = (input.panelModel as Record<string, unknown>).value;
    if (isSelectableModel(value)) return value;
  }
  return input.envModel?.trim() || DEFAULT_AI_MODEL;
}

export function modelLabel(model: string): string {
  return AI_MODEL_OPTIONS.find((option) => option.id === model)?.label.split(":")[0] ?? model;
}

/**
 * Explica un error de la API en palabras simples. Recibe lo mínimo
 * (código y mensaje) para no depender del SDK.
 */
export function describeAiError(error: { status?: number | null; message?: string | null }): string {
  const message = error.message ?? "";
  if (/credit balance|billing|purchase credits/i.test(message)) {
    return "La cuenta de Anthropic no tiene saldo. Cargá crédito en console.anthropic.com → Billing y probá de nuevo.";
  }
  switch (error.status) {
    case 401:
      return "La clave no es válida (o fue borrada). Creá una nueva en console.anthropic.com → API Keys y pegala acá.";
    case 403:
      return "La clave no tiene permiso para usar la IA. Revisá que sea una clave común (no de administración) y que la organización esté activa.";
    case 404:
      return "Esta cuenta no tiene acceso al modelo elegido. Probá con otro modelo.";
    case 413:
      return "Las fotos son demasiado pesadas para la IA. Probá con menos fotos.";
    case 429:
      return "Se superó el límite de uso de la cuenta de Anthropic por ahora (o el límite mensual que pusiste en Billing → Limits). Probá en un minuto.";
    case 500:
    case 502:
    case 503:
    case 529:
      return "Anthropic tiene problemas en este momento. Probá de nuevo en unos minutos.";
    default:
      break;
  }
  if (error.status === undefined || error.status === null) {
    return "No se pudo conectar con Anthropic. Revisá la conexión y probá de nuevo.";
  }
  return "La IA devolvió un error inesperado. Probá de nuevo en unos minutos.";
}
