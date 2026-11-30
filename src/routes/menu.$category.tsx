import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { CATEGORIES, getCategory, productsIn } from "@/lib/kfc/catalog";
import { ProductCard } from "@/components/kfc/ProductCard";

export const Route = createFileRoute("/menu/$category")({
  loader: ({ params }) => {
    const category = getCategory(params.category);
    if (!category) throw notFound();
    return { slug: category.slug, name: category.name };
  },
  head: ({ loaderData }) => ({ meta: [
    { title: `${loaderData?.name ?? "Categoría"} · KFC Ecuador Demo` },
    { name: "description", content: `Productos de ${loaderData?.name ?? "la categoría"} en la demo no oficial de KFC Ecuador.` },
    { property: "og:title", content: `${loaderData?.name ?? "Categoría"} · KFC Ecuador Demo` },
    { property: "og:description", content: "Demo educativa con pedidos simulados." },
  ] }),
  component: CategoryPage,
});

function CategoryPage() {
  const { slug, name } = Route.useLoaderData();
  const products = productsIn(slug);
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8 lg:px-8">
      <nav aria-label="Categorías" className="scrollbar-none -mx-4 overflow-x-auto border-b px-4">
        <ul className="flex gap-6 whitespace-nowrap">
          {CATEGORIES.map((c) => (
            <li key={c.slug}>
              <Link to="/menu/$category" params={{ category: c.slug }} className="block border-b-4 border-transparent py-3 font-display font-bold uppercase" activeProps={{ className: "border-primary text-primary" }}>
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <h1 className="heading-display mt-8 text-4xl">{name}</h1>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </main>
  );
}

