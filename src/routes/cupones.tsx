import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { COUPONS, type CouponCode } from "@/lib/kfc/pricing";
import { useStore } from "@/lib/kfc/store";

export const Route = createFileRoute("/cupones")({
  head: () => ({ meta: [
    { title: "Cupones · KFC Ecuador Demo" },
    { name: "description", content: "Cupones de ejemplo para probar el carrito simulado." },
    { property: "og:title", content: "Cupones · KFC Ecuador Demo" },
    { property: "og:description", content: "Cupones de demostración DEMO10 y ENVIOGRATIS." },
  ] }),
  component: CuponesPage,
});

function CuponesPage() {
  const { applyCoupon, coupon } = useStore();
  return (
    <main className="mx-auto max-w-[1000px] px-4 py-10 lg:px-8">
      <h1 className="heading-display text-4xl">Cupones demo</h1>
      <p className="mt-2 text-muted-foreground">Cupones de ejemplo, no son promociones oficiales.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {(Object.keys(COUPONS) as CouponCode[]).map((code) => (
          <div key={code} className="rounded-2xl border p-6">
            <p className="font-display text-3xl font-extrabold text-primary">{code}</p>
            <p className="mt-1 font-semibold">{COUPONS[code].title}</p>
            <p className="mt-2 text-sm text-muted-foreground">{COUPONS[code].conditions}</p>
            <button type="button" onClick={() => { applyCoupon(code); toast.success(`Código ${code} guardado`, { description: "El descuento se calcula en el carrito según sus condiciones." }); }} className="mt-4 rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground hover:bg-primary-hover">
              {coupon === code ? "Seleccionado" : "Usar cupón"}
            </button>
          </div>
        ))}
      </div>
      <Link to="/carrito" className="mt-6 inline-block font-semibold text-primary underline">Ir al carrito</Link>
    </main>
  );
}

