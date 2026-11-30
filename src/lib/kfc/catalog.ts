import catMenuHot from "@/assets/kfc/cat-menu-hot.webp.asset.json";
import catSoloPorHoy from "@/assets/kfc/cat-solo-por-hoy.webp.asset.json";
import catAlitasDias from "@/assets/kfc/cat-alitas-todos-los-dias.webp.asset.json";
import catFestines from "@/assets/kfc/cat-festines.webp.asset.json";
import catCompartir from "@/assets/kfc/cat-para-compartir.webp.asset.json";
import catBoxes from "@/assets/kfc/cat-boxes.webp.asset.json";
import catCombos from "@/assets/kfc/cat-combos.webp.asset.json";
import catHamburguesas from "@/assets/kfc/cat-hamburguesas.webp.asset.json";
import catAlitasPopcorn from "@/assets/kfc/cat-alitas-popcorn.webp.asset.json";
import catWowBoxes from "@/assets/kfc/cat-wow-boxes.webp.asset.json";
import catChicky from "@/assets/kfc/cat-chicky-lunch.webp.asset.json";
import catPostres from "@/assets/kfc/cat-postres.webp.asset.json";
import catComplementos from "@/assets/kfc/cat-complementos.webp.asset.json";
import catPontePilas from "@/assets/kfc/cat-ponte-pilas.webp.asset.json";

import pComboIdeal from "@/assets/kfc/p-combo-ideal.webp.asset.json";
import pComboCompleto from "@/assets/kfc/p-combo-completo.webp.asset.json";
import pSuperCombo3 from "@/assets/kfc/p-super-combo-3.webp.asset.json";
import pSuperCombo2 from "@/assets/kfc/p-super-combo-2.webp.asset.json";
import pSuperComboStrips from "@/assets/kfc/p-super-combo-strips.webp.asset.json";
import pMegaCombo2 from "@/assets/kfc/p-mega-combo-2.webp.asset.json";
import pMegaComboVariado from "@/assets/kfc/p-mega-combo-variado.webp.asset.json";
import pMegaCombo1Alitas from "@/assets/kfc/p-mega-combo-1-alitas.webp.asset.json";
import pSuperCombo1 from "@/assets/kfc/p-super-combo-1.webp.asset.json";
import pComboEconomico from "@/assets/kfc/p-combo-economico.webp.asset.json";
import pEnsaladaKfc from "@/assets/kfc/p-ensalada-kfc.webp.asset.json";

export type Category = { slug: string; name: string; image: string };

export type OptionChoice = { id: string; label: string; priceCents: number };
export type OptionGroup = {
  id: string;
  title: string;
  hint?: string;
  type: "single" | "multi";
  required: boolean;
  choices: OptionChoice[];
};

/** Which option set a product gets — desserts and drinks get none. */
export type ProductKind = "combo" | "box" | "chicken" | "burger" | "snack" | "salad" | "plain";

export type Product = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  category: string;
  image: string;
  kind: ProductKind;
  /** true = name, photo and price observed on the public reference site. */
  verified: boolean;
};

export const CATEGORIES: Category[] = [
  { slug: "menu-hot", name: "Menú Hot", image: catMenuHot.url },
  { slug: "solo-por-hoy", name: "Solo por hoy", image: catSoloPorHoy.url },
  { slug: "alitas-todos-los-dias", name: "Alitas todos los días", image: catAlitasDias.url },
  { slug: "festines-y-presas-solas", name: "Festines y presas solas", image: catFestines.url },
  {
    slug: "para-compartir-2-o-3-personas",
    name: "Para compartir 2 o 3 personas",
    image: catCompartir.url,
  },
  { slug: "boxes", name: "Boxes", image: catBoxes.url },
  { slug: "combos", name: "Combos", image: catCombos.url },
  { slug: "hamburguesas-y-twisters", name: "Hamburguesas y Twisters", image: catHamburguesas.url },
  { slug: "alitas-popcorn-y-strips", name: "Alitas, Popcorn y Strips", image: catAlitasPopcorn.url },
  { slug: "wow-boxes", name: "Wow Boxes", image: catWowBoxes.url },
  { slug: "chicky-lunch", name: "Chicky Lunch", image: catChicky.url },
  { slug: "postres-y-helados", name: "Postres y helados", image: catPostres.url },
  { slug: "complementos-y-bebidas", name: "Complementos y bebidas", image: catComplementos.url },
  { slug: "ponte-pilas", name: "Ponte Pilas", image: catPontePilas.url },
];

