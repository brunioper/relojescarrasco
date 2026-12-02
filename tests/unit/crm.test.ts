import { describe, expect, it } from "vitest";
import {
  MESSAGE_TEMPLATES,
  cleanInstagram,
  firstName,
  followUpState,
  matchWish,
  phoneKey,
  renderTemplate,
  whatsappUrl,
  wishRequestSchema,
} from "@/lib/crm";

describe("teléfono", () => {
  it("reconoce a la misma persona con distintos formatos (igual que la base)", () => {
    expect(phoneKey("099 123 456")).toBe("99123456");
    expect(phoneKey("+598 99 123 456")).toBe("99123456");
    expect(phoneKey("59899123456")).toBe("99123456");
    expect(phoneKey("")).toBeNull();
    expect(phoneKey(null)).toBeNull();
  });

  it("arma el link de WhatsApp con el código de Uruguay", () => {
    expect(whatsappUrl("099 123 456")).toBe("https://wa.me/59899123456");
    expect(whatsappUrl("+598 99 123 456")).toBe("https://wa.me/59899123456");
    expect(whatsappUrl("+54 9 11 1234 5678")).toBe("https://wa.me/5491112345678");
    expect(whatsappUrl("099123456", "Hola Ana")).toBe("https://wa.me/59899123456?text=Hola%20Ana");
    expect(whatsappUrl("123")).toBeNull();
    expect(whatsappUrl(null)).toBeNull();
  });
});

describe("Instagram y nombre", () => {
  it("limpia @, links y mayúsculas", () => {
    expect(cleanInstagram("@Ana.Perez")).toBe("ana.perez");
    expect(cleanInstagram("https://www.instagram.com/ana_perez/")).toBe("ana_perez");
    expect(cleanInstagram("no vale con espacios")).toBeNull();
    expect(cleanInstagram("")).toBeNull();
  });

  it("primer nombre", () => {
    expect(firstName("  Ana  María Pérez ")).toBe("Ana");
  });
});

describe("seguimientos", () => {
  it("vencido, hoy o próximo", () => {
    expect(followUpState("2026-11-20", "2026-11-23")).toBe("vencido");
    expect(followUpState("2026-11-23", "2026-11-23")).toBe("hoy");
    expect(followUpState("2026-11-30", "2026-11-23")).toBe("proximo");
    expect(followUpState(null, "2026-11-23")).toBeNull();
  });
});

describe("avisame cuando llegue: coincidencias", () => {
  const submariner = {
    brand: "Rolex",
    name: "Rolex Submariner Date",
    model: "Submariner",
    reference_number: "16610",
    listing_price_usd: 9500,
  };

  it("coincide por marca y modelo, sin importar mayúsculas ni tildes", () => {
    expect(matchWish({ brand: "rolex", model: "submariner", max_price_usd: null }, submariner)).toEqual({
      match: true,
      overBudget: false,
    });
    expect(matchWish({ brand: "ROLEX", model: null, max_price_usd: null }, submariner).match).toBe(true);
  });

  it("acepta la referencia como modelo", () => {
    expect(matchWish({ brand: "Rolex", model: "16610", max_price_usd: null }, submariner).match).toBe(true);
  });

  it("no coincide con otra marca u otro modelo", () => {
    expect(matchWish({ brand: "Omega", model: null, max_price_usd: null }, submariner).match).toBe(false);
    expect(matchWish({ brand: "Rolex", model: "Datejust", max_price_usd: null }, submariner).match).toBe(false);
  });

  it("presupuesto: hasta 15 % por encima se avisa marcado; más, no", () => {
    expect(matchWish({ brand: "Rolex", model: "Submariner", max_price_usd: 10000 }, submariner)).toEqual({
      match: true,
      overBudget: false,
    });
    expect(matchWish({ brand: "Rolex", model: "Submariner", max_price_usd: 9000 }, submariner)).toEqual({
      match: true,
      overBudget: true,
    });
    expect(matchWish({ brand: "Rolex", model: "Submariner", max_price_usd: 7000 }, submariner).match).toBe(false);
  });

  it("no repite la marca como palabra del modelo", () => {
    expect(matchWish({ brand: "Omega", model: "Omega Seamaster", max_price_usd: null }, {
      brand: "Omega",
      name: "Seamaster 300",
    }).match).toBe(true);
  });
});

describe("plantillas", () => {
  it("completa nombre, producto, precio y link", () => {
    const text = renderTemplate(MESSAGE_TEMPLATES.find((t) => t.id === "llego")!.text, {
      nombre: "Ana",
      producto: "Rolex Submariner",
      precio: "US$ 9.500",
      link: "https://www.relojescarrasco.com/catalogo/rolex-submariner",
    });
    expect(text).toContain("Hola Ana,");
    expect(text).toContain("Rolex Submariner a US$ 9.500");
    expect(text).toContain("https://www.relojescarrasco.com/catalogo/rolex-submariner");
    expect(text).not.toMatch(/\{\w+\}/);
  });

  it("sin precio ni link no deja huecos", () => {
    const text = renderTemplate(MESSAGE_TEMPLATES.find((t) => t.id === "consulta")!.text, {
      nombre: "Ana",
      producto: "Omega",
    });
    expect(text).toContain("está disponible.");
    expect(text).not.toMatch(/\{\w+\}/);
    expect(text).not.toMatch(/ {2}/);
  });
});

describe("formulario público de aviso", () => {
  it("acepta lo mínimo y limpia vacíos", () => {
    const parsed = wishRequestSchema.parse({ full_name: " Ana ", brand: "Rolex", phone: "", max_price_usd: "" });
    expect(parsed).toMatchObject({ full_name: "Ana", brand: "Rolex", phone: null, max_price_usd: null });
  });

  it("convierte el presupuesto a número y rechaza negativos", () => {
    expect(wishRequestSchema.parse({ full_name: "A", brand: "R", max_price_usd: "5000" }).max_price_usd).toBe(5000);
    expect(wishRequestSchema.safeParse({ full_name: "A", brand: "R", max_price_usd: "-1" }).success).toBe(false);
  });

  it("pide nombre y marca", () => {
    expect(wishRequestSchema.safeParse({ full_name: "", brand: "Rolex" }).success).toBe(false);
    expect(wishRequestSchema.safeParse({ full_name: "Ana", brand: " " }).success).toBe(false);
  });
});
