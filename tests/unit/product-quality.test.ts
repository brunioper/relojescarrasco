import { describe, expect, it } from "vitest";
import { productIssues, slugLooksWrong, textFixes } from "@/lib/product-quality";

const base = {
  name: "Rolex Datejust",
  brand: "Rolex",
  model: "Datejust",
  slug: "rolex-datejust",
  category: "reloj" as const,
  public_description: "Rolex Datejust de acero con esfera plateada.",
  diameter_mm: 41,
  photoCount: 5,
};

describe("revisar fichas", () => {
  it("una ficha completa no tiene observaciones", () => {
    expect(productIssues(base)).toEqual([]);
  });

  it("detecta marca y título mal escritos y los sabe corregir", () => {
    const product = { ...base, name: "Tag Heur Formula 1 Calibre 5", brand: "Tag Heur", slug: "tag-heur-formula-1-2" };
    const codes = productIssues(product).map((i) => i.code);
    expect(codes).toEqual(["marca", "titulo", "link"]);
    expect(textFixes(product)).toEqual({ brand: "TAG Heuer", name: "TAG Heuer Formula 1 Calibre 5" });
  });

  it("un link con «copia» siempre se marca", () => {
    expect(slugLooksWrong("omega-seamaster-copia", "Omega")).toBe(true);
    expect(slugLooksWrong("omega-seamaster-copia-2", "Omega")).toBe(true);
    expect(slugLooksWrong("omega-seamaster-3", "Omega")).toBe(false);
    expect(slugLooksWrong("copiapo-edition", "Omega")).toBe(false);
  });

  it("avisa lo que falta: descripción, fotos y diámetro", () => {
    const codes = productIssues({ ...base, public_description: " ", photoCount: 2, diameter_mm: null }).map((i) => i.code);
    expect(codes).toEqual(["descripcion", "fotos", "diametro"]);
  });

  it("solo marca y título se arreglan con un clic", () => {
    const issues = productIssues({ ...base, brand: "Citzen", name: "Citzen Automatico Azul", public_description: "" });
    expect(issues.filter((i) => i.autoFix).map((i) => i.code)).toEqual(["marca", "titulo"]);
  });
});