const catImage = (slug: string) => CATEGORIES.find((c) => c.slug === slug)!.image;

/** Real combos observed on the public reference catalog (public reference prices). */
const VERIFIED: Product[] = [
  { id: "combo-ideal", name: "Combo Ideal", priceCents: 675, description: "3 presas de pollo + papa frita pequeña + gaseosa personal", image: pComboIdeal.url },
  { id: "combo-completo", name: "Combo Completo", priceCents: 575, description: "2 presas + papa pequeña + gaseosa personal", image: pComboCompleto.url },
  { id: "super-combo-3", name: "Super Combo 3", priceCents: 685, description: "3 presas + arroz y menestra + ensalada mixta + gaseosa", image: pSuperCombo3.url },
  { id: "super-combo-2", name: "Super Combo 2", priceCents: 585, description: "2 presas + arroz y menestra + ensalada mixta + gaseosa", image: pSuperCombo2.url },
  { id: "super-combo-strips", name: "Super Combo Strips", priceCents: 599, description: "3 strips + arroz + menestra + ensalada + gaseosa + salsa", image: pSuperComboStrips.url },
  { id: "mega-combo-2", name: "Mega Combo 2", priceCents: 685, description: "2 presas + 3 alitas + arroz + menestra + ensalada + gaseosa", image: pMegaCombo2.url },
  { id: "mega-combo-variado", name: "Mega Combo Variado", priceCents: 550, description: "1 presa + 2 alitas + 1 strip + arroz + menestra + ensalada + gaseosa", image: pMegaComboVariado.url },
  { id: "mega-combo-1-alitas", name: "Mega Combo 1 Alitas", priceCents: 499, description: "1 presa + 3 alitas + arroz + menestra + ensalada + gaseosa", image: pMegaCombo1Alitas.url },
  { id: "super-combo-1", name: "Super Combo 1", priceCents: 425, description: "1 presa + arroz + menestra + ensalada + gaseosa", image: pSuperCombo1.url },
  { id: "combo-economico", name: "Combo Económico", priceCents: 399, description: "1 presa + papa regular + gaseosa + ensalada de col pequeña", image: pComboEconomico.url },
].map((p) => ({ ...p, category: "combos", kind: "combo" as const, verified: true }));

const ENSALADA: Product = {
  id: "ensalada-kfc",
  name: "Ensalada KFC",
  priceCents: 299,
  description: "Popcorn, lechuga, tomate, zanahoria, queso, col morada, maíz y salsa",
  image: pEnsaladaKfc.url,
  category: "combos",
  kind: "salad",
  verified: true,
};

type Sample = [id: string, name: string, priceCents: number, description: string, kind: ProductKind];

/**
 * Illustrative items for categories whose public pages could not be read.
 * Names are generic, prices are demo values and the photo is the category artwork.
 */
