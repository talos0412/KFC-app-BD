/**
 * /menu       -> MenuPage + CategoriesGrid (grilla de categorías con imagen), igual que kfc.com.ec.
 * /menu/$slug -> CategoryPage: menú lateral (lg) / pestañas (móvil) + ProductsGrid de la categoría elegida.
 * Datos: réplica del catálogo en el nodo de la región del local elegido (Main si no hay local).
 */
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { api, precio, type CategoriaMenu } from "./api";
import { useEstado } from "./estado";
import { Migas } from "./ui";

const TAB = "ScrollableTabs__item focus-visible:border-primary cursor-pointer select-none snap-center focus:outline-none focus-visible:border focus-visible:outline-none py-3 z-10";
const TAB_ACTIVA = " ScrollableTabs__item--active relative before:content-[''] before:absolute before:bottom-[-1px] before:z-10 before:left-0 before:w-full before:h-1 before:bg-background-accent text-typography-accent";

export function useMenu() {
  const { catalogoId, local } = useEstado();
  return useQuery({
    queryKey: ["menu", catalogoId, local?.region ?? "main"],
    queryFn: () => api<{ nodo: string; categorias: CategoriaMenu[] }>(`/menu?catalogo=${catalogoId}${local ? `&region=${local.region}` : ""}`),
  });
}

const Nodo = ({ nodo }: { nodo?: string }) => (nodo ? <p className="font-kfc-sans-regular text-xs text-black/30 pb-4">Catálogo leído del nodo: {nodo}</p> : null);

export function PaginaMenu() {
  const q = useMenu();
  return (
    <div className="MenuPage layout bg-background-2 animate-page">
      <h1 className="sr-only">Menú</h1>
      <div className="layout-content flex flex-col gap-8 pb-8 sm:pb-16">
        <div className="CategoriesGrid section w-full">
          <div className="md:mb-10 md:mt-4"><h2 className="font-kfc-stripes-heavy text-typography-accent text-4xl uppercase sm:text-8xl">Menú</h2></div>
          {q.error && <p className="text-typography-accent font-kfc-sans-regular">{(q.error as Error).message}</p>}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 md:mt-0 md:grid-cols-4 md:gap-4 lg:grid-cols-6 lg:gap-6">
            {q.data?.categorias.map((c) => (
              <Link key={c.categoriaId} to="/menu/$slug" params={{ slug: c.slug }} className="animate-fade-in border-b-background-3 mb-2 flex flex-col justify-start border-b pb-2 md:mb-0">
                <figure className="flex flex-1 flex-col"><figcaption className="font-kfc-serif-heavy-italic flex flex-1 pl-2 text-base">{c.nombre}</figcaption></figure>
                <img alt={c.nombre} loading="lazy" width={200} height={200} decoding="async" src={c.imagen ?? ""} style={{ color: "transparent" }} />
              </Link>
            ))}
          </div>
        </div>
        <Nodo nodo={q.data?.nodo} />
      </div>
    </div>
  );
}

