import { brandKey, brandNeedsFix, displayName } from "@/lib/brands";

/**
 * "Revisar fichas": lo que en una ficha publicada le resta confianza o
 * ventas (lógica pura). Marca mal escrita, título con errores, un link con
 * "copia" (en relojería "copia" es réplica), sin descripción, pocas fotos.
 */

export type QualityProduct = {
  name: string;
  brand: string;
  model: string | null;
  slug: string;
  category: "reloj" | "accesorio";
  public_description: string | null;
  diameter_mm: number | null;
  photoCount: number;
};

export type QualityIssue = {
  code: "marca" | "titulo" | "link" | "descripcion" | "fotos" | "diametro";
  label: string;
  /** Se puede corregir con un clic (marca, título y link). */
  autoFix: boolean;
};

export const MIN_PHOTOS = 4;

/** Palabras que nunca deberían estar en el link público de un reloj. */
const BAD_SLUG_WORDS = /(^|-)(copia|copy|replica|duplicado)(-|$)/;

export function slugLooksWrong(slug: string, brand: string): boolean {
  if (BAD_SLUG_WORDS.test(slug)) return true;
  // El link arrastra la marca mal escrita ("tag-heur-…").
  const wrongBrand = brandNeedsFix(brand);
  return wrongBrand !== null && slug.startsWith(`${brandKey(brand).replace(/ /g, "-")}-`) && brandKey(wrongBrand) !== brandKey(brand);
}

export function productIssues(product: QualityProduct): QualityIssue[] {
  const issues: QualityIssue[] = [];

  const brandFix = brandNeedsFix(product.brand);
  if (brandFix) {
    issues.push({ code: "marca", label: `La marca dice «${product.brand}»; lo correcto es «${brandFix}».`, autoFix: true });
  }

  const name = displayName(product.name, product.brand);
  if (name !== product.name.trim()) {
    issues.push({ code: "titulo", label: `Título: «${product.name.trim()}» → «${name}».`, autoFix: true });
  }

  if (slugLooksWrong(product.slug, product.brand)) {
    issues.push({
      code: "link",
      label: BAD_SLUG_WORDS.test(product.slug)
        ? `El link termina en «${product.slug}»: «copia» suena a réplica para quien compra un reloj.`
        : `El link lleva la marca mal escrita («${product.slug}»).`,
      autoFix: true,
    });
  }

  if (!product.public_description?.trim()) {
    issues.push({
      code: "descripcion",
      label: "Sin descripción propia (se muestra una automática). Con 2 o 3 oraciones tuyas vende más; la IA te la propone.",
      autoFix: false,
    });
  }

  if (product.photoCount < MIN_PHOTOS) {
    issues.push({
      code: "fotos",
      label:
        product.photoCount === 0
          ? "Sin fotos."
          : `${product.photoCount === 1 ? "Solo 1 foto" : `Solo ${product.photoCount} fotos`}: con ${MIN_PHOTOS} o más (esfera, perfil, fondo, broche) se consulta más.`,
      autoFix: false,
    });
  }

  if (product.category === "reloj" && !product.diameter_mm) {
    issues.push({ code: "diametro", label: "Falta el diámetro: es lo primero que preguntan.", autoFix: false });
  }

  return issues;
}

/** Valores corregidos para el arreglo de un clic (solo textos). */
export function textFixes(product: Pick<QualityProduct, "name" | "brand">): { brand: string; name: string } {
  return {
    brand: brandNeedsFix(product.brand) ?? product.brand.trim(),
    name: displayName(product.name, product.brand),
  };
}
