import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { OFFICIAL_SITE, REGION_FILTER_OPTIONS, REGION_LABELS, STORES, type RegionFilter } from "@/lib/kfc/locations";

export const Route = createFileRoute("/restaurantes")({
  head: () => ({ meta: [
    { title: "Restaurantes · KFC Ecuador Demo" },
    { name: "description", content: "Lista de locales de ejemplo; consulta los reales en el sitio oficial." },
    { property: "og:title", content: "Restaurantes · KFC Ecuador Demo" },
    { property: "og:description", content: "Locales de demostración por región." },
  ] }),
  component: StoresPage,
});

function StoresPage() {
  const [region, setRegion] = useState<RegionFilter>("todas");
  const list = STORES.filter((s) => region === "todas" || s.region === region);
  return (
    <main className="mx-auto max-w-[1000px] px-4 py-10 lg:px-8">
      <h1 className="heading-display text-4xl">Restaurantes</h1>
      <p className="mt-2 text-sm text-muted-foreground">Locales de ejemplo por región. Para ubicaciones reales visita <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">kfc.com.ec</a>.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {REGION_FILTER_OPTIONS.map((r) => (
          <button key={r.id} type="button" aria-pressed={region === r.id} onClick={() => setRegion(r.id)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${region === r.id ? "bg-ink text-ink-foreground" : "bg-surface-strong"}`}>{r.label}</button>
        ))}
      </div>
      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {list.map((s) => <li key={s.id} className="rounded-2xl border p-4"><p className="font-display text-lg font-bold uppercase">{s.name}</p><p className="text-sm text-muted-foreground">{REGION_LABELS[s.region]} · {s.note}</p><p className="text-sm text-muted-foreground">{s.hours}</p></li>)}
      </ul>
    </main>
  );
}
