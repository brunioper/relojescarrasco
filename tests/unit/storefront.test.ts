import { describe, expect, it } from "vitest";
import { PRODUCTION_SITE_URL, resolveSiteUrl } from "@/lib/site";
import { parseCatalogueParams, priceRangeValue } from "@/lib/catalogue-params";
import {
  buildInquiryMessage,
  inquiryProductLabel,
  instagramDmUrl,
  instagramUsernameFromUrl,
} from "@/lib/inquiry";
import { buildSellWatchMessage, validateSellWatch } from "@/lib/sell-watch";

describe("URL canónica del sitio", () => {
  it("en producción ignora dominios *.vercel.app y usa el dominio propio", () => {
    expect(
      resolveSiteUrl({
        envUrl: "https://relojescarrasco.vercel.app",
        settingsUrl: null,
        vercelEnv: "production",
      })
    ).toBe(PRODUCTION_SITE_URL);
    expect(
      resolveSiteUrl({
        envUrl: "https://relojescarrasco.vercel.app",
        settingsUrl: "https://relojescarrasco.vercel.app/",
        vercelEnv: "production",
      })
    ).toBe(PRODUCTION_SITE_URL);
  });

  it("en producción respeta un dominio propio configurado", () => {
    expect(
      resolveSiteUrl({
        envUrl: "https://relojescarrasco.vercel.app",
        settingsUrl: "https://www.relojescarrasco.com/",
        vercelEnv: "production",
      })
    ).toBe("https://www.relojescarrasco.com");
    expect(
      resolveSiteUrl({ envUrl: "https://otro-dominio.uy", settingsUrl: "", vercelEnv: "production" })
    ).toBe("https://otro-dominio.uy");
  });

  it("en preview usa la URL del propio despliegue y en local, localhost", () => {
    expect(
      resolveSiteUrl({ envUrl: "https://rama-abc.vercel.app", settingsUrl: null, vercelEnv: "preview" })
    ).toBe("https://rama-abc.vercel.app");
    expect(resolveSiteUrl({ envUrl: undefined, settingsUrl: null, vercelEnv: undefined })).toBe(
      "http://localhost:3000"
    );
  });

  it("descarta valores que no son URLs", () => {
    expect(
      resolveSiteUrl({ envUrl: "no-es-una-url", settingsUrl: "tampoco", vercelEnv: "production" })
    ).toBe(PRODUCTION_SITE_URL);
  });
});

describe("filtros del catálogo desde la URL", () => {
  it("lee filtros válidos", () => {
    const filters = parseCatalogueParams({
      q: " rolex ",
      marca: "Rolex",
      movimiento: "automatico",
      material: "Acero",
      tamano: "37-39",
      min: "1000",
      max: "3000",
      caja: "1",
      papeles: "1",
      tipo: "reloj",
      orden: "price_asc",
      pagina: "2",
    });
    expect(filters).toMatchObject({
      q: "rolex",
      brand: "Rolex",
      movement: "automatico",
      material: "Acero",
      size: "37-39",
      minPrice: 1000,
      maxPrice: 3000,
      box: true,
      docs: true,
      category: "reloj",
      sort: "price_asc",
      page: 2,
    });
  });

  it("descarta valores inválidos en lugar de romper la consulta", () => {
    const filters = parseCatalogueParams({
      movimiento: "nuclear",
      tamano: "gigante",
      min: "abc",
      max: "-5",
      tipo: "auto",
      estado: "vendido",
      orden: "random",
      pagina: "-3",
      marca: ["a", "b"],
    });
    expect(filters.movement).toBeUndefined();
    expect(filters.size).toBeUndefined();
    expect(filters.minPrice).toBeUndefined();
    expect(filters.maxPrice).toBeUndefined();
    expect(filters.category).toBeUndefined();
    expect(filters.status).toBeUndefined();
    expect(filters.brand).toBeUndefined();
    expect(filters.sort).toBe("newest");
    expect(filters.page).toBe(1);
  });

  it("sin parámetros devuelve los valores por defecto", () => {
    expect(parseCatalogueParams({})).toMatchObject({ sort: "newest", page: 1 });
  });

  it("reconoce los rangos de precio predefinidos", () => {
    expect(priceRangeValue(1000, 3000)).toBe("1000-3000");
    expect(priceRangeValue(undefined, 1000)).toBe("hasta-1000");
    expect(priceRangeValue(7000, undefined)).toBe("7000-mas");
    expect(priceRangeValue(1234, 5678)).toBeNull();
    expect(priceRangeValue(undefined, undefined)).toBeNull();
  });
});

