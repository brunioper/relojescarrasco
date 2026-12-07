import { expect, test } from "@playwright/test";

/**
 * Sitio público — requiere Supabase local con seed (supabase db reset).
 */

test.describe("catálogo público", () => {
  test("la portada lleva al catálogo, con precios en formato USD (UYU aprox.)", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Relojes originales");
    await expect(page.getByRole("heading", { name: "Disponibles ahora" })).toBeVisible();
    // En el celular el destacado del encabezado se oculta: cuenta el primero visible.
    await expect(page.locator('main a[href^="/catalogo/"]:visible').first()).toBeVisible();

    await page.getByRole("link", { name: /Ver (el catálogo|todos los relojes)/ }).first().click();
    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Catálogo");

    // Precio del catálogo: "US$ 5.200 ($ ... UYU aprox.)"
    const priceText = page.locator("main p", { hasText: /US\$ [\d.,]+/ }).first();
    await expect(priceText).toBeVisible();
    await expect(page.locator("text=/UYU aprox\\./").first()).toBeVisible();
  });

  test("el catálogo lista solo relojes disponibles publicados", async ({ page }) => {
    await page.goto("/catalogo");

    await expect(page.getByRole("link", { name: /Rolex Datejust 36/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Omega Seamaster/ })).toBeVisible();

    // Vendidos, archivados y sin publicar NO aparecen.
    await expect(page.getByText("Longines Conquest Heritage")).toHaveCount(0);
    await expect(page.getByText("Citizen Eco-Drive Titanium")).toHaveCount(0);
    await expect(page.getByText("Festina cronógrafo")).toHaveCount(0);
    await expect(page.getByText("Orient Bambino V4")).toHaveCount(0);
  });

  test("búsqueda y filtros funcionan por URL (server-side)", async ({ page }) => {
    await page.goto("/catalogo?q=rolex");
    await expect(page.getByRole("link", { name: /Rolex Datejust/ })).toBeVisible();
    // Solo resultados (el pie tiene links "Relojes por marca").
    await expect(page.locator("main").getByRole("link", { name: /Omega/ })).toHaveCount(0);

    await page.goto("/catalogo?marca=Tissot");
    await expect(page.getByRole("link", { name: /Tissot PRX/ })).toBeVisible();

    await page.goto("/catalogo?min=3000");
    await expect(page.getByRole("link", { name: /Rolex Datejust/ })).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: /Tissot PRX/ })).toHaveCount(0);
  });

  test("la página de detalle muestra precio, especificaciones y WhatsApp", async ({ page }) => {
    await page.goto("/catalogo/rolex-datejust-36-16233");

    await expect(page.getByRole("heading", { name: "Rolex Datejust 36" })).toBeVisible();
    // Precio primario USD con conversión entre paréntesis
    await expect(page.locator("text=/US\\$ 5\\.200/").first()).toBeVisible();
    await expect(page.locator("text=/UYU aprox\\./").first()).toBeVisible();
    // Aviso de conversión aproximada
    await expect(
      page.locator("text=/conversión aproximada/").first()
    ).toBeVisible();
    // Instagram queda como alternativa, con la consulta y el link de la ficha.
    const instagram = page.getByRole("link", { name: "¿Preferís Instagram?" });
    const igHref = (await instagram.getAttribute("href")) ?? "";
    expect(igHref.startsWith("https://ig.me/m/relojes_carrasco?text=")).toBe(true);
    expect(igHref).toContain(encodeURIComponent("/catalogo/rolex-datejust-36-16233"));
    // Botón de WhatsApp con mensaje del producto y link a la ficha
    const whatsapp = page.getByRole("link", { name: /Consultar por WhatsApp/ });
    await expect(whatsapp).toBeVisible();
    const href = await whatsapp.getAttribute("href");
    expect(href).toContain("wa.me");
    expect(href).toContain(encodeURIComponent("Rolex Datejust 36"));
    expect(href).toContain(encodeURIComponent("/catalogo/rolex-datejust-36-16233"));
    // Confianza junto al botón y preguntas de quien compra
    await expect(page.getByText("Autenticidad verificada y garantía por escrito.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Comprá con tranquilidad" })).toBeVisible();
    await expect(page.getByText("¿Los relojes son originales?")).toBeVisible();
    // Especificaciones técnicas
    await expect(page.getByText("Automático").first()).toBeVisible();
  });

  test("no expone datos financieros privados en el HTML público", async ({ page }) => {
    const response = await page.goto("/catalogo/rolex-datejust-36-16233");
    const html = (await response?.text()) ?? "";

    // Datos privados del seed que jamás deben filtrarse:
    expect(html).not.toContain("SN-PRIV-0001"); // número de serie privado
    expect(html).not.toContain("3800"); // precio de compra
    expect(html).not.toContain("151240"); // compra convertida
    expect(html).not.toContain("Comprado a coleccionista"); // nota interna
    expect(html).not.toContain("bracelet estirado"); // nota interna
  });

  test("un producto vendido devuelve 404 en su URL pública", async ({ page }) => {
    const response = await page.goto("/catalogo/longines-conquest-heritage");
    expect(response?.status()).toBe(404);
  });

  test("página 404 personalizada", async ({ page }) => {
    await page.goto("/catalogo/no-existe-este-reloj");
    await expect(page.getByText("Página no encontrada")).toBeVisible();
  });

  test("los filtros nuevos (tamaño y material) funcionan por URL", async ({ page }) => {
    await page.goto("/catalogo?tamano=hasta-36");
    await expect(page.getByRole("link", { name: /Rolex Datejust 36/ })).toBeVisible();

    await page.goto("/catalogo?tamano=43-mas&material=" + encodeURIComponent("Acero y oro"));
    await expect(page.getByRole("link", { name: /Rolex Datejust 36/ })).toHaveCount(0);

    // Un valor inválido en la URL se ignora (no rompe el catálogo).
    await page.goto("/catalogo?min=abc&tamano=enorme&orden=azar");
    await expect(page.getByRole("link", { name: /Rolex Datejust 36/ })).toBeVisible();
  });

  test("la ficha incluye datos estructurados de producto", async ({ page }) => {
    await page.goto("/catalogo/rolex-datejust-36-16233");
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = blocks.map((b) => (JSON.parse(b) as { "@type": string })["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Product", "BreadcrumbList", "JewelryStore"]));
  });

  test("páginas de confianza: garantía y vendé tu reloj", async ({ page }) => {
    await page.goto("/autenticidad-y-garantia");
    await expect(page.getByRole("heading", { level: 1, name: "Autenticidad y garantía" })).toBeVisible();

    await page.goto("/vende-tu-reloj");
    await expect(page.getByRole("heading", { level: 1, name: "Vendé tu reloj" })).toBeVisible();
    // Sin datos, el formulario avisa qué falta y no abre ningún chat.
    await page.waitForTimeout(3200); // tiempo mínimo anti-spam
    await page.getByRole("button", { name: "Enviar datos del reloj" }).click();
    await expect(page.getByText("Escribí tu nombre.")).toBeVisible();
  });

  test("Quiero este reloj: la consulta queda guardada con el WhatsApp", async ({ page }) => {
    await page.goto("/catalogo/rolex-datejust-36-16233");
    await page.getByRole("button", { name: "Quiero este reloj" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Dejanos tu nombre y tu WhatsApp")).toBeVisible();

    // Sin datos no se envía.
    await dialog.getByRole("button", { name: "Quiero que me escriban" }).click();
    await expect(dialog.getByText("Escribí tu nombre.")).toBeVisible();

    await dialog.getByLabel("Tu nombre").fill("Prueba E2E");
    await dialog.getByLabel("Tu WhatsApp").fill("099 123 456");
    await dialog.getByRole("button", { name: "Quiero que me escriban" }).click();
    await expect(dialog.getByText("¡Listo, Prueba!")).toBeVisible();
    await expect(dialog.getByText("099 123 456")).toBeVisible();
  });

  test("Contacto guarda la consulta sin pasar por Instagram", async ({ page }) => {
    await page.goto("/contacto");
    await page.getByLabel("Tu nombre").fill("Prueba Contacto");
    await page.getByLabel("Tu WhatsApp").fill("+598 91 234 567");
    await page.getByLabel("Tu consulta").fill("¿Compran relojes Seiko?");
    await page.getByRole("button", { name: "Enviar consulta" }).click();
    await expect(page.getByText("¡Listo, Prueba!")).toBeVisible();
  });

  test("sitemap y robots apuntan al mismo sitio e incluyen las páginas nuevas", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/catalogo/rolex-datejust-36-16233");
    expect(sitemap).toContain("/vende-tu-reloj");
    expect(sitemap).toContain("/autenticidad-y-garantia");
    expect(sitemap).not.toContain("vercel.app");

    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("/sitemap.xml");
  });

  test("correas: variantes, compatibilidad y filtros", async ({ page }) => {
    await page.goto("/catalogo/correa-de-cuero-clasica");
    await expect(page.getByRole("heading", { level: 1, name: "Correa de cuero clásica" })).toBeVisible();

    // La variante sin stock no se puede elegir; se preselecciona la primera con stock.
    await expect(page.getByRole("radio", { name: /18 mm/ })).toBeDisabled();
    await expect(page.getByRole("radio", { name: /20 mm/ })).toBeChecked();

    // La consulta incluye la variante elegida.
    await page.getByText("22 mm · Cuero · Marrón").click();
    await expect(page.getByText("Última unidad")).toBeVisible();
    const whatsapp = page.getByRole("link", { name: /Consultar por WhatsApp/ });
    expect(await whatsapp.getAttribute("href")).toContain(encodeURIComponent("22 mm · Cuero · Marrón"));

    await expect(page.getByText("Rolex (todos los modelos)")).toBeVisible();
    await expect(page.getByText("Omega Seamaster")).toBeVisible();

    // Filtros de correas por URL.
    await page.goto("/catalogo?tipo=accesorio&ancho=20&para=Rolex");
    await expect(page.getByRole("link", { name: /Correa de cuero clásica/ })).toBeVisible();
    await page.goto("/catalogo?tipo=accesorio&ancho=24");
    await expect(page.getByRole("link", { name: /Correa de cuero clásica/ })).toHaveCount(0);
    await page.goto("/catalogo?tipo=accesorio&para=Tudor");
    await expect(page.getByRole("link", { name: /Correa de cuero clásica/ })).toHaveCount(0);
  });

  test("la ficha de un reloj ofrece las correas compatibles con su marca", async ({ page }) => {
    await page.goto("/catalogo/rolex-datejust-36-16233");
    await expect(page.getByRole("heading", { name: "Correas para tu Rolex" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Correa de cuero clásica/ })).toBeVisible();
  });

  test("páginas legales y de contacto accesibles", async ({ page }) => {
    await page.goto("/sobre-nosotros");
    await expect(page.getByRole("heading", { name: "Sobre nosotros" })).toBeVisible();

    await page.goto("/contacto");
    await expect(page.getByRole("heading", { name: "Contacto" })).toBeVisible();

    await page.goto("/privacidad");
    await expect(page.getByRole("heading", { name: /privacidad/i })).toBeVisible();

    await page.goto("/terminos");
    await expect(page.getByRole("heading", { name: /Términos/i })).toBeVisible();
  });
});

