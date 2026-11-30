import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag, Ticket, User, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/kfc/store";
import { DemoLabel } from "./DemoLabel";
import { Wordmark } from "./Wordmark";

const NAV = [
  { to: "/menu", label: "Ordenar" },
  { to: "/contactos", label: "Contactos" },
  { to: "/restaurantes", label: "Restaurantes" },
  { to: "/nosotros", label: "Nosotros" },
] as const;

function SearchPill({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate({ to: "/buscar", search: { q: q.trim(), categoria: "" } });
    onDone?.();
  };
  return (
    <form role="search" onSubmit={submit} className="relative w-full">
      <label htmlFor={autoFocus ? "search-mobile" : "search-desktop"} className="sr-only">
        Buscar en el menú
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        id={autoFocus ? "search-mobile" : "search-desktop"}
        type="search"
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar en el menú"
        className="h-11 w-full rounded-full bg-surface-strong pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </form>
  );
}

export function SiteHeader() {
  const { totals, hydrated, setCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => setMobileOpen(false), [pathname]);
  const count = hydrated ? totals.itemCount : 0;

  return (
    <header className="sticky top-0 z-40 bg-background shadow-[0_1px_0_var(--color-border)]">
      <DemoLabel />
      <div className="mx-auto flex h-20 max-w-[1320px] items-center gap-4 px-4 lg:gap-8 lg:px-8">
        <button
          type="button"
          className="-ml-2 rounded-full p-2 lg:hidden"
          aria-label="Abrir menú de navegación"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="size-6" />
        </button>
        <Wordmark />
        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-6">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link
                  to={n.to}
                  className="text-[15px] font-semibold text-foreground transition-colors hover:text-primary"
                  activeProps={{ className: "text-primary" }}
                  activeOptions={{ exact: n.to !== "/menu" }}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden max-w-xs flex-1 lg:block">
          <SearchPill />
        </div>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <Link to="/buscar" search={{ q: "", categoria: "" }} className="rounded-full p-2.5 hover:bg-surface-strong lg:hidden" aria-label="Buscar en el menú">
            <Search className="size-[22px]" strokeWidth={1.75} />
          </Link>
          <Link to="/cupones" className="hidden flex-col items-center rounded-xl px-2 py-1 text-[11px] font-semibold hover:bg-surface-strong sm:flex" aria-label="Cupones">
            <Ticket className="size-[22px]" strokeWidth={1.75} aria-hidden="true" />
            <span aria-hidden="true">Cupones</span>
          </Link>
          <Link to="/perfil" className="hidden flex-col items-center rounded-xl px-2 py-1 text-[11px] font-semibold hover:bg-surface-strong sm:flex lg:hidden xl:flex" aria-label="Perfil">
            <User className="size-[22px]" strokeWidth={1.75} aria-hidden="true" />
            <span aria-hidden="true">Perfil</span>
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center rounded-xl px-2 py-1 text-[11px] font-semibold hover:bg-surface-strong"
            aria-label={`Abrir carrito, ${count} ${count === 1 ? "producto" : "productos"}`}
          >
            <ShoppingBag className="size-[22px]" strokeWidth={1.75} aria-hidden="true" />
            <span aria-hidden="true" className="hidden sm:block">Carrito</span>
            <span
              aria-hidden="true"
              className="absolute -top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground"
            >
              {count}
            </span>
          </button>
          <Button asChild variant="ink" className="ml-2 hidden h-11 px-5 md:inline-flex">
            <Link to="/perfil">
              <User aria-hidden="true" />
              Mi cuenta demo
            </Link>
          </Button>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-[88%] flex-col gap-0 p-0 sm:max-w-sm [&>button]:hidden">
          <div className="flex h-20 items-center justify-between border-b px-5">
            <SheetTitle asChild>
              <span className="wordmark text-4xl">KFC</span>
            </SheetTitle>
            <SheetDescription className="sr-only">Navegación del sitio de demostración</SheetDescription>
            <button type="button" className="rounded-full p-2 hover:bg-surface-strong" onClick={() => setMobileOpen(false)} aria-label="Cerrar menú">
              <X className="size-6" />
            </button>
          </div>
          <div className="p-5">
            <SearchPill onDone={() => setMobileOpen(false)} autoFocus />
          </div>
          <nav aria-label="Móvil" className="flex-1 overflow-y-auto px-3">
            <ul>
              {[...NAV, { to: "/cupones", label: "Cupones" } as const, { to: "/carrito", label: "Carrito" } as const, { to: "/perfil", label: "Mi cuenta demo" } as const].map((n) => (
                <li key={n.to}>
                  <Link
                    to={n.to}
                    className="block rounded-xl px-3 py-3.5 font-display text-2xl font-bold uppercase hover:bg-surface"
                    activeProps={{ className: "text-primary" }}
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t p-5">
            <DemoLabel />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}

