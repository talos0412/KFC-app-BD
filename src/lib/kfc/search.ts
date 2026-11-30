import { CATEGORIES, PRODUCTS, type Product } from "./catalog";

/** Lowercase and strip accents so "economico" matches "Económico". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function searchProducts(query: string, categorySlug?: string): Product[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return PRODUCTS.filter((p) => {
    if (categorySlug && p.category !== categorySlug) return false;
    if (terms.length === 0) return true;
    const cat = CATEGORIES.find((c) => c.slug === p.category);
    const haystack = normalize(`${p.name} ${p.description} ${cat?.name ?? ""}`);
    return terms.every((t) => haystack.includes(t));
  });
}

