import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/nosotros")({
  head: () => ({ meta: [
    { title: "Nosotros · KFC Ecuador Demo" },
    { name: "description", content: "Sobre esta demostración educativa inspirada en KFC Ecuador." },
    { property: "og:title", content: "Nosotros · KFC Ecuador Demo" },
    { property: "og:description", content: "Demo educativa no oficial." },
  ] }),
  component: () => (
    <main className="mx-auto max-w-[800px] px-4 py-10 lg:px-8">
      <h1 className="heading-display text-5xl">Nosotros</h1>
      <p className="mt-4">KFC nació con el Coronel Harland Sanders y su Receta Original de pollo frito.</p>
      <p className="mt-3 text-muted-foreground">Este sitio es una demostración educativa no oficial: los pedidos son simulados y no está afiliado a la marca.</p>
    </main>
  ),
});

