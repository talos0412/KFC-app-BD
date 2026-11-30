import { createFileRoute } from "@tanstack/react-router";
import { OFFICIAL_SITE } from "@/lib/kfc/locations";

export const Route = createFileRoute("/contactos")({
  head: () => ({ meta: [
    { title: "Contactos · KFC Ecuador Demo" },
    { name: "description", content: "Preguntas frecuentes de la demo y enlace al sitio oficial." },
    { property: "og:title", content: "Contactos · KFC Ecuador Demo" },
    { property: "og:description", content: "Esta demo no envía mensajes a KFC." },
  ] }),
  component: () => (
    <main className="mx-auto max-w-[800px] px-4 py-10 lg:px-8">
      <h1 className="heading-display text-5xl">Contactos</h1>
      <dl className="mt-6 space-y-4">
        <div><dt className="font-bold">¿Mi pedido es real?</dt><dd className="text-muted-foreground">No. Todos los pedidos son simulados y no se cobra nada.</dd></div>
        <div><dt className="font-bold">¿Puedo escribir a KFC desde aquí?</dt><dd className="text-muted-foreground">No, esta demo no envía mensajes. Usa el <a href={OFFICIAL_SITE} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">sitio oficial</a>.</dd></div>
      </dl>
    </main>
  ),
});

