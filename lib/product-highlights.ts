/**
 * Lo que hace especial a cada reloj, dicho en una línea (lógica pura).
 *
 * Todo sale de los datos cargados: nunca se inventa un dato. Sirve para
 * la ficha (debajo del título), las tarjetas del catálogo y una
 * descripción de respaldo cuando la ficha no tiene texto propio.
 */

export const MOVEMENT_LABELS: Record<string, string> = {
  automatico: "Automático",
  manual: "Cuerda manual",
  cuarzo: "Cuarzo",
  solar: "Solar",
  otro: "Otro",
};

export type HighlightProduct = {
  brand: string;
  name: string;
  year_approx: number | null;
  movement: string | null;
  case_material: string | null;
  strap_material?: string | null;
  diameter_mm: number | null;
  condition?: string | null;
  includes_box: boolean;
  includes_documentation: boolean;
  published_at?: string | null;
};

/** Relojes de 30 años o más se presentan como vintage (es un atributo que vende). */
export const VINTAGE_AGE_YEARS = 30;

export function isVintage(year: number | null, now = new Date()): boolean {
  return year !== null && year > 1800 && now.getFullYear() - year >= VINTAGE_AGE_YEARS;
}

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function boxAndPapers(product: Pick<HighlightProduct, "includes_box" | "includes_documentation">): string | null {
  if (product.includes_box && product.includes_documentation) return "Caja y papeles";
  if (product.includes_box) return "Con caja";
  if (product.includes_documentation) return "Con papeles";
  return null;
}

/** "De 1964 · Automático · 34 mm · Acero · Caja y papeles" (en piezas). */
export function productHighlights(product: HighlightProduct, now = new Date()): string[] {
  const items: string[] = [];
  if (product.year_approx && product.year_approx > 1800) {
    items.push(isVintage(product.year_approx, now) ? `Vintage, de ${product.year_approx}` : `De ${product.year_approx}`);
  }
  if (product.movement && product.movement !== "otro") items.push(MOVEMENT_LABELS[product.movement] ?? product.movement);
  if (product.diameter_mm) items.push(`${product.diameter_mm} mm`);
  if (product.case_material?.trim()) items.push(capitalize(product.case_material.trim()));
  const extras = boxAndPapers(product);
  if (extras) items.push(extras);
  return items;
}

/** Datos breves para la tarjeta del catálogo: año, tamaño y caja/papeles. */
export function cardDetails(product: HighlightProduct & { reference_number?: string | null }): string {
  const details: string[] = [];
  if (product.year_approx && product.year_approx > 1800) details.push(String(product.year_approx));
  // La referencia solo si el título no la dice ya.
  if (product.reference_number && !product.name.toLowerCase().includes(product.reference_number.toLowerCase())) {
    details.push(`Ref. ${product.reference_number}`);
  }
  if (product.diameter_mm) details.push(`${product.diameter_mm} mm`);
  const extras = boxAndPapers(product);
  if (extras) details.push(extras);
  return details.join(" · ");
}

/** Días que un producto se muestra como "Nuevo ingreso". */
export const NEW_ARRIVAL_DAYS = 10;

/** "hoy", "ayer", "hace 3 días", "hace 2 semanas" (para el último ingreso). */
export function publishedAgo(publishedAt: string | null | undefined, now = new Date()): string | null {
  if (!publishedAt) return null;
  const published = new Date(publishedAt);
  if (Number.isNaN(published.getTime())) return null;
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(published)) / 86_400_000);
  if (days < 0) return null;
  if (days === 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 14) return `hace ${days} días`;
  if (days < 60) return `hace ${Math.floor(days / 7)} semanas`;
  return null;
}

export function isNewArrival(publishedAt: string | null | undefined, now = new Date()): boolean {
  if (!publishedAt) return false;
  const published = new Date(publishedAt).getTime();
  if (Number.isNaN(published)) return false;
  const age = now.getTime() - published;
  return age >= 0 && age <= NEW_ARRIVAL_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Descripción de respaldo cuando la ficha no tiene texto: dos oraciones
 * hechas solo con los datos cargados. Sin adjetivos de venta.
 */
export function fallbackDescription(product: HighlightProduct): string {
  const parts: string[] = [];
  const material = product.case_material?.trim().toLowerCase();
  const strap = product.strap_material?.trim().toLowerCase();
  const movement = product.movement && product.movement !== "otro" ? MOVEMENT_LABELS[product.movement]?.toLowerCase() : null;

  let first = product.name;
  if (product.year_approx && product.year_approx > 1800) first += ` de alrededor de ${product.year_approx}`;
  const traits: string[] = [];
  if (movement) traits.push(movement === "cuerda manual" ? "movimiento de cuerda manual" : `movimiento ${movement}`);
  if (material || product.diameter_mm) {
    traits.push(`caja${material ? ` de ${material}` : ""}${product.diameter_mm ? ` de ${product.diameter_mm} mm` : ""}`);
  }
  if (strap) traits.push(strap === material ? `brazalete de ${strap}` : `correa de ${strap}`);
  if (traits.length > 0) {
    const last = traits.pop()!;
    first += `, con ${traits.length > 0 ? `${traits.join(", ")} y ${last}` : last}`;
  }
  parts.push(`${first}.`);

  const condition = product.condition?.trim();
  const extras = boxAndPapers(product);
  const second: string[] = [];
  if (condition) {
    const lower = condition.charAt(0).toLowerCase() + condition.slice(1).toLowerCase();
    // "Muy buen estado" → "En muy buen estado"; "Impecable" → "Estado: impecable".
    second.push(/\bestado\b/i.test(condition) ? `En ${lower}` : `Estado: ${lower}`);
  }
  if (extras) second.push(extras.toLowerCase());
  if (second.length > 0) parts.push(`${capitalize(second.join(", "))}.`);

  parts.push("Se entrega revisado y en funcionamiento, y lo podés ver en persona antes de decidir.");
  return parts.join(" ");
}

/**
 * Cómo queda en la muñeca según el diámetro de la caja (orientación
 * general, no una regla: siempre se puede probar en persona).
 */
export function wristFit(diameterMm: number | null | undefined): string | null {
  if (!diameterMm || diameterMm < 20 || diameterMm > 60) return null;
  if (diameterMm <= 34) return "Tamaño clásico y discreto: queda bien en muñecas finas y entra bajo el puño de la camisa.";
  if (diameterMm <= 38) return "Tamaño versátil: queda bien en casi cualquier muñeca, de vestir o de diario.";
  if (diameterMm <= 41) return "Tamaño moderno: buena presencia en muñecas medianas, sin ser grande.";
  if (diameterMm <= 44) return "Tamaño deportivo, con presencia: ideal para muñecas medianas a grandes.";
  return "Reloj grande: conviene probárselo antes de decidir.";
}
