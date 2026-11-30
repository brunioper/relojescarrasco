/**
 * Nombres de marca y títulos tal como los ve el cliente (lógica pura).
 *
 * Los datos se cargan a mano y a veces con errores ("Tag Heur", "Citzen",
 * "TAG HEUR " con espacio). Para quien compra un reloj caro, una marca mal
 * escrita genera desconfianza. Acá se muestra siempre la forma correcta y
 * se agrupan las variantes como una sola marca (filtros, listas, links).
 * La base no se toca: el panel avisa qué corregir en "Revisar fichas".
 */

const KNOWN_BRANDS = [
  "Audemars Piguet",
  "Ball",
  "Baume & Mercier",
  "Bell & Ross",
  "Blancpain",
  "Breguet",
  "Breitling",
  "Bulova",
  "Cartier",
  "Casio",
  "Certina",
  "Chopard",
  "Citizen",
  "Doxa",
  "Edox",
  "Enicar",
  "Eterna",
  "Festina",
  "Fossil",
  "Frederique Constant",
  "G-Shock",
  "Girard-Perregaux",
  "Glashütte Original",
  "Glycine",
  "Grand Seiko",
  "Hamilton",
  "Heuer",
  "Hublot",
  "Invicta",
  "IWC",
  "Jaeger-LeCoultre",
  "Junghans",
  "Longines",
  "Lorus",
  "Maurice Lacroix",
  "Mido",
  "Montblanc",
  "Movado",
  "Nomos",
  "Omega",
  "Orient",
  "Oris",
  "Panerai",
  "Patek Philippe",
  "Rado",
  "Raymond Weil",
  "Rolex",
  "Seiko",
  "Sinn",
  "Swatch",
  "TAG Heuer",
  "Tissot",
  "Tudor",
  "Ulysse Nardin",
  "Universal Genève",
  "Vacheron Constantin",
  "Victorinox",
  "Vulcain",
  "Zenith",
  "Zodiac",
] as const;

/** Errores de tipeo frecuentes → marca correcta (clave ya normalizada). */
const MISSPELLINGS: Record<string, string> = {
  "tag heur": "TAG Heuer",
  "tag hauer": "TAG Heuer",
  "tag heuers": "TAG Heuer",
  "tagheuer": "TAG Heuer",
  "tag": "TAG Heuer",
  "citzen": "Citizen",
  "citizien": "Citizen",
  "citicen": "Citizen",
  "rollex": "Rolex",
  "rolx": "Rolex",
  "omegа": "Omega",
  "tisot": "Tissot",
  "tissott": "Tissot",
  "breitlin": "Breitling",
  "brietling": "Breitling",
  "longuines": "Longines",
  "longiness": "Longines",
  "seyko": "Seiko",
  "hamilthon": "Hamilton",
  "jaeger lecoultre": "Jaeger-LeCoultre",
  "jaeger le coultre": "Jaeger-LeCoultre",
  "patek": "Patek Philippe",
  "patek phillipe": "Patek Philippe",
  "audemars": "Audemars Piguet",
  "girard perregaux": "Girard-Perregaux",
  "universal geneve": "Universal Genève",
  "glashutte original": "Glashütte Original",
  "g shock": "G-Shock",
  "gshock": "G-Shock",
  "mont blanc": "Montblanc",
  "baume mercier": "Baume & Mercier",
  "bell ross": "Bell & Ross",
  "frederic constant": "Frederique Constant",
  "frederique constant": "Frederique Constant",
};

/** "TAG-Heuer ", "tag heuer", "Tág Heuer" → "tag heuer" (para comparar). */
export function brandKey(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const BY_KEY = new Map<string, string>([
  ...KNOWN_BRANDS.map((brand) => [brandKey(brand), brand] as [string, string]),
  ...Object.entries(MISSPELLINGS),
]);

function titleCase(value: string): string {
  return value.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toUpperCase());
}

/** Forma correcta de una marca para mostrar. */
export function brandLabel(raw: string | null | undefined): string {
  const trimmed = (raw ?? "").trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  const known = BY_KEY.get(brandKey(trimmed));
  if (known) return known;
  // Marca desconocida: se respeta, salvo que esté toda en mayúsculas o minúsculas.
  if (trimmed === trimmed.toUpperCase() || trimmed === trimmed.toLowerCase()) return titleCase(trimmed);
  return trimmed;
}