test.describe("seguridad de rutas", () => {
  test("el panel de administración exige sesión", async ({ page }) => {
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test("la API de exportación exige sesión", async ({ request }) => {
    const response = await request.get(
      "/api/admin/export?report=ventas&format=csv&from=2026-01-01&to=2026-12-31"
    );
    expect(response.status()).toBe(401);
  });

  test("la API de documentos privados exige sesión", async ({ request }) => {
    const response = await request.get("/api/admin/documents?path=purchases/x.pdf");
    expect(response.status()).toBe(401);
  });
});

test.describe("diseño", () => {
  test("ninguna página pública se desborda hacia el costado", async ({ page }) => {
    await page.goto("/catalogo");
    const productHref = await page.locator('main a[href^="/catalogo/"]').first().getAttribute("href");
    const paths = ["/", "/catalogo", productHref!, "/vende-tu-reloj", "/autenticidad-y-garantia", "/contacto"];
    // Se compara con el ancho de la pantalla configurada: en celular, si la página se
    // desborda, el navegador aleja el zoom y window.innerWidth crece junto con ella.
    const screenWidth = page.viewportSize()!.width;

    for (const path of paths) {
      await page.goto(path);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} se desborda (${scrollWidth}px en ${screenWidth}px)`).toBeLessThanOrEqual(
        screenWidth
      );
    }
  });
});