describe("mensaje de consulta por un producto", () => {
  it("no repite marca ni modelo si ya están en el nombre", () => {
    expect(
      inquiryProductLabel({
        brand: "Rolex",
        name: "Rolex Datejust 36",
        model: "Datejust",
        referenceNumber: "16233",
      })
    ).toBe("Rolex Datejust 36 (ref. 16233)");
  });

  it("agrega marca y modelo cuando el nombre no los incluye", () => {
    expect(inquiryProductLabel({ brand: "Omega", name: "Reloj de buceo", model: "Seamaster" })).toBe(
      "Omega Reloj de buceo Seamaster"
    );
  });

  it("incluye el link del producto en una línea aparte", () => {
    const message = buildInquiryMessage(
      { brand: "Tudor", name: "Tudor Black Bay 58", model: "Black Bay 58" },
      "https://www.relojescarrasco.com/catalogo/tudor-black-bay-58"
    );
    expect(message).toContain("me interesa el Tudor Black Bay 58 que vi en la web");
    expect(message.split("\n")[1]).toBe(
      "https://www.relojescarrasco.com/catalogo/tudor-black-bay-58"
    );
  });

  it("interpreta la URL de perfil de Instagram", () => {
    expect(instagramUsernameFromUrl("https://www.instagram.com/relojes_carrasco/")).toBe(
      "relojes_carrasco"
    );
    expect(instagramUsernameFromUrl("https://instagram.com/relojes.carrasco?hl=es")).toBe(
      "relojes.carrasco"
    );
    expect(instagramUsernameFromUrl("https://ejemplo.com/relojes_carrasco")).toBeNull();
    expect(instagramUsernameFromUrl("")).toBeNull();
    expect(instagramDmUrl("relojes_carrasco")).toBe("https://ig.me/m/relojes_carrasco");
    expect(instagramDmUrl("relojes_carrasco", "Hola, ¿sigue disponible?\nhttps://x.uy/catalogo/a")).toBe(
      "https://ig.me/m/relojes_carrasco?text=Hola%2C%20%C2%BFsigue%20disponible%3F%0Ahttps%3A%2F%2Fx.uy%2Fcatalogo%2Fa"
    );
  });
});

describe("formulario «Vendé tu reloj»", () => {
  const base = {
    name: "Ana",
    brand: "Omega",
    model: "Seamaster",
    hasBox: true,
    hasPapers: false,
  };

  it("exige nombre, marca y modelo", () => {
    expect(validateSellWatch({ ...base, name: " " })).toMatch(/nombre/);
    expect(validateSellWatch({ ...base, brand: "" })).toMatch(/marca/);
    expect(validateSellWatch({ ...base, model: "" })).toMatch(/modelo/);
    expect(validateSellWatch(base)).toBeNull();
  });

  it("arma un mensaje ordenado y omite los campos vacíos", () => {
    const message = buildSellWatchMessage({
      ...base,
      reference: "2531.80",
      year: "",
      condition: "Muy buen estado",
      comments: "  ",
    });
    expect(message).toBe(
      [
        "Hola, soy Ana. Quiero vender un reloj:",
        "• Marca: Omega",
        "• Modelo: Seamaster",
        "• Referencia: 2531.80",
        "• Estado: Muy buen estado",
        "• Caja: sí",
        "• Papeles: no",
        "Les envío las fotos a continuación.",
      ].join("\n")
    );
  });
});

describe("WhatsApp de las consultas", () => {
  it("convierte celulares uruguayos al formato de wa.me", async () => {
    const { toWhatsAppNumber, isPlausiblePhone, whatsAppChatUrl } = await import("@/lib/phone");
    expect(toWhatsAppNumber("099 123 456")).toBe("59899123456");
    expect(toWhatsAppNumber("99123456")).toBe("59899123456");
    expect(toWhatsAppNumber("+598 99 123 456")).toBe("59899123456");
    expect(toWhatsAppNumber("00598 99 123 456")).toBe("59899123456");
    expect(toWhatsAppNumber("+54 9 11 2345 6789")).toBe("5491123456789");
    expect(isPlausiblePhone("099 123 456")).toBe(true);
    expect(isPlausiblePhone("1234")).toBe(false);
    expect(whatsAppChatUrl("099123456", "Hola Ana")).toBe("https://wa.me/59899123456?text=Hola%20Ana");
  });

  it("el mensaje de 'Vendé tu reloj' guardado no promete fotos en el mismo chat", () => {
    const message = buildSellWatchMessage(
      { name: "Ana", brand: "Omega", model: "Seamaster", hasBox: true, hasPapers: false },
      { photosLine: false }
    );
    expect(message).not.toContain("fotos");
  });
});

describe("Validación de consultas", () => {
  it("exige nombre y un WhatsApp razonable", async () => {
    const { inquirySchema } = await import("@/lib/validation/schemas");
    expect(inquirySchema.safeParse({ kind: "contacto", name: "Ana", phone: "099 123 456" }).success).toBe(true);
    expect(inquirySchema.safeParse({ kind: "contacto", name: "", phone: "099 123 456" }).success).toBe(false);
    expect(inquirySchema.safeParse({ kind: "contacto", name: "Ana", phone: "12" }).success).toBe(false);
    expect(inquirySchema.safeParse({ kind: "spam", name: "Ana", phone: "099 123 456" }).success).toBe(false);
  });
});

