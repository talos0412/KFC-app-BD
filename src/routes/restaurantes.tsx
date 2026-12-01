/**
 * Restaurantes: markup literal de kfc.com.ec y mapa de Google embebido.
 * Didáctico: los locales se muestran separados por NODO (fragmento de Local) y cada bloque se lee de SU nodo:
 *   Sierra -> SQL Server local · Costa -> Azure SQL Database · Amazonía (Oriente) -> Amazon RDS.
 * Si un nodo no responde, su bloque lo indica y los demás se muestran igual.
 */
import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueries } from "@tanstack/react-query";
import html from "@/kfc/plantillas/restaurantes.html?raw";
import { api, type Local } from "@/kfc/api";
import { Plantilla, distanciaKm, pintarLocales, porTexto, type LocalConDist } from "@/kfc/Plantilla";
import { useEstado } from "@/kfc/estado";
import { BTN_ROJO } from "@/kfc/ui";

export const Route = createFileRoute("/restaurantes")({ component: Restaurantes });

type Region = Local["region"];
const REGIONES: { region: Region; nombre: string; servidor: string }[] = [
  { region: "sierra", nombre: "Sierra", servidor: "SQL Server local" },
  { region: "costa", nombre: "Costa", servidor: "Azure SQL Database" },
  { region: "oriente", nombre: "Amazonía", servidor: "Amazon RDS" },
];
type Pestana = "todos" | Region;

