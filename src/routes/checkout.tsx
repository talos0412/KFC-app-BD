import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Banknote, CreditCard, Landmark, MapPin, ShieldCheck } from "lucide-react";
import { useStore, type PaymentMethod } from "@/lib/kfc/store";
import { describeLocation } from "@/lib/kfc/locations";
import { getProduct } from "@/lib/kfc/catalog";
import { lineTotalCents } from "@/lib/kfc/pricing";
import { formatUSD } from "@/lib/kfc/money";
import { OrderTotals } from "@/components/kfc/OrderTotals";

export const Route = createFileRoute("/checkout")({ head: () => ({ meta: [{ title: "Confirmar pedido de prueba · KFC Demo" }] }), component: Checkout });

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; Icon: typeof Banknote }[] = [
  { id: "efectivo", label: "Efectivo", Icon: Banknote },
  { id: "tarjeta", label: "Tarjeta", Icon: CreditCard },
  { id: "transferencia", label: "Transferencia", Icon: Landmark },
];

function Checkout() {
  const s = useStore();
  const navigate = useNavigate();
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("efectivo");
  const [error, setError] = useState("");
  const submitted = useRef(false);
  const location = s.location?.method === s.method ? s.location : null;
  if (!s.hydrated) return <main className="p-12 text-center">Cargando tu pedido…</main>;
  if (!s.cart.length) {
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="heading-display text-4xl">Primero, algo delicioso</h1>
        <p className="mt-3">Agrega productos para probar la confirmación del pedido.</p>
        <Link to="/menu" className="mt-6 inline-block rounded-full bg-primary px-8 py-3 font-bold text-white">
          Explorar menú
        </Link>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-[1100px] px-4 py-10 lg:px-8">
      <Link to="/carrito" className="text-sm font-semibold text-primary">← Volver al carrito</Link>
      <h1 className="heading-display mt-4 text-4xl md:text-5xl">Un paso más para tu antojo</h1>
      <p className="mt-2 text-muted-foreground">Confirma tu pedido de autoservicio. Se registrará en la base regional correspondiente.</p>
      <form
        className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_360px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (submitted.current) return;
          if (!location) {
            setError("Selecciona una región, zona o local para continuar.");
            s.openLocation();
            return;
          }
          submitted.current = true;
          const order = s.placeOrder({ nickname: s.nickname, notes, paymentMethod });
          if (order) navigate({ to: "/pedido/$id", params: { id: order.id } });
          else {
            submitted.current = false;
            setError("Revisa las opciones obligatorias de los productos y tu ubicación.");
          }
        }}
      >
        <div className="space-y-5">
          <section className="rounded-2xl border p-6">
            <h2 className="heading-display text-2xl">1. ¿Cómo lo prefieres?</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {([["delivery", "A domicilio"], ["pickup", "Recoger en local"]] as const).map(([method, label]) => (
                <button
                  key={method}
                  type="button"
                  aria-pressed={s.method === method}
                  onClick={() => s.setMethod(method)}
                  className={`rounded-full border-2 p-3 font-semibold ${s.method === method ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => s.openLocation()} className="mt-4 flex w-full items-center gap-3 rounded-xl bg-surface p-4 text-left">
              <MapPin className="size-5 shrink-0 text-primary" />
              <span className="flex-1">{describeLocation(location)}</span>
              <span className="text-sm font-bold text-primary">Cambiar</span>
            </button>
          </section>

          <section className="rounded-2xl border p-6">
            <h2 className="heading-display text-2xl">2. Dale tu toque</h2>
            <label className="mt-4 block text-sm font-semibold">
              Apodo (opcional)
              <input value={s.nickname} onChange={(e) => s.setNickname(e.target.value)} maxLength={30} placeholder="Ej. Amante del crispy" autoComplete="off" className="mt-2 h-12 w-full rounded-xl border px-4" />
            </label>
            <label className="mt-4 block text-sm font-semibold">
              Nota de prueba (opcional)
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} rows={3} placeholder="Una nota para tu recibo de demostración" className="mt-2 w-full resize-y rounded-xl border p-4" />
            </label>
          </section>

          <section className="rounded-2xl border p-6">
            <h2 className="heading-display text-2xl">3. Forma de pago</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {PAYMENT_OPTIONS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={paymentMethod === id}
                  onClick={() => setPaymentMethod(id)}
                  className={`flex items-center justify-center gap-2 rounded-2xl border-2 p-3.5 text-sm font-bold ${
                    paymentMethod === id ? "border-primary bg-primary/5 text-primary" : "border-border"
                  }`}
                >
                  <Icon className="size-4" />
                  {label}
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="rounded-2xl bg-surface p-6">
          <h2 className="heading-display text-2xl">Tu pedido</h2>
          <ul className="my-5 space-y-3 border-b pb-5">
            {s.cart.map((l) => {
              const p = getProduct(l.productId);
              return (
                p && (
                  <li key={l.key} className="flex justify-between gap-4 text-sm">
                    <span>{l.quantity} × {p.name}</span>
                    <strong className="shrink-0">{formatUSD(lineTotalCents(p, l.selections, l.quantity))}</strong>
                  </li>
                )
              );
            })}
          </ul>
          <OrderTotals totals={s.totals} />
          {s.totals.couponMessage && <p className="mt-3 text-sm text-primary">{s.totals.couponMessage}</p>}
          <div className="my-5 flex gap-2 rounded-xl bg-white p-3 text-sm">
            <ShieldCheck className="size-5 shrink-0 text-primary" />
            <p>Pago simulado ({paymentMethod}). Se guarda localmente y en la BD regional si está conectada.</p>
          </div>
          {error && <p role="alert" className="mb-3 text-sm text-primary">{error}</p>}
          <button type="submit" className="w-full rounded-full bg-primary px-5 py-4 font-bold text-white hover:bg-primary-hover">
            Confirmar pedido
          </button>
        </aside>
      </form>
    </main>
  );
}
