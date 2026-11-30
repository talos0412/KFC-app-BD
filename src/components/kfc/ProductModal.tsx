import { Check, Heart, Minus, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Dialog, DialogClose, DialogDescription, DialogPortal, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { getCategory, getProduct, optionGroupsFor, type Product } from "@/lib/kfc/catalog";
import { formatUSD } from "@/lib/kfc/money";
import { MAX_QTY, MIN_QTY, clampQty, lineTotalCents, missingRequired, type Selections } from "@/lib/kfc/pricing";
import { useStore, type ProductModalState } from "@/lib/kfc/store";

export function ProductModal() {
  const { productModal, closeProduct } = useStore();
  const product = productModal ? getProduct(productModal.productId) : undefined;
  return (
    <Dialog open={!!product} onOpenChange={(o) => !o && closeProduct()}>
      <DialogPortal>
        <DialogOverlay className="bg-ink/70" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background shadow-pop duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 md:inset-auto md:left-1/2 md:top-1/2 md:h-[min(88vh,720px)] md:w-[min(92vw,1040px)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl"
        >
          {product && productModal && (
            <ProductConfigurator key={`${product.id}-${productModal.editingKey ?? "new"}`} product={product} state={productModal} />
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

function ProductConfigurator({ product, state }: { product: Product; state: NonNullable<ProductModalState> }) {
  const { addToCart, replaceLine, closeProduct, favorites, toggleFavorite, setCartOpen } = useStore();
  const groups = optionGroupsFor(product);
  const [selections, setSelections] = useState<Selections>(state.selections ?? {});
  const [qty, setQty] = useState(clampQty(state.quantity ?? 1));
  const [showErrors, setShowErrors] = useState(false);
  const groupRefs = useRef<Record<string, HTMLFieldSetElement | null>>({});
  const missing = missingRequired(product, selections);
  const total = lineTotalCents(product, selections, qty);
  const isFav = favorites.includes(product.id);
  const editing = !!state.editingKey;
  const category = getCategory(product.category);

  const toggle = (groupId: string, choiceId: string, single: boolean) => {
    setSelections((s) => {
      const cur = s[groupId] ?? [];
      if (single) return { ...s, [groupId]: [choiceId] };
      return { ...s, [groupId]: cur.includes(choiceId) ? cur.filter((c) => c !== choiceId) : [...cur, choiceId] };
    });
  };

  const submit = () => {
    if (missing.length) {
      setShowErrors(true);
      const el = groupRefs.current[missing[0]?.id ?? ""];
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
      return;
    }
    if (editing) {
      replaceLine(state.editingKey!, product.id, selections, qty);
      toast.success("Producto actualizado en el carrito");
    } else {
      addToCart(product.id, selections, qty);
      toast.success(`${qty} × ${product.name} agregado al carrito`, {
        action: { label: "Ver carrito", onClick: () => setCartOpen(true) },
      });
    }
    closeProduct();
  };

  return (
    <div className="grid h-full min-h-0 grid-rows-[auto_1fr] md:grid-cols-[46%_54%] md:grid-rows-1">
      <div className="relative flex items-center justify-center bg-surface md:h-full">
        <img
          src={product.image}
          alt={product.name}
          className={product.verified ? "food-photo aspect-square h-[34vh] w-auto p-4 md:h-auto md:w-full md:p-10" : "aspect-square h-[34vh] w-auto object-cover md:h-auto md:w-full"}
        />
        <DialogClose
          className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full bg-background shadow-card hover:bg-surface-strong md:hidden"
          aria-label="Cerrar"
        >
          <X className="size-5" />
        </DialogClose>
      </div>

      <div className="flex min-h-0 flex-col">
        <div className="flex-1 overflow-y-auto px-5 pb-6 pt-5 md:px-8 md:pt-8">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              {category && <p className="text-xs font-bold uppercase tracking-wider text-primary">{category.name}</p>}
              <DialogTitle className="heading-display mt-1 text-3xl md:text-4xl">{product.name}</DialogTitle>
            </div>
            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-pressed={isFav}
              aria-label={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
              className="flex size-10 items-center justify-center rounded-full border hover:bg-surface"
            >
              <Heart className={isFav ? "size-5 fill-primary text-primary" : "size-5"} />
            </button>
            <DialogClose className="hidden size-10 items-center justify-center rounded-full border hover:bg-surface md:flex" aria-label="Cerrar">
              <X className="size-5" />
            </DialogClose>
          </div>
          <DialogDescription className="mt-2 text-sm text-muted-foreground">{product.description}</DialogDescription>
          <p className="mt-3 text-xl font-extrabold">{formatUSD(product.priceCents)}</p>
          <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-xs text-muted-foreground">
            {product.verified
              ? "Nombre, foto y precio de referencia pública observados en el sitio oficial; pueden cambiar. Demo sin venta real."
              : "Producto de muestra: nombre, precio y foto de categoría son ilustrativos y no están verificados con el catálogo oficial."}
          </p>

          {groups.length === 0 && (
            <p className="mt-6 text-sm text-muted-foreground">Este producto no tiene opciones adicionales.</p>
          )}

          {groups.map((g) => {
            const sel = selections[g.id] ?? [];
            const hasError = showErrors && g.required && sel.length === 0;
            const single = g.type === "single";
            const errorId = `err-${g.id}`;
            return (
              <fieldset
                key={g.id}
                ref={(el) => {
                  groupRefs.current[g.id] = el;
                }}
                className={`mt-6 rounded-2xl border p-4 ${hasError ? "border-primary bg-primary-soft" : ""}`}
                aria-describedby={hasError ? errorId : undefined}
                aria-invalid={hasError || undefined}
              >
                <legend className="flex w-full items-center justify-between gap-2 px-1">
                  <span className="font-display text-xl font-bold uppercase">{g.title}</span>
                </legend>
                <div className="-mt-1 mb-3 flex items-center gap-2 px-1">
                  <span
                    className={
                      g.required
                        ? "rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-foreground"
                        : "rounded-full bg-surface-strong px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground"
                    }
                  >
                    {g.required ? "Obligatorio" : "Opcional"}
                  </span>
                  {g.hint && g.required === false && <span className="text-xs text-muted-foreground">{g.hint.replace("Opcional · ", "")}</span>}
                </div>
                {hasError && (
                  <p id={errorId} role="alert" className="mb-2 px-1 text-sm font-semibold text-primary">
                    Selecciona una opción para continuar.
                  </p>
                )}
                <div className="space-y-2">
                  {g.choices.map((c) => {
                    const checked = sel.includes(c.id);
                    const id = `${g.id}-${c.id}`;
                    return (
                      <label
                        key={c.id}
                        htmlFor={id}
                        className={`relative flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring ${
                          checked ? "border-ink bg-surface" : "hover:bg-surface"
                        }`}
                      >
                        <input
                          id={id}
                          type={single ? "radio" : "checkbox"}
                          name={g.id}
                          value={c.id}
                          checked={checked}
                          onChange={() => toggle(g.id, c.id, single)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex size-5 shrink-0 items-center justify-center border-2 ${single ? "rounded-full" : "rounded-md"} ${
                            checked ? "border-primary bg-primary text-primary-foreground" : "border-input"
                          }`}
                        >
                          {checked && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        <span className="flex-1 text-sm font-semibold">{c.label}</span>
                        <span className="text-sm text-muted-foreground">{c.priceCents > 0 ? `+${formatUSD(c.priceCents)}` : "Incluido"}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="sticky bottom-0 flex items-center gap-3 border-t bg-background px-5 py-4 md:px-8">
          <div className="flex items-center rounded-full border" role="group" aria-label="Cantidad">
            <button
              type="button"
              onClick={() => setQty((q) => clampQty(q - 1))}
              disabled={qty <= MIN_QTY}
              className="flex size-11 items-center justify-center rounded-full hover:bg-surface disabled:opacity-40"
              aria-label="Disminuir cantidad"
            >
              <Minus className="size-4" />
            </button>
            <span className="w-8 text-center text-lg font-bold" aria-live="polite" aria-label={`Cantidad ${qty}`}>
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => clampQty(q + 1))}
              disabled={qty >= MAX_QTY}
              className="flex size-11 items-center justify-center rounded-full hover:bg-surface disabled:opacity-40"
              aria-label="Aumentar cantidad"
            >
              <Plus className="size-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={submit}
            className="flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-full bg-primary px-4 font-display text-base font-bold uppercase tracking-wide text-primary-foreground hover:bg-primary-hover sm:px-6 sm:text-lg"
          >
            <span>{editing ? "Actualizar" : "Agregar"}</span>
            <span aria-live="polite">{formatUSD(total)}</span>
          </button>
        </div>
        {showErrors && missing.length > 0 && (
          <p className="sr-only" role="status">
            Faltan opciones obligatorias: {missing.map((m) => m.title).join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}