describe("SEO: páginas por marca", () => {
  it("arma URLs limpias para cada marca", async () => {
    const { brandSlug, brandPath, brandTitle, brandDescription } = await import("@/lib/seo");
    expect(brandSlug("TAG Heuer")).toBe("tag-heuer");
    expect(brandSlug("Patek Philippe")).toBe("patek-philippe");
    expect(brandSlug("Universal Genève")).toBe("universal-geneve");
    expect(brandSlug("A. Lange & Söhne")).toBe("a-lange-y-sohne");
    expect(brandPath("Omega")).toBe("/relojes/omega");
    expect(brandTitle("Rolex")).toBe("Relojes Rolex en Uruguay");
    expect(brandDescription("Omega", 3)).toContain("3 relojes Omega disponibles");
    expect(brandDescription("Omega", 0)).toContain("todo Uruguay");
  });
});

describe("Slider de portada", () => {
  it("toma el 2º, 3º y 4º más caros, siempre de marcas distintas", async () => {
    const { pickHeroSlides } = await import("@/lib/hero");
    const rows = [
      { id: 1, brand: "Rolex" },
      { id: 2, brand: "Omega" },
      { id: 3, brand: "Omega" },
      { id: 4, brand: "TAG Heuer" },
      { id: 5, brand: "Tag Heuer" },
      { id: 6, brand: "Longines" },
      { id: 7, brand: "Seiko" },
    ];
    expect(pickHeroSlides(rows).map((r) => r.id)).toEqual([2, 4, 6]);
    // El más caro no entra aunque su marca no se repita después.
    expect(pickHeroSlides(rows).some((r) => r.id === 1)).toBe(false);
    expect(pickHeroSlides([{ id: 1, brand: "Rolex" }]).map((r) => r.id)).toEqual([1]);
    expect(pickHeroSlides([])).toEqual([]);
    expect(pickHeroSlides([{ id: 1, brand: "Rolex" }, { id: 2, brand: "Omega" }]).map((r) => r.id)).toEqual([2]);
  });
});

describe("Nuevo ingreso", () => {
  it("dice hace cuánto llegó, solo si es reciente", async () => {
    const { publishedAgo } = await import("@/lib/product-highlights");
    const now = new Date(2026, 11, 3, 15, 0);
    expect(publishedAgo(new Date(2026, 11, 3, 9, 0).toISOString(), now)).toBe("hoy");
    expect(publishedAgo(new Date(2026, 11, 2, 23, 0).toISOString(), now)).toBe("ayer");
    expect(publishedAgo(new Date(2026, 10, 30, 12, 0).toISOString(), now)).toBe("hace 3 días");
    expect(publishedAgo(new Date(2026, 10, 12, 12, 0).toISOString(), now)).toBe("hace 3 semanas");
    expect(publishedAgo(new Date(2026, 8, 1).toISOString(), now)).toBeNull();
    expect(publishedAgo(null, now)).toBeNull();
  });
});

describe("Promociones", () => {
  const base = {
    id: "p1",
    name: "Navidad",
    headline: null,
    percentOff: 10,
    startsAt: "2026-12-10T03:00:00.000Z",
    endsAt: "2026-12-25T03:00:00.000Z",
    appliesToAllWatches: false,
    productIds: ["w1"],
  };
  const during = Date.parse("2026-12-20T12:00:00.000Z");

  it("calcula el precio promocional redondeado al dólar, igual que la base", async () => {
    const { promoPriceUsd } = await import("@/lib/promo");
    expect(promoPriceUsd(1300, 10)).toBe(1170);
    expect(promoPriceUsd(455, 15)).toBe(387);
  });

  it("solo aplica a los relojes elegidos y entre las fechas", async () => {
    const { promoFor } = await import("@/lib/promo");
    const w1 = { id: "w1", category: "reloj", price_usd: 1300 };
    const w2 = { id: "w2", category: "reloj", price_usd: 900 };
    expect(promoFor(base, w1, during)).toMatchObject({ price: 1170, list: 1300, savings: 130, percentOff: 10 });
    expect(promoFor(base, w2, during)).toBeNull();
    expect(promoFor(base, w1, Date.parse("2026-12-09T12:00:00.000Z"))).toBeNull();
    expect(promoFor(base, w1, Date.parse("2026-12-25T03:00:00.000Z"))).toBeNull();
    const all = { ...base, appliesToAllWatches: true, productIds: [] };
    expect(promoFor(all, w2, during)?.price).toBe(810);
    expect(promoFor(all, { id: "a1", category: "accesorio", price_usd: 40 }, during)).toBeNull();
  });

  it("arma la cuenta regresiva", async () => {
    const { formatCountdown } = await import("@/lib/promo");
    expect(formatCountdown((2 * 86400 + 4 * 3600 + 12 * 60 + 9) * 1000)).toBe("2d 04:12:09");
    expect(formatCountdown(59_000)).toBe("00:00:59");
    expect(formatCountdown(-5)).toBe("00:00:00");
  });
});