const SAMPLES: Record<string, Sample[]> = {
  "menu-hot": [
    ["hot-sandwich", "Sándwich picante", 499, "Filete de pollo apanado picante, queso y salsa en pan suave", "burger"],
    ["hot-combo", "Combo picante", 649, "Sándwich picante + papa pequeña + gaseosa personal", "combo"],
    ["hot-strips", "Strips picantes x4", 499, "4 strips de pollo con toque picante y salsa a elección", "snack"],
  ],
  "solo-por-hoy": [
    ["hoy-2-presas", "Oferta del día · 2 presas", 399, "2 presas de pollo + papa pequeña", "chicken"],
    ["hoy-popcorn", "Oferta del día · popcorn", 299, "Popcorn de pollo porción regular + salsa", "snack"],
  ],
  "alitas-todos-los-dias": [
    ["alitas-6", "Alitas x6", 450, "6 alitas de pollo bañadas en salsa", "snack"],
    ["alitas-12", "Alitas x12", 849, "12 alitas de pollo bañadas en salsa", "snack"],
    ["alitas-combo", "Combo alitas", 599, "6 alitas + papa pequeña + gaseosa personal", "combo"],
  ],
  "festines-y-presas-solas": [
    ["presa-sola", "Presa sola", 199, "1 presa de pollo", "chicken"],
    ["festin-8", "Festín 8 presas", 1699, "8 presas + 2 papas grandes + gaseosa 1.35 L", "chicken"],
    ["festin-12", "Festín 12 presas", 2399, "12 presas + 3 papas grandes + gaseosa 1.35 L", "chicken"],
    ["festin-16", "Festín 16 presas", 2999, "16 presas + 4 papas grandes + 2 gaseosas 1.35 L", "chicken"],
  ],
  "para-compartir-2-o-3-personas": [
    ["compartir-2", "Para compartir · 2 personas", 1099, "5 presas + 2 papas medianas + 2 gaseosas personales", "chicken"],
    ["compartir-3", "Para compartir · 3 personas", 1499, "7 presas + 3 papas medianas + 3 gaseosas personales", "chicken"],
    ["compartir-alitas", "Dúo con alitas", 1199, "4 presas + 6 alitas + 2 papas medianas", "chicken"],
  ],
  boxes: [
    ["box-presas", "Box presas", 599, "2 presas + papa + popcorn + gaseosa personal", "box"],
    ["box-strips", "Box strips", 599, "3 strips + papa + ensalada de col + gaseosa personal", "box"],
    ["box-popcorn", "Box popcorn", 549, "Popcorn regular + papa + postre pequeño + gaseosa", "box"],
  ],
  "hamburguesas-y-twisters": [
    ["hamb-crispy", "Hamburguesa crispy", 399, "Filete crispy, lechuga, tomate y mayonesa", "burger"],
    ["hamb-doble", "Hamburguesa doble", 549, "Doble filete de pollo, queso cheddar y salsa", "burger"],
    ["twister-clasico", "Twister clásico", 399, "Tortilla con strips, lechuga, tomate y salsa", "burger"],
    ["twister-picante", "Twister picante", 429, "Tortilla con strips picantes, queso y salsa", "burger"],
  ],
  "alitas-popcorn-y-strips": [
    ["popcorn-regular", "Popcorn regular", 299, "Popcorn de pollo porción regular", "snack"],
    ["popcorn-grande", "Popcorn grande", 449, "Popcorn de pollo porción grande", "snack"],
    ["strips-3", "Strips x3", 349, "3 strips de pollo + salsa", "snack"],
    ["strips-5", "Strips x5", 549, "5 strips de pollo + 2 salsas", "snack"],
  ],
  "wow-boxes": [
    ["wow-presa", "Wow Box presa", 499, "1 presa + popcorn + papa + gaseosa personal", "box"],
    ["wow-strips", "Wow Box strips", 499, "2 strips + popcorn + papa + gaseosa personal", "box"],
  ],
  "chicky-lunch": [
    ["chicky-presa", "Chicky Lunch presa", 449, "Menú infantil: 1 presa + papa pequeña + jugo + sorpresa", "chicken"],
    ["chicky-popcorn", "Chicky Lunch popcorn", 449, "Menú infantil: popcorn + papa pequeña + jugo + sorpresa", "plain"],
  ],
  "postres-y-helados": [
    ["sundae", "Sundae", 199, "Helado de vainilla con salsa a elección", "plain"],
    ["cono", "Cono de helado", 99, "Cono de helado de vainilla", "plain"],
    ["brownie", "Brownie", 149, "Brownie de chocolate", "plain"],
  ],
  "complementos-y-bebidas": [
    ["papa-frita", "Papa frita", 199, "Papa frita porción regular", "plain"],
    ["ensalada-col", "Ensalada de col", 99, "Ensalada de col porción pequeña", "plain"],
    ["pure-papa", "Puré de papa", 149, "Puré de papa con gravy", "plain"],
    ["pepsi-personal", "Pepsi personal", 125, "Gaseosa personal", "plain"],
    ["sens-tea", "Sens Tea", 150, "Té frío personal", "plain"],
  ],
  "ponte-pilas": [
    ["pilas-presas", "Ponte Pilas · presas", 749, "3 presas + papa mediana + gaseosa personal", "combo"],
    ["pilas-popcorn", "Ponte Pilas · popcorn", 549, "Popcorn grande + papa + gaseosa personal", "combo"],
  ],
};

