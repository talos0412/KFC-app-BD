import { getProduct, optionGroupsFor, type OptionGroup, type Product } from "./catalog";

export const MIN_QTY = 1;
export const MAX_QTY = 20;
export const DELIVERY_FEE_CENTS = 150;
export const DEMO10_MIN_CENTS = 1000;

export type Selections = Record<string, string[]>;
export type CartLine = { key: string; productId: string; selections: Selections; quantity: number };
export type Method = "delivery" | "pickup";

export function clampQty(n: number): number {
  if (!Number.isFinite(n)) return MIN_QTY;
  return Math.min(MAX_QTY, Math.max(MIN_QTY, Math.round(n)));
}

/** Keep only choices that exist in the product's groups; singles keep at most one. */
export function sanitizeSelections(product: Product, selections: Selections): Selections {
  const out: Selections = {};
  for (const g of optionGroupsFor(product)) {
    const raw = selections?.[g.id];
    const valid = (Array.isArray(raw) ? raw : []).filter((id) => g.choices.some((c) => c.id === id));
    const unique = Array.from(new Set(valid));
    const kept = g.type === "single" ? unique.slice(0, 1) : unique;
    if (kept.length) out[g.id] = kept;
  }
  return out;
}

/** Same product + same options => same key => same cart row. */
export function lineKey(productId: string, selections: Selections): string {
  const product = getProduct(productId);
  if (!product) return productId;
  const clean = sanitizeSelections(product, selections);
  const parts = optionGroupsFor(product)
    .filter((g) => clean[g.id]?.length)
    .map((g) => {
      const order = g.choices.map((c) => c.id);
      const ids = [...(clean[g.id] ?? [])].sort((a, b) => order.indexOf(a) - order.indexOf(b));
      return `${g.id}=${ids.join("+")}`;
    });
  return [productId, ...parts].join("|");
}

export function missingRequired(product: Product, selections: Selections): OptionGroup[] {
  const clean = sanitizeSelections(product, selections);
  return optionGroupsFor(product).filter((g) => g.required && !(clean[g.id]?.length));
}

export function optionsCents(product: Product, selections: Selections): number {
  const clean = sanitizeSelections(product, selections);
  let total = 0;
  for (const g of optionGroupsFor(product)) {
    for (const id of clean[g.id] ?? []) {
      total += g.choices.find((c) => c.id === id)?.priceCents ?? 0;
    }
  }
  return total;
}

export function unitCents(product: Product, selections: Selections): number {
  return product.priceCents + optionsCents(product, selections);
}

export function lineTotalCents(product: Product, selections: Selections, quantity: number): number {
  return unitCents(product, selections) * clampQty(quantity);
}

export type SelectedOption = { group: string; label: string; priceCents: number };

export function describeSelections(product: Product, selections: Selections): SelectedOption[] {
  const clean = sanitizeSelections(product, selections);
  const out: SelectedOption[] = [];
  for (const g of optionGroupsFor(product)) {
    for (const id of clean[g.id] ?? []) {
      const c = g.choices.find((x) => x.id === id);
      if (c) out.push({ group: g.title, label: c.label, priceCents: c.priceCents });
    }
  }
  return out;
}

/* ---------- Coupons ---------- */

export type CouponCode = "DEMO10" | "ENVIOGRATIS";

export const COUPONS: Record<CouponCode, { title: string; conditions: string }> = {
  DEMO10: {
    title: "10% de descuento en comida",
    conditions: "Aplica sobre el subtotal de productos y extras desde $10.00. No aplica al envío.",
  },
  ENVIOGRATIS: {
    title: "Envío gratis",
    conditions: "Descuenta solo el costo de envío de pedidos a domicilio. No descuenta productos.",
  },
};

export function parseCoupon(raw: string): CouponCode | null {
  const code = raw.trim().toUpperCase();
  return code === "DEMO10" || code === "ENVIOGRATIS" ? code : null;
}

export type Totals = {
  itemCount: number;
  subtotalCents: number;
  extrasCents: number;
  foodDiscountCents: number;
  deliveryFeeCents: number;
  deliveryDiscountCents: number;
  totalCents: number;
  couponApplied: boolean;
  couponMessage: string | null;
};

export function computeTotals(lines: CartLine[], method: Method, coupon: CouponCode | null): Totals {
  let subtotal = 0;
  let extras = 0;
  let count = 0;
  for (const line of lines) {
    const p = getProduct(line.productId);
    if (!p) continue;
    const q = clampQty(line.quantity);
    subtotal += lineTotalCents(p, line.selections, q);
    extras += optionsCents(p, line.selections) * q;
    count += q;
  }
  const deliveryFee = method === "delivery" && count > 0 ? DELIVERY_FEE_CENTS : 0;
  let foodDiscount = 0;
  let deliveryDiscount = 0;
  let applied = false;
  let message: string | null = null;

  if (coupon === "DEMO10") {
    if (subtotal >= DEMO10_MIN_CENTS) {
      foodDiscount = Math.round(subtotal * 0.1);
      applied = true;
    } else {
      message = "DEMO10 necesita un subtotal de comida desde $10.00.";
    }
  } else if (coupon === "ENVIOGRATIS") {
    if (method === "delivery" && deliveryFee > 0) {
      deliveryDiscount = deliveryFee;
      applied = true;
    } else if (method === "pickup") {
      message = "ENVIOGRATIS solo aplica a pedidos a domicilio; retirar en local no tiene costo de envío.";
    } else {
      message = "Agrega productos para usar ENVIOGRATIS.";
    }
  }

  return {
    itemCount: count,
    subtotalCents: subtotal,
    extrasCents: extras,
    foodDiscountCents: foodDiscount,
    deliveryFeeCents: deliveryFee,
    deliveryDiscountCents: deliveryDiscount,
    totalCents: subtotal - foodDiscount + deliveryFee - deliveryDiscount,
    couponApplied: applied,
    couponMessage: message,
  };
}

