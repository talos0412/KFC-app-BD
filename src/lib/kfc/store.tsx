import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { getProduct } from "./catalog";
import { STORES, REGIONS, ZONES, type LocationChoice, type RegionFilter, describeLocation } from "./locations";
import {
  clampQty,
  missingRequired,
  computeTotals,
  describeSelections,
  lineKey,
  parseCoupon,
  sanitizeSelections,
  unitCents,
  type CartLine,
  type CouponCode,
  type Method,
  type Selections,
  type SelectedOption,
  type Totals,
} from "./pricing";

export type OrderLine = {
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unitCents: number;
  options: SelectedOption[];
};

export type PaymentMethod = "efectivo" | "tarjeta" | "transferencia";

export type Order = {
  id: string;
  createdAt: number;
  nickname: string;
  notes: string;
  method: Method;
  paymentMethod?: PaymentMethod;
  locationLabel: string;
  coupon: CouponCode | null;
  lines: OrderLine[];
  totals: Totals;
};

export type UserRole = "usuario" | "admin";

type Persisted = {
  cart: CartLine[];
  method: Method;
  location: LocationChoice | null;
  regionFilter: RegionFilter;
  role: UserRole;
  coupon: CouponCode | null;
  favorites: string[];
  orders: Order[];
  nickname: string;
};

const STORAGE_KEY = "kfc-ec-demo-v1";

const EMPTY: Persisted = {
  cart: [],
  method: "delivery",
  location: null,
  regionFilter: "todas",
  role: "usuario",
  coupon: null,
  favorites: [],
  orders: [],
  nickname: "",
};

function load(): Persisted {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const data = JSON.parse(raw) as Partial<Persisted>;
    const cart = Array.isArray(data.cart)
      ? data.cart.flatMap((l) => {
          const p = l && getProduct(l.productId);
          if (!p) return [];
          const selections = sanitizeSelections(p, l.selections ?? {});
          return [{ productId: p.id, selections, quantity: clampQty(l.quantity), key: lineKey(p.id, selections) }];
        })
      : [];
    const location = data.location ?? null;
    const validLocation =
      location &&
      ((location.method === "delivery" && REGIONS.includes(location.region) && ZONES[location.region].includes(location.zone)) ||
        (location.method === "pickup" && STORES.some((s) => s.id === location.storeId)))
        ? location
        : null;
    const regionFilter: RegionFilter =
      data.regionFilter && (data.regionFilter === "todas" || REGIONS.includes(data.regionFilter)) ? data.regionFilter : "todas";
    const role: UserRole = data.role === "admin" ? "admin" : "usuario";
    return {
      cart,
      method: data.method === "pickup" ? "pickup" : "delivery",
      location: validLocation,
      regionFilter,
      role,
      coupon: data.coupon ? parseCoupon(data.coupon) : null,
      favorites: Array.isArray(data.favorites) ? data.favorites.filter((id) => !!getProduct(id)) : [],
      orders: Array.isArray(data.orders) ? data.orders.filter(o => o && typeof o.id === "string" && typeof o.nickname === "string" && Number.isFinite(o.createdAt) && o.totals && Number.isFinite(o.totals.totalCents) && Array.isArray(o.lines) && o.lines.every(l => l && typeof l.name === "string" && Array.isArray(l.options) && l.options.every(x => x && typeof x.label === "string"))).slice(0, 30) : [],
      nickname: typeof data.nickname === "string" ? data.nickname.slice(0, 30) : "",
    };
  } catch {
    return EMPTY;
  }
}

export type ProductModalState = {
  productId: string;
  editingKey?: string;
  selections?: Selections;
  quantity?: number;
} | null;

