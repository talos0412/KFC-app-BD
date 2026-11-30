import { createFileRoute, Link } from "@tanstack/react-router";
import { CATEGORIES } from "@/lib/kfc/catalog";
import { searchProducts } from "@/lib/kfc/search";
import { ProductCard } from "@/components/kfc/ProductCard";

export const Route = createFileRoute("/buscar")({
  validateSearch: (search: Record<string, unknown>) => ({ q: typeof search.q === "string" ? search.q.slice(0, 160) : "", categoria: typeof search.categoria === "string" && CATEGORIES.some(c => c.slug === search.categoria) ? search.categoria : "" }),
  head: () => ({ meta: [
    { title: "Buscar · KFC Ecuador Demo" },
    { name: "description", content: "Busca productos del menú de la demo no oficial de KFC Ecuador." },
    { property: "og:title", content: "Buscar · KFC Ecuador Demo" },
    { property: "og:description", content: "Búsqueda del menú sin distinguir tildes." },
  ] }),
  component: SearchPage,
});

function SearchPage() {
  const { q, categoria } = Route.useSearch();
  const navigate = Route.useNavigate();
  const results = searchProducts(q, categoria || undefined);
  return (
    <main className="mx-auto max-w-[1320px] px-4 py-8 lg:px-8">
      <h1 className="heading-display text-4xl">Buscar</h1>
      <label htmlFor="q" className="sr-only">Buscar productos</label>
      <input id="q" type="search" value={q} onChange={(e) => navigate({ search: (p) => ({ ...p, q: e.target.value }), replace: true })} placeholder="Ej. combo, alitas, economico" className="mt-4 h-12 w-full max-w-xl rounded-full bg-surface-strong px-5" />
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => navigate({ search: (p) => ({ ...p, categoria: "" }) })} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${categoria === "" ? "bg-ink text-ink-foreground" : "bg-surface-strong"}`}>Todas</button>
        {CATEGORIES.map((c) => (
          <button key={c.slug} type="button" aria-pressed={categoria === c.slug} onClick={() => navigate({ search: (p) => ({ ...p, categoria: c.slug }) })} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${categoria === c.slug ? "bg-ink text-ink-foreground" : "bg-surface-strong"}`}>{c.name}</button>
        ))}
      </div>
      {results.length === 0 ? (
        <div className="mt-10 text-center">
          <p className="text-lg font-semibold">No encontramos resultados.</p>
          <Link to="/buscar" search={{ q: "", categoria: "" }} className="mt-3 inline-block font-semibold text-primary underline">Limpiar búsqueda</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
          {results.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </main>
  );
}