const SAMPLE_PRODUCTS: Product[] = Object.entries(SAMPLES).flatMap(([category, items]) =>
  items.map(([id, name, priceCents, description, kind]) => ({
    id,
    name,
    priceCents,
    description,
    kind,
    category,
    image: catImage(category),
    verified: false,
  })),
);

export const PRODUCTS: Product[] = [...VERIFIED, ENSALADA, ...SAMPLE_PRODUCTS];

export const POPULAR_IDS = [
  "combo-ideal",
  "combo-completo",
  "super-combo-3",
  "mega-combo-2",
  "mega-combo-variado",
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
export function productsIn(slug: string): Product[] {
  return PRODUCTS.filter((p) => p.category === slug);
}

/**
 * Consumes the Express API (/api/products and /api/categories) backed by the
 * 3 distributed SQL Server pools (costa, sierra, oriente). Falls back to the
 * local static catalog if the API server is unavailable.
 */
export async function fetchProducts(region: "costa" | "sierra" | "oriente" | "todas" = "todas"): Promise<Product[]> {
  try {
    const res = await fetch(`/api/products?region=${encodeURIComponent(region)}`);
    if (!res.ok) return PRODUCTS;
    const data = (await res.json()) as { products?: Product[] };
    return Array.isArray(data.products) ? data.products : PRODUCTS;
  } catch {
    return PRODUCTS;
  }
}

export async function fetchCategories(region: "costa" | "sierra" | "oriente" | "todas" = "todas"): Promise<Category[]> {
  try {
    const res = await fetch(`/api/categories?region=${encodeURIComponent(region)}`);
    if (!res.ok) return CATEGORIES;
    const data = (await res.json()) as { categories?: Category[] };
    return Array.isArray(data.categories) ? data.categories : CATEGORIES;
  } catch {
    return CATEGORIES;
  }
}

/* ---------- Option groups ---------- */

const RECIPE: OptionGroup = {
  id: "receta",
  title: "Elige tu receta",
  type: "single",
  required: true,
  choices: [
    { id: "original", label: "Original", priceCents: 0 },
    { id: "crispy", label: "Crispy", priceCents: 0 },
    { id: "mitad", label: "Mitad Original / Mitad Crispy", priceCents: 0 },
  ],
};

const DRINK: OptionGroup = {
  id: "bebida",
  title: "Elige tu bebida",
  type: "single",
  required: true,
  choices: [
    { id: "pepsi", label: "Pepsi", priceCents: 0 },
    { id: "limon", label: "Limón", priceCents: 0 },
    { id: "sens-tea", label: "Sens Tea", priceCents: 25 },
  ],
};

const CHEDDAR: OptionGroup = {
  id: "papas",
  title: "Mejora tus papas",
  hint: "Opcional",
  type: "multi",
  required: false,
  choices: [{ id: "cheddar", label: "Cambiar a papas cheddar", priceCents: 175 }],
};

export const EXTRAS: OptionGroup = {
  id: "extras",
  title: "Agrega extras",
  hint: "Opcional · puedes elegir varios",
  type: "multi",
  required: false,
  choices: [
    { id: "papa", label: "Papa frita", priceCents: 199 },
    { id: "alitas6", label: "6 alitas", priceCents: 350 },
    { id: "popcorn", label: "Popcorn", priceCents: 225 },
    { id: "col", label: "Ensalada de col", priceCents: 99 },
    { id: "sundae", label: "Sundae", priceCents: 199 },
  ],
};

export function optionGroupsFor(product: Product): OptionGroup[] {
  switch (product.kind) {
    case "combo":
      return [RECIPE, DRINK, CHEDDAR, EXTRAS];
    case "box":
      return [RECIPE, DRINK, EXTRAS];
    case "chicken":
      return [RECIPE, EXTRAS];
    case "burger":
    case "snack":
    case "salad":
      return [EXTRAS];
    case "plain":
    default:
      return [];
  }
}

