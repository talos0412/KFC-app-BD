import { createFileRoute, Link } from "@tanstack/react-router";
import { CATEGORIES } from "@/lib/kfc/catalog";

export const Route = createFileRoute("/menu/")({
  head: () => ({ meta: [
    { title: "Menú · KFC Ecuador Demo" },
    { name: "description", content: "Explora las categorías del menú en esta demo no oficial de KFC Ecuador." },
    { property: "og:title", content: "Menú · KFC Ecuador Demo" },
    { property: "og:description", content: "Categorías del menú en una demo educativa con pedidos simulados." },
  ] }),
  component: MenuPage,
});

function MenuPage() {
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-10 lg:px-8">
      <h1 className="heading-display text-center text-4xl md:text-5xl">Nuestro menú</h1>
      <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {CATEGORIES.map((c) => (
          <li key={c.slug}>
            <Link to="/menu/$category" params={{ category: c.slug }} className="group block text-center">
              <img src={c.image} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover transition-transform group-hover:scale-[1.03]" />
              <span className="mt-2 block font-display text-lg font-bold uppercase leading-tight">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

