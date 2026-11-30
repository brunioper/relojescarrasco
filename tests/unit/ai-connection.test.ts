import { describe, expect, it } from "vitest";
import {
  AI_KEY_PURPOSE,
  apiKeyFormatError,
  describeAiError,
  isSelectableModel,
  maskedKey,
  normalizeApiKey,
  readStoredConnection,
  resolveAiKey,
  resolveAiModel,
} from "@/lib/ai/connection";
import { DEFAULT_AI_MODEL } from "@/lib/ai/product-suggestion";
import { decryptToken, deriveTokenKey, encryptToken } from "@/lib/instagram/token-crypto";

const validKey = `sk-ant-api03-${"a".repeat(80)}-wxyz`;

describe("clave pegada en el panel", () => {
  it("limpia espacios, saltos de línea y comillas del copiado", () => {
    expect(normalizeApiKey(`  "${validKey}"\n`)).toBe(validKey);
    expect(normalizeApiKey(`sk-ant-api03-abc\n def`)).toBe("sk-ant-api03-abcdef");
  });

  it("acepta una clave con la forma correcta", () => {
    expect(apiKeyFormatError(validKey)).toBeNull();
  });

  it("rechaza lo que no es una clave de Anthropic, explicando qué hacer", () => {
    expect(apiKeyFormatError("")).toMatch(/Pegá/);
    expect(apiKeyFormatError("sk-proj-1234567890abcdefghijklmnopqrstuvwxyz")).toMatch(/sk-ant-/);
    expect(apiKeyFormatError("sk-ant-api03-corta")).toMatch(/incompleta/);
    expect(apiKeyFormatError(`sk-ant-admin01-${"b".repeat(60)}`)).toMatch(/administración/);
  });

  it("solo se muestran los últimos 4 caracteres", () => {
    expect(maskedKey("wxyz")).toBe("sk-ant-…wxyz");
    expect(maskedKey("")).toBe("sk-ant-…");
  });
});

describe("de dónde sale la clave", () => {
  it("manda la del panel sobre la de Vercel", () => {
    expect(resolveAiKey({ panelKey: "panel", envKey: "vercel" })).toEqual({ key: "panel", source: "panel" });
  });

  it("si no hay en el panel, usa la de Vercel", () => {
    expect(resolveAiKey({ panelKey: null, envKey: " vercel " })).toEqual({ key: "vercel", source: "vercel" });
  });

  it("sin ninguna, la IA no está conectada", () => {
    expect(resolveAiKey({ panelKey: null, envKey: undefined })).toBeNull();
    expect(resolveAiKey({ panelKey: null, envKey: "  " })).toBeNull();
  });
});

describe("modelo", () => {
  it("usa el elegido en el panel si es uno de la lista", () => {
    expect(resolveAiModel({ panelModel: { value: "claude-haiku-4-5" }, envModel: "claude-sonnet-4-6" })).toBe(
      "claude-haiku-4-5"
    );
  });

  it("ignora un valor guardado desconocido y cae a ANTHROPIC_MODEL o al de siempre", () => {
    expect(resolveAiModel({ panelModel: { value: "gpt-4" }, envModel: "claude-sonnet-4-6" })).toBe("claude-sonnet-4-6");
    expect(resolveAiModel({ panelModel: null, envModel: undefined })).toBe(DEFAULT_AI_MODEL);
  });

  it("el modelo por defecto se puede elegir en el panel", () => {
    expect(isSelectableModel(DEFAULT_AI_MODEL)).toBe(true);
    expect(isSelectableModel("otro")).toBe(false);
  });
});

describe("lo guardado en la base", () => {
  it("lee una conexión válida y descarta basura", () => {
    expect(readStoredConnection({ ciphertext: "v1.a.b.c", last4: "wxyz", connected_at: "2026-11-23", connected_by: "u" })).toEqual({
      ciphertext: "v1.a.b.c",
      last4: "wxyz",
      connected_at: "2026-11-23",
      connected_by: "u",
    });
    expect(readStoredConnection(null)).toBeNull();
    expect(readStoredConnection({ value: "sk-ant-..." })).toBeNull();
    expect(readStoredConnection([])).toBeNull();
  });

  it("la clave cifrada vuelve igual y no se puede abrir con la clave de Instagram", () => {
    const secret = "y".repeat(40);
    const aiKey = deriveTokenKey(secret, AI_KEY_PURPOSE);
    const igKey = deriveTokenKey(secret);
    const ciphertext = encryptToken(validKey, aiKey);
    expect(ciphertext).not.toContain("sk-ant");
    expect(decryptToken(ciphertext, aiKey)).toBe(validKey);
    expect(() => decryptToken(ciphertext, igKey)).toThrow();
  });
});

describe("errores de la API en palabras simples", () => {
  it("sin saldo, aunque venga como 400", () => {
    expect(describeAiError({ status: 400, message: "Your credit balance is too low to access the Anthropic API." })).toMatch(
      /saldo/
    );
  });

  it("clave inválida, sin permiso, modelo sin acceso y límite", () => {
    expect(describeAiError({ status: 401 })).toMatch(/no es válida/);
    expect(describeAiError({ status: 403 })).toMatch(/permiso/);
    expect(describeAiError({ status: 404 })).toMatch(/modelo/);
    expect(describeAiError({ status: 429 })).toMatch(/límite/);
  });

  it("caída de Anthropic y sin conexión", () => {
    expect(describeAiError({ status: 529 })).toMatch(/problemas/);
    expect(describeAiError({ status: null })).toMatch(/conectar/);
  });
});