type StoreValue = Persisted & {
  hydrated: boolean;
  totals: Totals;
  addToCart: (productId: string, selections: Selections, quantity: number) => void;
  replaceLine: (oldKey: string, productId: string, selections: Selections, quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
  setMethod: (m: Method) => void;
  setLocation: (loc: LocationChoice) => void;
  setRegionFilter: (r: RegionFilter) => void;
  setRole: (role: UserRole) => void;
  applyCoupon: (raw: string) => { ok: boolean; code: CouponCode | null };
  removeCoupon: () => void;
  toggleFavorite: (id: string) => void;
  setNickname: (n: string) => void;
  placeOrder: (input: { nickname: string; notes: string; paymentMethod?: PaymentMethod }) => Order | null;
  clearHistory: () => void;
  // UI
  productModal: ProductModalState;
  openProduct: (s: NonNullable<ProductModalState>) => void;
  closeProduct: () => void;
  locationOpen: boolean;
  locationRedirect: string | null;
  openLocation: (opts?: { method?: Method; redirectTo?: string }) => void;
  closeLocation: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function newOrderId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `DEMO-${s}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [productModal, setProductModal] = useState<ProductModalState>(null);
  const [locationOpen, setLocationOpen] = useState(false);
  const [locationRedirect, setLocationRedirect] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const skipSave = useRef(true);

  useEffect(() => {
    setState(load());
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setState(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [state, hydrated]);

  const totals = useMemo(() => computeTotals(state.cart, state.method, state.coupon), [state.cart, state.method, state.coupon]);

  const mergeInto = (cart: CartLine[], productId: string, selections: Selections, quantity: number) => {
    const p = getProduct(productId);
    if (!p) return cart;
    const clean = sanitizeSelections(p, selections);
    const key = lineKey(productId, clean);
    const existing = cart.find((l) => l.key === key);
    if (existing) {
      return cart.map((l) => (l.key === key ? { ...l, quantity: clampQty(l.quantity + quantity) } : l));
    }
    return [...cart, { key, productId, selections: clean, quantity: clampQty(quantity) }];
  };

  const addToCart = useCallback((productId: string, selections: Selections, quantity: number) => {
    setState((s) => ({ ...s, cart: mergeInto(s.cart, productId, selections, quantity) }));
  }, []);

  const replaceLine = useCallback((oldKey: string, productId: string, selections: Selections, quantity: number) => {
    setState((s) => {
      const idx = s.cart.findIndex((l) => l.key === oldKey);
      const without = s.cart.filter((l) => l.key !== oldKey);
      const p = getProduct(productId);
      if (!p) return s;
      const clean = sanitizeSelections(p, selections);
      const key = lineKey(productId, clean);
      const dup = without.find((l) => l.key === key);
      if (dup) {
        return { ...s, cart: without.map((l) => (l.key === key ? { ...l, quantity: clampQty(l.quantity + quantity) } : l)) };
      }
      const next = [...without];
      next.splice(idx < 0 ? next.length : idx, 0, { key, productId, selections: clean, quantity: clampQty(quantity) });
      return { ...s, cart: next };
    });
  }, []);

  const value: StoreValue = {
    ...state,
    hydrated,
    totals,
    addToCart,
    replaceLine,
    setQuantity: (key, quantity) =>
      setState((s) => ({ ...s, cart: s.cart.map((l) => (l.key === key ? { ...l, quantity: clampQty(quantity) } : l)) })),
    removeLine: (key) => setState((s) => ({ ...s, cart: s.cart.filter((l) => l.key !== key) })),
    clearCart: () => setState((s) => ({ ...s, cart: [], coupon: null })),
    setMethod: (method) => setState((s) => ({ ...s, method })),
    setLocation: (location) => setState((s) => ({ ...s, location, method: location.method })),
    setRegionFilter: (regionFilter) => setState((s) => ({ ...s, regionFilter })),
    setRole: (role) => setState((s) => ({ ...s, role })),
    applyCoupon: (raw) => {
      const code = parseCoupon(raw);
      if (code) setState((s) => ({ ...s, coupon: code }));
      return { ok: !!code, code };
    },
    removeCoupon: () => setState((s) => ({ ...s, coupon: null })),
    toggleFavorite: (id) =>
      setState((s) => ({
        ...s,
        favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
      })),
    setNickname: (nickname) => setState((s) => ({ ...s, nickname: nickname.slice(0, 30) })),
    placeOrder: ({ nickname, notes, paymentMethod = "efectivo" }) => {
      if (state.cart.length === 0 || !state.location || state.location.method !== state.method || state.cart.some(l => { const p = getProduct(l.productId); return !p || missingRequired(p, l.selections).length > 0; })) return null;
      const lines: OrderLine[] = state.cart.flatMap((l) => {
        const p = getProduct(l.productId);
        if (!p) return [];
        return [{
          productId: p.id,
          name: p.name,
          image: p.image,
          quantity: l.quantity,
          unitCents: unitCents(p, l.selections),
          options: describeSelections(p, l.selections),
        }];
      });
      const order: Order = {
        id: newOrderId(),
        createdAt: Date.now(),
        nickname: nickname.trim().slice(0, 30) || "Cliente demo",
        notes: notes.trim().slice(0, 200),
        method: state.method,
        paymentMethod,
        locationLabel: describeLocation(state.location),
        coupon: totals.couponApplied ? state.coupon : null,
        lines,
        totals,
      };
      const loc = state.location;
      const region =
        loc.method === "delivery"
          ? loc.region
          : STORES.find((st) => st.id === loc.storeId)?.region ?? "costa";
      void fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: order.id,
          region,
          storeId: loc.method === "pickup" ? loc.storeId : null,
          method: order.method,
          locationLabel: order.locationLabel,
          nickname: order.nickname,
          notes: order.notes,
          couponCode: order.coupon,
          subtotalCents: order.totals.subtotalCents,
          discountCents: order.totals.foodDiscountCents,
          deliveryCents: order.totals.deliveryFeeCents,
          totalCents: order.totals.totalCents,
          paymentMethod,
          lines: order.lines,
        }),
      }).catch(() => {});
      setState((s) => ({ ...s, orders: [order, ...s.orders].slice(0, 30), cart: [], coupon: null, nickname: nickname.trim().slice(0, 30) || s.nickname }));
      return order;
    },
    clearHistory: () => setState((s) => ({ ...s, orders: [] })),
    productModal,
    openProduct: (m) => setProductModal(m),
    closeProduct: () => setProductModal(null),
    locationOpen,
    locationRedirect,
    openLocation: (opts) => {
      if (opts?.method) setState((s) => ({ ...s, method: opts.method! }));
      setLocationRedirect(opts?.redirectTo ?? null);
      setLocationOpen(true);
    },
    closeLocation: () => {
      setLocationOpen(false);
      setLocationRedirect(null);
    },
    cartOpen,
    setCartOpen,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

