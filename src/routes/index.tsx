import { createFileRoute, Link } from "@tanstack/react-router";
import { PromoCarousel } from "@/components/kfc/PromoCarousel";
import { Bike, Store, Ticket, ArrowRight } from "lucide-react";
import { CATEGORIES, POPULAR_IDS, getProduct } from "@/lib/kfc/catalog";
import { ProductCard } from "@/components/kfc/ProductCard";
import { useStore } from "@/lib/kfc/store";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "KFC Ecuador · Demo" },
    { name: "description", content: "Demo educativa no oficial inspirada en KFC Ecuador, con pedidos simulados." },
    { property: "og:title", content: "KFC Ecuador · Demo" },
    { property: "og:description", content: "Explora el menú y arma un pedido simulado." },
  ] }),
  component: Index,
});

function Index() {
  const { openLocation } = useStore();
  const popular = POPULAR_IDS.map(getProduct).filter((p) => !!p);
  return (
    <main>
      <PromoCarousel />
      <section className="mx-auto max-w-[1100px] px-4 py-12 text-center">
        <h1 className="heading-display text-3xl md:text-5xl">¿Cómo te gustaría ordenar hoy?</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <button onClick={() => openLocation({ method: "delivery", redirectTo: "/menu" })} className="group flex items-center justify-center gap-5 rounded-3xl bg-primary px-4 py-10 font-display text-3xl font-extrabold uppercase text-primary-foreground transition hover:bg-primary-hover"><Bike className="size-12 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />A domicilio<ArrowRight className="size-5" /></button>
          <button onClick={() => openLocation({ method: "pickup", redirectTo: "/menu" })} className="group flex items-center justify-center gap-5 rounded-3xl bg-primary px-4 py-10 font-display text-3xl font-extrabold uppercase text-primary-foreground transition hover:bg-primary-hover"><Store className="size-12" strokeWidth={1.5} />Recoge en el local<ArrowRight className="size-5 transition-transform group-hover:translate-x-1" /></button>
        </div>
        <Link to="/cupones" className="mt-5 flex items-center justify-center gap-3 rounded-2xl border border-dashed border-primary bg-primary/5 px-5 py-4 font-semibold text-primary"><Ticket className="size-6" />Tus antojos, con más beneficios. Descubre los cupones demo<ArrowRight className="size-4 shrink-0" /></Link>
      </section>
      <section className="mx-auto max-w-[1320px] px-4 lg:px-8">
        <div className="flex items-center justify-between"><h2 className="heading-display text-3xl">Encuentra tu favorito</h2><Link to="/menu" className="flex items-center gap-2 text-sm font-bold text-primary">Ver todo el menú<ArrowRight className="size-4" /></Link></div>
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.slice(0, 6).map((c) => (
            <li key={c.slug}><Link to="/menu/$category" params={{ category: c.slug }} className="block text-center"><img src={c.image} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" /><span className="mt-2 block font-display text-lg font-bold uppercase">{c.name}</span></Link></li>
          ))}
        </ul>
        <h2 className="heading-display mt-14 text-3xl">Los más antojados</h2>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
          {popular.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </main>
  );
}

