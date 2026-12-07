import { describe, expect, it } from "vitest";
import { brandLabel, brandNeedsFix, brandVariants, displayName, uniqueBrands } from "@/lib/brands";

describe("marcas", () => {
  it("corrige errores de tipeo y mayúsculas de marcas conocidas", () => {
    expect(brandLabel("Tag Heur")).toBe("TAG Heuer");
    expect(brandLabel("TAG HEUR ")).toBe("TAG Heuer");
    expect(brandLabel("tag heuer")).toBe("TAG Heuer");
    expect(brandLabel("Citzen")).toBe("Citizen");
    expect(brandLabel("ROLEX")).toBe("Rolex");
    expect(brandLabel("jaeger lecoultre")).toBe("Jaeger-LeCoultre");
    expect(brandLabel("Universal Geneve")).toBe("Universal Genève");
  });

  it("no confunde Heuer (vintage) con TAG Heuer", () => {
    expect(brandLabel("Heuer")).toBe("Heuer");
  });

  it("respeta una marca desconocida, salvo todo en mayúsculas o minúsculas", () => {
    expect(brandLabel("Relojería Ejemplo")).toBe("Relojería Ejemplo");
    expect(brandLabel("MARCA RARA")).toBe("Marca Rara");
    expect(brandLabel("")).toBe("");
  });

  it("agrupa variantes en una sola marca", () => {
    expect(uniqueBrands(["Tag Heur", "TAG HEUR", "Omega", "omega ", "Citzen", null])).toEqual([
      "Citizen",
      "Omega",
      "TAG Heuer",
    ]);
  });

  it("encuentra todas las formas cargadas de una marca para filtrar", () => {
    expect(brandVariants("TAG Heuer", ["Tag Heur", "TAG HEUR", "Omega"]).sort()).toEqual(
      ["TAG HEUR", "TAG Heuer", "Tag Heur"].sort()
    );
  });

  it("dice qué corregir en la ficha", () => {
    expect(brandNeedsFix("Tag Heur")).toBe("TAG Heuer");
    expect(brandNeedsFix("Omega")).toBeNull();
  });
});

describe("títulos", () => {
  it("corrige la marca dentro del nombre", () => {
    expect(displayName("Tag Heur Formula 1 Calibre 5", "Tag Heur")).toBe("TAG Heuer Formula 1 Calibre 5");
    expect(displayName("Citzen Automatico Azul", "Citzen")).toBe("Citizen Automático Azul");
    expect(displayName("Tag Heur wk2116", "TAG HEUR")).toBe("TAG Heuer WK2116");
    expect(displayName("Tag Heur Aquarcer negro", "Tag Heur")).toBe("TAG Heuer Aquaracer negro");
  });

  it("agrega tildes frecuentes respetando mayúsculas", () => {
    expect(displayName("Omega Seamaster Day Date Automatico", "Omega")).toBe("Omega Seamaster Day Date Automático");
    expect(displayName("OMEGA AUTOMATICO", "Omega")).toBe("OMEGA AUTOMÁTICO");
    expect(displayName("cronografo de acero")).toBe("Cronógrafo de acero");
  });

  it("quita «(copia)» de productos duplicados", () => {
    expect(displayName("Omega Seamaster (copia)", "Omega")).toBe("Omega Seamaster");
  });

  it("respeta el título (castellano: solo la primera en mayúscula) y pone en mayúscula las referencias", () => {
    expect(displayName("Breitling cadette", "breitling")).toBe("Breitling cadette");
    expect(displayName("Tag Heur wk2116", "tag heur")).toBe("TAG Heuer WK2116");
    expect(displayName("seiko 5 de acero con caja", "seiko")).toBe("Seiko 5 de acero con caja");
    expect(displayName("Correa de cuero clásica")).toBe("Correa de cuero clásica");
    expect(displayName("Longines historia 1733", "Longines")).toBe("Longines historia 1733");
    expect(displayName("Reloj de 36mm", "Omega")).toBe("Reloj de 36mm");
  });

  it("no toca un título correcto", () => {
    expect(displayName("Rolex Datejust", "Rolex")).toBe("Rolex Datejust");
    expect(displayName("Tudor Oyster Prince Date", "Tudor")).toBe("Tudor Oyster Prince Date");
  });
});
