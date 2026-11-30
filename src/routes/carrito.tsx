import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { getProduct } from "@/lib/kfc/catalog";
import { formatUSD } from "@/lib/kfc/money";
import { describeSelections, lineTotalCents } from "@/lib/kfc/pricing";
import { useStore } from "@/lib/kfc/store";

export const Route = createFileRoute("/carrito")({
  head: () => ({ meta: [
    { title: "Carrito · KFC Ecuador Demo" },
    { name: "description", content: "Revisa tu carrito de pedido simulado." },
    { property: "og:title", content: "Carrito · KFC Ecuador Demo" },
    { property: "og:description", content: "Carrito de una demo no oficial; no se procesan pagos." },
  ] }),
  component: CartPage,
});

function CartPage() {
  const s = useStore();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const t = s.totals;
  return (
    <main className="mx-auto max-w-[1100px] px-4 py-10 lg:px-8">
      <h1 className="heading-display text-4xl">Tu carrito</h1>
      {s.cart.length === 0 ? (
        <p className="mt-6">Tu carrito está vacío. <Link to="/menu" className="font-semibold text-primary underline">Ver menú</Link></p>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <ul className="space-y-4">
            {s.cart.map((l) => {
              const p = getProduct(l.productId);
              if (!p) return null;
              return (
                <li key={l.key} className="flex gap-4 rounded-2xl border p-4">
                  <img src={p.image} alt="" className="size-20 rounded-xl bg-surface object-contain" />
                  <div className="flex-1">
                    <p className="font-display text-lg font-bold uppercase">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{describeSelections(p, l.selections).map((o) => o.label).join(" · ")}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button type="button" aria-label="Disminuir" onClick={() => s.setQuantity(l.key, l.quantity - 1)} className="size-8 rounded-full border">−</button>
                      <span aria-label={`Cantidad ${l.quantity}`}>{l.quantity}</span>
                      <button type="button" aria-label="Aumentar" onClick={() => s.setQuantity(l.key, l.quantity + 1)} className="size-8 rounded-full border">+</button>
                      <button type="button" onClick={() => s.openProduct({ productId: p.id, editingKey: l.key, selections: l.selections, quantity: l.quantity })} className="ml-2 text-sm font-semibold underline">Editar</button>
                      <button type="button" onClick={() => s.removeLine(l.key)} className="text-sm font-semibold text-primary underline">Eliminar</button>
                    </div>
                  </div>
                  <p className="font-bold">{formatUSD(lineTotalCents(p, l.selections, l.quantity))}</p>
                </li>
              );
            })}
          </ul>
          <aside className="h-fit rounded-2xl bg-surface p-5">
            <div className="flex gap-2">
              <button type="button" onClick={() => s.setMethod("delivery")} aria-pressed={s.method === "delivery"} className={`flex-1 rounded-full py-2 text-sm font-bold ${s.method === "delivery" ? "bg-primary text-primary-foreground" : "bg-background"}`}>Domicilio</button>
              <button type="button" onClick={() => s.setMethod("pickup")} aria-pressed={s.method === "pickup"} className={`flex-1 rounded-full py-2 text-sm font-bold ${s.method === "pickup" ? "bg-primary text-primary-foreground" : "bg-background"}`}>Retiro</button>
            </div>
            <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); const r = s.applyCoupon(code); setMsg(r.ok ? `Código ${r.code} guardado. El descuento depende de sus condiciones.` : "Cupón no válido"); }}>
              <label htmlFor="coupon" className="sr-only">Cupón</label>
              <input id="coupon" maxLength={30} value={code} onChange={(e) => setCode(e.target.value)} placeholder="DEMO10 o ENVIOGRATIS" className="h-10 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm" />
              <button type="submit" className="rounded-full bg-ink px-4 text-sm font-bold text-ink-foreground">Aplicar</button>
            </form>
            {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
            {t.couponMessage && <p className="mt-2 text-sm text-primary">{t.couponMessage}</p>}
            {s.coupon && <button type="button" onClick={s.removeCoupon} className="mt-1 text-xs underline">Quitar cupón {s.coupon}</button>}
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatUSD(t.subtotalCents)}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>Incluye extras</dt><dd>{formatUSD(t.extrasCents)}</dd></div>
              {t.foodDiscountCents > 0 && <div className="flex justify-between"><dt>Descuento DEMO10</dt><dd>−{formatUSD(t.foodDiscountCents)}</dd></div>}
              <div className="flex justify-between"><dt>Envío demo</dt><dd>{formatUSD(t.deliveryFeeCents)}</dd></div>
              {t.deliveryDiscountCents > 0 && <div className="flex justify-between"><dt>ENVIOGRATIS</dt><dd>−{formatUSD(t.deliveryDiscountCents)}</dd></div>}
              <div className="flex justify-between border-t pt-2 text-lg font-extrabold"><dt>Total</dt><dd>{formatUSD(t.totalCents)}</dd></div>
            </dl>
            <Link to="/checkout" className="mt-5 block rounded-full bg-primary p-4 text-center font-bold text-white hover:bg-primary-hover">Continuar con mi pedido</Link>
            <Link to="/menu" className="mt-3 block text-center text-sm font-semibold underline">Agregar más productos</Link>
            <p className="mt-3 text-xs text-muted-foreground">Demo sin pagos reales ni cargos ocultos.</p>
          </aside>
        </div>
      )}
    </main>
  );
}