/** ¿Hay que corregir la marca cargada? (para "Revisar fichas"). */
export function brandNeedsFix(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const label = brandLabel(trimmed);
  return label !== trimmed ? label : null;
}

/** Marcas únicas para listas y filtros (agrupa variantes de la misma marca). */
export function uniqueBrands(raws: (string | null | undefined)[]): string[] {
  const labels = new Map<string, string>();
  for (const raw of raws) {
    const label = brandLabel(raw);
    if (label) labels.set(brandKey(label), label);
  }
  return [...labels.values()].sort((a, b) => a.localeCompare(b, "es"));
}

/** Todas las formas cargadas en la base que corresponden a una marca. */
export function brandVariants(brand: string, raws: (string | null | undefined)[]): string[] {
  const target = brandKey(brandLabel(brand));
  const variants = new Set<string>([brand]);
  for (const raw of raws) {
    if (raw && brandKey(brandLabel(raw)) === target) variants.add(raw);
  }
  return [...variants];
}

// ------------------------------------------------------------
// Títulos
// ------------------------------------------------------------

/** Palabras que se corrigen dentro de un título (clave en minúscula, sin tilde). */
const WORD_FIXES: Record<string, string> = {
  automatico: "automático",
  automatica: "automática",
  cronografo: "cronógrafo",
  titanio: "titanio",
  acero: "acero",
  edicion: "edición",
  oceano: "océano",
};

/** Palabras que quedan en minúscula dentro de un título. */
const CONNECTORS = new Set(["de", "del", "la", "el", "los", "las", "y", "e", "con", "sin", "en", "para", "por", "a", "al", "o", "u", "mm", "cm", "ref."]);

function matchCase(source: string, replacement: string): string {
  if (source === source.toUpperCase() && source.length > 1) return replacement.toUpperCase();
  if (source[0] === source[0]?.toUpperCase()) return replacement[0]!.toUpperCase() + replacement.slice(1);
  return replacement;
}

/**
 * Título para mostrar: corrige la marca mal escrita dentro del nombre
 * ("Tag Heur Formula 1" → "TAG Heuer Formula 1"), tildes frecuentes
 * ("Automatico" → "Automático") y quita "(copia)" de duplicados.
 */
export function displayName(name: string, brand?: string | null): string {
  let result = name.replace(/\s*\(copia\)\s*/gi, " ").replace(/\s+/g, " ").trim();

  // Marca mal escrita o en otro formato al principio o en medio del título.
  const brandForms = new Set<string>(Object.keys(MISSPELLINGS));
  if (brand) brandForms.add(brandKey(brand));
  for (const form of brandForms) {
    const label = BY_KEY.get(form) ?? (brand ? brandLabel(brand) : null);
    if (!label || form.length < 4) continue;
    const pattern = new RegExp(`(^|[^\\p{L}])(${form.split(" ").map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s-]+")})(?=$|[^\\p{L}])`, "giu");
    result = result.replace(pattern, (_, before: string, found: string) =>
      // Un título todo en mayúsculas sigue en mayúsculas ("OMEGA AUTOMÁTICO").
      `${before}${found === found.toUpperCase() && /\p{L}{2}/u.test(found) && result === result.toUpperCase() ? label.toUpperCase() : label}`
    );
  }

  result = result.replace(/\p{L}+/gu, (word) => {
    const fixed = WORD_FIXES[word.toLowerCase()];
    return fixed && fixed !== word.toLowerCase() ? matchCase(word, fixed) : word;
  });

  // Palabras cargadas en minúscula ("Breitling cadette") y referencias ("wk2116").
  result = result.replace(/[\p{L}\p{N}.-]+/gu, (word, offset: number) => {
    if (/\p{L}/u.test(word) && /\p{N}/u.test(word) && word === word.toLowerCase() && !/^\d+(mm|m)$/.test(word)) {
      return word.toUpperCase();
    }
    if (word === word.toLowerCase() && /^\p{L}/u.test(word) && (offset === 0 || !CONNECTORS.has(word))) {
      return word[0]!.toUpperCase() + word.slice(1);
    }
    return word;
  });
  return result;
}
