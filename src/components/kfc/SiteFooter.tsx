import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { OFFICIAL_SITE } from "@/lib/kfc/locations";
import { DemoLabel } from "./DemoLabel";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-ink text-ink-foreground">
      <div className="stripes h-2" aria-hidden="true" />
      <div className="mx-auto grid max-w-[1320px] gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <span className="wordmark text-5xl">KFC</span>
          <p className="mt-3 max-w-xs text-sm text-ink-muted">
            Demostración educativa inspirada en KFC Ecuador. No es el sitio oficial y no está afiliada a la marca.
          </p>
        </div>
        <nav aria-label="Menú del pie">
          <h2 className="font-display text-lg font-bold uppercase">Ordena</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li><Link to="/menu" className="hover:text-ink-foreground">Menú completo</Link></li>
            <li><Link to="/menu/$category" params={{ category: "combos" }} className="hover:text-ink-foreground">Combos</Link></li>
            <li><Link to="/cupones" className="hover:text-ink-foreground">Cupones</Link></li>
            <li><Link to="/carrito" className="hover:text-ink-foreground">Carrito</Link></li>
          </ul>
        </nav>
        <nav aria-label="Información">
          <h2 className="font-display text-lg font-bold uppercase">KFC Demo</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li><Link to="/nosotros" className="hover:text-ink-foreground">Nosotros</Link></li>
            <li><Link to="/restaurantes" className="hover:text-ink-foreground">Restaurantes</Link></li>
            <li><Link to="/contactos" className="hover:text-ink-foreground">Contactos y preguntas</Link></li>
            <li><Link to="/perfil" className="hover:text-ink-foreground">Mi cuenta demo</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="font-display text-lg font-bold uppercase">Sitio oficial</h2>
          <p className="mt-3 text-sm text-ink-muted">Para pedidos reales, locales y atención al cliente visita:</p>
          <a
            href={OFFICIAL_SITE}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-ink-muted/40 px-4 py-2 text-sm font-semibold hover:bg-ink-soft"
          >
            kfc.com.ec <ExternalLink className="size-4" aria-hidden="true" />
            <span className="sr-only">(se abre en una pestaña nueva)</span>
          </a>
        </div>
      </div>
      <div className="border-t border-ink-muted/20">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-ink-muted sm:flex-row lg:px-8">
          <p>Imágenes de referencia pública usadas con fines educativos. Precios de demostración.</p>
          <DemoLabel tone="dark" />
        </div>
      </div>
    </footer>
  );
}

