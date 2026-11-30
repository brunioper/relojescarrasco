import { describe, expect, it } from "vitest";
import {
  cardDetails,
  fallbackDescription,
  isNewArrival,
  isVintage,
  productHighlights,
} from "@/lib/product-highlights";

const NOW = new Date("2026-11-24T12:00:00-03:00");

const tudor = {
  brand: "Tudor",
  name: "Tudor Oyster Prince Date",
  year_approx: 1964,
  movement: "automatico",
  case_material: "acero",
  strap_material: "acero",
  diameter_mm: 34,
  condition: "Muy buen estado",
  includes_box: false,
  includes_documentation: false,
};

describe("lo que hace especial al reloj", () => {
  it("arma la línea de la ficha con los datos cargados", () => {
    expect(productHighlights(tudor, NOW)).toEqual(["Vintage, de 1964", "Automático", "34 mm", "Acero"]);
    expect(productHighlights({ ...tudor, year_approx: 2021, includes_box: true, includes_documentation: true }, NOW)).toEqual([
      "De 2021",
      "Automático",
      "34 mm",
      "Acero",
      "Caja y papeles",
    ]);
  });

  it("vintage desde 30 años", () => {
    expect(isVintage(1996, NOW)).toBe(true);
    expect(isVintage(1997, NOW)).toBe(false);
    expect(isVintage(null, NOW)).toBe(false);
  });

  it("omite lo que no está cargado", () => {
    expect(
      productHighlights(
        { ...tudor, year_approx: null, movement: "otro", case_material: null, diameter_mm: null },
        NOW
      )
    ).toEqual([]);
  });

  it("tarjeta: año, referencia, tamaño y caja/papeles", () => {
    expect(cardDetails({ ...tudor, reference_number: "7966" })).toBe("1964 · Ref. 7966 · 34 mm");
    expect(cardDetails({ ...tudor, year_approx: null, includes_box: true })).toBe("34 mm · Con caja");
  });
});

describe("nuevo ingreso", () => {
  it("hasta 10 días desde que se publicó", () => {
    expect(isNewArrival("2026-11-20T10:00:00-03:00", NOW)).toBe(true);
    expect(isNewArrival("2026-11-01T10:00:00-03:00", NOW)).toBe(false);
    expect(isNewArrival(null, NOW)).toBe(false);
    expect(isNewArrival("no es fecha", NOW)).toBe(false);
  });
});

describe("descripción de respaldo", () => {
  it("usa solo los datos cargados, sin adjetivos de venta", () => {
    expect(fallbackDescription(tudor)).toBe(
      "Tudor Oyster Prince Date de alrededor de 1964, con movimiento automático, caja de acero de 34 mm y brazalete de acero. En muy buen estado. Se entrega revisado y en funcionamiento, y lo podés ver en persona antes de decidir."
    );
  });

  it("con pocos datos sigue siendo una oración correcta", () => {
    expect(
      fallbackDescription({ ...tudor, year_approx: null, movement: null, case_material: null, strap_material: "cuero", diameter_mm: null, condition: null, includes_box: true })
    ).toBe("Tudor Oyster Prince Date, con correa de cuero. Con caja. Se entrega revisado y en funcionamiento, y lo podés ver en persona antes de decidir.");
  });
});