const sinTildes = (s: string | null) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Restaurantes() {
  const e = useEstado();
  const qs = useQueries({
    queries: REGIONES.map((r) => ({
      queryKey: ["locales", r.region],
      queryFn: () => api<{ locales: Local[]; nodo: string }>(`/locales?region=${r.region}`),
      retry: false,
    })),
  });
  const [pestana, setPestana] = useState<Pestana>("todos");
  const [filtro, setFiltro] = useState("");
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [sel, setSel] = useState<LocalConDist | null>(null);
  const molde = useRef<Element | null>(null);

  // Cada bloque: los locales de su nodo, filtrados por el buscador y ordenados por distancia si hay ubicación
  const bloques = REGIONES.map((r, i) => {
    const q = qs[i];
    let lista = (q.data?.locales ?? []) as LocalConDist[];
    if (filtro.trim()) { const t = sinTildes(filtro); lista = lista.filter((l) => [l.nombre, l.direccion, l.ciudad, l.provincia].some((x) => sinTildes(x).includes(t))); }
    if (pos) lista = lista.map((l) => ({ ...l, km: distanciaKm(pos, l) })).sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9));
    return { ...r, lista, cargando: q.isLoading, error: q.isError, nodo: q.data?.nodo };
  });
  const visibles = bloques.filter((b) => pestana === "todos" || b.region === pestana);
  const centro = sel ?? visibles.flatMap((b) => b.lista)[0];

  // En una máquina, elegir un local de SU región lo fija como local del pedido
  const seleccionar = (l: LocalConDist) => {
    setSel(l);
    if (e.maquina && l.region === e.maquina.region && l.pickup) { e.cambiarCatalogo(3); e.elegirLocal(l); }
  };

  return (
    <Plantilla html={html} deps={[qs.map((q) => q.dataUpdatedAt).join(), qs.map((q) => q.status).join(), pestana, filtro, pos, sel, e.local?.localId]} alMontar={(el) => {
      // El contenedor de la lista se localiza UNA vez (con el markup original) y se marca: después, el primer
      // .PickupStoreListItem ya está dentro de un bloque de región y usarlo anidaría pestañas y bloques.
      let cont = el.querySelector<HTMLElement>("[data-lista-nodos]");
      if (!cont) {
        const item = el.querySelector(".PickupStoreListItem");
        if (!molde.current && item) molde.current = item.cloneNode(true) as Element;
        cont = (item?.parentElement ?? el.querySelector(".PickupStoreList > div > div")) as HTMLElement | null;
        cont?.setAttribute("data-lista-nodos", "1");
      }
      if (cont && molde.current) {
        cont.innerHTML = "";
        // Pestañas: Todos · Sierra · Costa · Amazonía
        const tabs = document.createElement("div");
        tabs.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;padding:12px 12px 4px";
        (["todos", ...REGIONES.map((r) => r.region)] as Pestana[]).forEach((p) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = BTN_ROJO + (p === pestana ? "" : " kfc-btn-borde");
          b.style.cssText = "height:36px;gap:8px;font-size:14px";
          const r = REGIONES.find((x) => x.region === p);
          const n = p === "todos" ? bloques.reduce((s, x) => s + x.lista.length, 0) : bloques.find((x) => x.region === p)!.lista.length;
          b.textContent = `${r ? r.nombre : "Todos"} (${n})`;
          b.onclick = () => { setPestana(p); setSel(null); };
          tabs.appendChild(b);
        });
        cont.appendChild(tabs);
        // Un bloque por nodo, con su encabezado
        for (const b of visibles) {
          const cab = document.createElement("div");
          cab.className = "kfc-nodo";
          const leidoDe = b.nodo && b.nodo !== b.region ? ` · leído de ${b.nodo.toUpperCase()} (nodo regional sin respuesta)` : "";
          cab.innerHTML = `<b></b><span></span>`;
          cab.querySelector("b")!.textContent = b.nombre;
          cab.querySelector("span")!.textContent = `Nodo ${b.nombre} · ${b.servidor} · ${b.lista.length} locales${leidoDe}${e.maquina?.region === b.region ? " · región de esta máquina" : ""}`;
          cont.appendChild(cab);
          const sub = document.createElement("div");
          cont.appendChild(sub);
          if (b.cargando || b.error || !b.lista.length) {
            sub.className = "kfc-nodo-vacio";
            sub.textContent = b.cargando ? `Consultando el nodo ${b.nombre}…` : b.error ? `Nodo ${b.nombre} no disponible` : "Sin locales que coincidan con la búsqueda";
            continue;
          }
          pintarLocales(sub, molde.current, b.lista, { seleccionado: sel?.localId ?? (e.maquina ? e.local?.localId : undefined), onDetalles: (l) => setSel(l), onSeleccionar: seleccionar });
        }
      }
      const input = el.querySelector(".RestaurantsPage .SearchBar__input") as HTMLInputElement | null;
      if (input) { input.value = filtro; input.oninput = () => setFiltro(input.value); input.placeholder = "Buscar por nombre, ciudad o dirección"; }
      el.querySelectorAll(".RestaurantsPage form").forEach((f) => ((f as HTMLFormElement).onsubmit = (ev) => ev.preventDefault()));
      const ubic = porTexto<HTMLButtonElement>(el, "button", /Utilizar mi ubicaci[oó]n/i);
      if (ubic) ubic.onclick = () => navigator.geolocation?.getCurrentPosition((p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }), () => alert("No se pudo obtener tu ubicación"));
      // Mapa: iframe de Google Maps centrado en el local elegido (sin API key)
      // Se reemplaza el mapa estático del snapshot (tiles sueltos) conservando el botón "Utilizar mi ubicación"
      const pm = el.querySelector(".PickupMap") as HTMLElement | null;
      if (pm && centro?.latitud != null) {
        const src = `https://maps.google.com/maps?q=${centro.latitud},${centro.longitud}&z=15&output=embed`;
        let ifr = pm.querySelector("iframe[data-mapa]") as HTMLIFrameElement | null; // el snapshot trae iframes internos de Google
        if (!ifr) {
          [...pm.children].forEach((c) => { if (c !== ubic) c.remove(); });
          ifr = document.createElement("iframe");
          ifr.dataset.mapa = "1";
          ifr.title = "Mapa de locales KFC";
          ifr.loading = "lazy";
          ifr.referrerPolicy = "no-referrer-when-downgrade";
          ifr.style.cssText = "border:0;position:absolute;inset:0;width:100%;height:100%";
          pm.prepend(ifr);
          if (ubic) { ubic.style.position = "absolute"; ubic.style.zIndex = "2"; ubic.style.top = "8px"; ubic.style.left = "50%"; ubic.style.transform = "translateX(-50%)"; }
        }
        if (ifr.src !== src) ifr.src = src;
      }
    }} />
  );
}
