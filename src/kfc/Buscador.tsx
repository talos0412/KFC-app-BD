/** Búsqueda del navbar: markup literal del Dropdown/SearchBarItem de kfc.com.ec; resultados de la réplica regional. */
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import T from "./plantillas.json";
import { api, precio } from "./api";
import { useEstado } from "./estado";

type Res = { productoId: number; nombre: string; slug: string; descripcion: string | null; imagen: string | null; precio: number };

export function Buscador() {
  const { catalogoId, local } = useEstado();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [debounced, setDebounced] = useState("");
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const fuera = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, []);
  const r = useQuery({
    queryKey: ["buscar", debounced, catalogoId, local?.region],
    queryFn: () => api<{ resultados: Res[] }>(`/buscar?q=${encodeURIComponent(debounced)}&catalogo=${catalogoId}${local ? `&region=${local.region}` : ""}`),
    enabled: debounced.length >= 2,
  });
  const ir = (x: Res) => { setAbierto(false); setQ(""); navigate({ to: "/products/$id/$slug", params: { id: String(x.productoId), slug: x.slug } }); };
  const res = r.data?.resultados ?? [];

  return (
    <div ref={raiz} tabIndex={-1} className="Dropdown relative SearchBar__dropdown flex max-w-full flex-1 rounded-[inherit]">
      <div className="relative flex w-full flex-1 overflow-hidden rounded-[inherit] bg-inherit">
        <button className="flex w-9 items-center justify-center border-none bg-inherit py-0 px-2 shadow-none outline-none [&>.Button__loading]:stroke-black [&>.Button__loading]:pl-2 text-inherit cursor-pointer hover:bg-neutral-200 active:bg-neutral-100"
          tabIndex={0} aria-label="search" type="button" onClick={() => res[0] && ir(res[0])}>
          <div dangerouslySetInnerHTML={{ __html: T.lupa }} />
        </button>
        <input placeholder="Buscar" className="SearchBar__input min-w-0 max-w-full flex-1 border-none bg-inherit px-2 py-3 pl-1 font-[inherit] text-inherit focus:outline-none text-base md:text-sm"
          tabIndex={0} type="text" value={q} onFocus={() => setAbierto(true)}
          onChange={(e) => { setQ(e.target.value); setAbierto(true); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (res[0]) ir(res[0]); } if (e.key === "Escape") setAbierto(false); }} />
        <div className="w-9">
          {q && (
            <button tabIndex={0} type="button" onClick={() => { setQ(""); setAbierto(false); }}
              className="w-9 justify-center border-none bg-inherit py-0 px-2 shadow-none outline-none [&>.Button__loading]:stroke-black [&>.Button__loading]:pl-2 right-2 flex h-full cursor-pointer items-center pr-2 [&:hover>svg>path]:fill-neutral-400 [&>svg>path]:fill-neutral-500"
              dangerouslySetInnerHTML={{ __html: T.limpiar }} />
          )}
        </div>
      </div>
      {abierto && debounced.length >= 2 && (
        <div className={T.busquedaOverlayClase ?? "Overlay absolute left-0 top-0 isolate min-h-[8px] overflow-auto bg-background-2 text-typography z-20"}
          style={{ top: 44, width: "100%", maxHeight: 533, left: 0 }}>
          <div tabIndex={0} className="w-min min-w-full">
            <section>
              {r.isLoading && <p className="p-3 text-sm">Buscando…</p>}
              {!r.isLoading && !res.length && <p className="p-3 text-sm text-typography-neutral">No encontramos productos para “{debounced}”</p>}
              {res.map((x) => (
                <a key={x.productoId} className="w-full" href={`/products/${x.productoId}/${x.slug}`} onClick={(e) => { e.preventDefault(); ir(x); }}>
                  <li tabIndex={0} className={T.busquedaItemClase ?? "SearchBarItem cursor-pointer list-none flex justify-between p-2 hover:bg-background"}>
                    <div className="flex w-full cursor-pointer items-center py-1">
                      <div className="relative mr-2 min-w-[68px] self-start overflow-visible">
                        <img alt={x.nombre} loading="lazy" width={68} height={68} decoding="async" className="rounded-[4px] object-cover" src={x.imagen ?? ""} style={{ color: "transparent" }} />
                      </div>
                      <div className="border-b-background-semi-contrast flex w-full items-start border-b py-1">
                        <div className="min-w-0 flex-1 pr-1">
                          <h5 className="h5">{x.nombre}</h5>
                          {x.descripcion && <p className="text-typography-neutral line-clamp-2 text-sm">{x.descripcion}</p>}
                        </div>
                        <div className="ml-1 flex flex-shrink-0 flex-col items-end self-start"><p className="whitespace-nowrap text-right text-sm">{precio(x.precio)}</p></div>
                      </div>
                    </div>
                  </li>
                </a>
              ))}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