export function PaginaCategoria({ slug }: { slug: string }) {
  const navigate = useNavigate();
  const q = useMenu();
  const cats = q.data?.categorias ?? [];
  const activa = cats.find((c) => c.slug === slug) ?? cats[0];
  const tabs = useRef<HTMLUListElement>(null);
  const ir = (s: string) => navigate({ to: "/menu/$slug", params: { slug: s } });

  // Pestaña activa visible en móvil
  useEffect(() => { tabs.current?.querySelector(".ScrollableTabs__item--active")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [slug, cats.length]);

  const titulo = activa ? activa.nombre.charAt(0) + activa.nombre.slice(1).toLowerCase() : "";
  return (
    <div className="CategoryPage layout animate-page bg-background-2 relative">
      <div className="layout-bleed bg-background-2">
        <div className="mx-auto min-w-0 max-w-[1280px] px-6 xl:px-3">
          <Migas items={[{ texto: "Inicio", to: "/" }, { texto: "Menú", to: "/menu" }, { texto: titulo }]} />
        </div>
      </div>
      <div className="layout-content lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-10 lg:pb-8">
        <div className="CategoryTabs bg-background-2 sticky top-0 z-10 lg:max-h-screen lg:self-start lg:overflow-y-auto">
          <div className="CategoryTabsBar bg-background-2 border-background-semi-contrast overflow-hidden border-b px-6 lg:hidden">
            <div className="relative -mx-6">
              <ul ref={tabs} className="ScrollableTabs relative grid w-full snap-x snap-proximity list-none auto-cols-max grid-flow-col overflow-x-auto overflow-y-hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ScrollableTabs CategoryTabs gap-4 pl-12 pr-12 sm:pl-14 sm:pr-14">
                {cats.map((c) => (
                  <li key={c.categoriaId} className={TAB + (c === activa ? TAB_ACTIVA : "")} tabIndex={0} onClick={() => ir(c.slug)} onKeyDown={(e) => e.key === "Enter" && ir(c.slug)}>
                    <div className="animate-fade-in"><p id={`${c.nombre}-tab`} className="px-1 text-sm">{c.nombre}</p></div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <nav aria-label="Categorías" className="CategoryTabsList hidden lg:block">
            {cats.map((c) => (
              <button key={c.categoriaId} type="button" id={`${c.nombre}-tab-list`} onClick={() => ir(c.slug)}
                className={`border-background-semi-contrast w-full border-b py-3 text-left text-sm ${c === activa ? "text-typography-accent" : "text-black"}`}
                aria-current={c === activa ? "page" : undefined}>{c.nombre}</button>
            ))}
          </nav>
        </div>
        <h1 className="sr-only">{activa?.nombre}</h1>
        <div className="Category flex flex-col gap-4">
          {q.isLoading && <p className="text-typography-2 py-4 px-4 font-kfc-sans-regular">Cargando…</p>}
          {q.error && <p className="text-typography-accent px-4 py-4 font-kfc-sans-regular">{(q.error as Error).message}</p>}
          {activa && (
            <div className="ProductsGrid @container bg-background-2 rounded-[4px] px-4 pb-16 sm:px-5">
              <h2 id={activa.nombre} className="font-kfc-stripes-heavy text-typography-accent mb-3 line-clamp-2 break-words pl-2 pt-6 text-[clamp(1.25rem,9.5cqi,2.25rem)] uppercase leading-[1.35] sm:pt-3 sm:text-[clamp(2.25rem,9.5cqi,90px)]">{activa.nombre}</h2>
              <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 sm:gap-6 md:grid-cols-5">
                {activa.productos.map((p) => (
                  <div key={p.productoId} className="animate-fade-in flex w-full cursor-pointer flex-col py-2"
                    onClick={() => navigate({ to: "/products/$id/$slug", params: { id: String(p.productoId), slug: p.slug } })}>
                    <div className="relative w-full">
                      <img alt={p.nombre} loading="lazy" width={256} height={256} decoding="async" className="aspect-square w-full rounded-[4px] object-cover" src={p.imagen ?? ""} style={{ color: "transparent" }} />
                    </div>
                    <div>
                      <div className="ProductCard relative flex cursor-pointer flex-col gap-2 !gap-1 pt-2 sm:gap-2">
                        <p title={p.nombre} className="ProductCardName line-clamp-2 font-kfc-serif-heavy-italic text-xl uppercase">{p.nombre}</p>
                        <div className="ProductPrices flex flex-row flex-wrap items-center gap-1">
                          <p className="text-typography text-base font-kfc-sans-regular text-typography-accent self-center whitespace-nowrap">{precio(p.precio)}</p>
                        </div>
                        {p.descripcion && <p className="ProductCardDescription font-kfc-sans-regular line-clamp-2 max-h-[60px] text-sm text-black/60" title={p.descripcion}>{p.descripcion}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {!activa.productos.length && <p className="text-typography-2 py-4">No hay productos disponibles en esta categoría</p>}
              <Nodo nodo={q.data?.nodo} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
