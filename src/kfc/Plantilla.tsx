/**
 * Renderiza HTML LITERAL de kfc.com.ec (src/kfc/plantillas/*.html) y lo conecta a datos/eventos:
 *  - `portales`: selector -> nodo React que reemplaza el contenido de ese elemento (createPortal).
 *  - `alMontar`: recibe el elemento raíz para cablear eventos/textos; puede devolver una limpieza.
 * Así el markup y las clases quedan idénticos al original y solo los datos vienen de la BD.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Local } from "./api";

export function Plantilla({ html, portales = {}, alMontar, deps = [] }: {
  html: string;
  portales?: Record<string, ReactNode>;
  alMontar?: (el: HTMLElement) => void | (() => void);
  deps?: unknown[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const contenido = useMemo(() => ({ __html: html }), [html]);
  const [destinos, setDestinos] = useState<Record<string, Element | null>>({});
  const claves = Object.keys(portales).join("|");

  useLayoutEffect(() => {
    const el = ref.current!;
    const d: Record<string, Element | null> = {};
    for (const sel of Object.keys(portales)) {
      const t = el.querySelector(sel);
      if (t) t.innerHTML = "";
      d[sel] = t;
    }
    setDestinos(d);
  }, [html, claves]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!alMontar) return;
    return alMontar(ref.current!) ?? undefined;
  }, [html, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div ref={ref} style={{ display: "contents" }} dangerouslySetInnerHTML={contenido} />
      {Object.entries(portales).map(([sel, nodo]) => (destinos[sel] ? createPortal(nodo, destinos[sel]!, sel) : null))}
    </>
  );
}

/** Traduce los href del sitio original (y de los snapshots) a las rutas de esta app. null = fuera de alcance. */
export function rutaApp(href: string): string | null {
  let u: URL;
  try { u = new URL(href, window.location.origin); } catch { return null; }
  if (u.origin !== window.location.origin && u.hostname !== "www.kfc.com.ec") return null;
  const p = u.pathname.replace(/\.html$/, "").replace(/\/index$/, "").replace(/\/+$/, "") || "/";
  if (p.startsWith("/_next") || p.startsWith("/img")) return null;
  let m: RegExpMatchArray | null;
  if (p === "/menu" || /^\/menu\/c\d+$/.test(p)) return "/menu";
  if ((m = p.match(/^\/menu\/(?:c\d+\/)?([^/]+)$/))) return `/menu/${m[1]}`;
  if ((m = p.match(/^\/products\/c\d+\/(\d+)-(.+)$/))) return `/products/${m[1]}/${m[2]}`;
  if (/^\/products\/\d+\/[^/]+$/.test(p)) return p;
  if (p === "/perfil/ordenes" || p === "/perfil/orders") return "/perfil";
  if (p === "/perfil/legal") return "/perfil/legal/reembolso";
  if (p.startsWith("/cupones/digitales")) return `/cupones/${u.searchParams.get("type") === "pickup" ? "retiro" : "domicilio"}`;
  if (/^\/cupones\/\d+$/.test(p)) return "/cupones/todos";
  if (p.startsWith("/modalidad/")) return p.includes("pickup") ? "/modalidad/pickup" : "/modalidad/domicilio";
  if (p.startsWith("/autorizacion")) return "/autorizacion/iniciar-sesion";
  const validas = ["/", "/restaurantes", "/nosotros", "/cupones", "/carrito", "/checkout", "/perfil", "/perfil/contacto",
    "/informacion-nutricional", "/perfil/legal/reembolso", "/politicadeprivacidad", "/admin"];
  return validas.includes(p) ? p : null;
}

/** Busca el primer elemento cuyo texto (sin mayúsculas/espacios extra) coincide. */
export function porTexto<T extends Element = HTMLElement>(raiz: ParentNode, selector: string, texto: RegExp): T | null {
  return ([...raiz.querySelectorAll(selector)] as T[]).find((e) => texto.test((e.textContent ?? "").replace(/\s+/g, " ").trim())) ?? null;
}

// ---------------- Locales (PickupStoreListItem) ----------------
const aMin = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };

/** "Abierto - Cierra: 23:59" / "Cerrado - Abre: 10:00" a partir del horario guardado en la BD. */
export function estadoLocal(horario: string | null): { abierto: boolean; texto: string } {
  const m = horario?.match(/(\d{2}:\d{2})–(\d{2}:\d{2})/);
  if (!m) return { abierto: true, texto: "Abierto" };
  const ahora = new Date();
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  const abierto = min >= aMin(m[1]) && min <= aMin(m[2]);
  return { abierto, texto: abierto ? `Abierto - Cierra: ${m[2]}` : `Cerrado - Abre: ${m[1]}` };
}

export function distanciaKm(a: { lat: number; lng: number }, l: { latitud: number | null; longitud: number | null }): number | null {
  if (l.latitud == null || l.longitud == null) return null;
  const R = 6371, rad = Math.PI / 180;
  const dLat = (l.latitud - a.lat) * rad, dLng = (l.longitud - a.lng) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(l.latitud * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export type LocalConDist = Local & { latitud: number | null; longitud: number | null; km?: number | null };

/**
 * Pinta la lista clonando el ítem original (mismo markup/clases). `molde` es el nodo del ítem de ejemplo.
 * Botones del molde: [0] = Detalles, [1] = Seleccionar (si existe).
 */
export function pintarLocales(contenedor: Element, molde: Element, locales: LocalConDist[], o: {
  seleccionado?: number | null;
  onSeleccionar?: (l: LocalConDist) => void;
  onDetalles?: (l: LocalConDist) => void;
}) {
  contenedor.innerHTML = "";
  locales.forEach((l, i) => {
    const it = molde.cloneNode(true) as HTMLElement;
    if (it.id) it.id = String(l.localId);
    const num = it.querySelector(".rounded-full.text-sm, .h-5.w-5");
    if (num) num.textContent = String(i + 1);
    const nombre = it.querySelector("p.font-kfc-sans-regular");
    if (nombre) nombre.textContent = l.nombre;
    const dir = it.querySelector("p.text-typography-low-contrast");
    if (dir) dir.textContent = `${l.km != null ? `A ${l.km.toFixed(2)} km - ` : ""}${l.direccion ?? ""}`;
    const est = estadoLocal(l.horario);
    const punto = it.querySelector(".h-2.w-2.rounded-full");
    if (punto) { punto.classList.remove("bg-green-400", "bg-background-danger"); punto.classList.add(est.abierto ? "bg-green-400" : "bg-background-danger"); }
    const estTxt = it.querySelector("span.text-typography-low-contrast");
    if (estTxt) estTxt.textContent = est.texto;
    const botones = it.querySelectorAll("button");
    botones[0]?.addEventListener("click", (e) => { e.preventDefault(); o.onDetalles?.(l); });
    if (botones[1]) {
      botones[1].addEventListener("click", (e) => { e.preventDefault(); o.onSeleccionar?.(l); });
      if (o.seleccionado === l.localId) botones[1].textContent = "Seleccionado";
    } else if (o.onSeleccionar) {
      it.style.cursor = "pointer";
      it.addEventListener("click", (e) => { if (!(e.target as HTMLElement).closest("button")) o.onSeleccionar!(l); });
    }
    if (o.seleccionado === l.localId) it.style.outline = "2px solid #e4002b";
    contenedor.appendChild(it);
  });
}
