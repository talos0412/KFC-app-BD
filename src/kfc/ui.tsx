/**
 * Componentes con el markup y las clases LITERALES de kfc.com.ec (estándar visual inamovible).
 * Navbar y footer se insertan tal cual desde src/kfc/plantillas.json (extraídos del clon) y se les conectan datos.
 */
import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import T from "./plantillas.json";
import { useEstado } from "./estado";
import { Plantilla } from "./Plantilla";
import { Buscador } from "./Buscador";

export const Svg = ({ html }: { html: string }) => <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />;

// Clases exactas de los botones del sitio real
export const BTN_ROJO = "Button relative flex items-center justify-center px-[1.2em] py-2 text-base outline-none transition-all disabled:cursor-default cursor-pointer opacity-100 rounded border [&_path]:fill-white dark:hover:text-neutral-300 hover:disabled:shadow-[1px_1px_2px_rgba(0,0,0,0.3)] active:shadow-[0px_1px_2px_rgba(0,0,0,0.5)] disabled:border-neutral-200 disabled:bg-neutral-200 disabled:text-neutral-500 bg-background-accent text-typography-contrast border-background-accent font-kfc-serif-heavy-italic !rounded-[4px] uppercase shadow-none hover:shadow-none h-12";
const BTN_CONTADOR = "Button relative flex items-center justify-center font-[inherit] text-base outline-none transition-all cursor-pointer opacity-100 border text-white [&_path]:fill-white dark:hover:text-neutral-300 active:shadow-[0px_1px_2px_rgba(0,0,0,0.5)] disabled:text-neutral-500 Counter__button [&:disabled>svg]:stroke-neutral-400 [&:disabled>svg]:fill-neutral-400 bg-background-2 border-background-disabled rounded-full h-10 w-10 p-0 shadow-none hover:shadow-none disabled:hover:shadow-none disabled:bg-background-2 disabled:border-background-disabled [&>svg]:stroke-typography [&>svg]:disabled:stroke-typography disabled:cursor-not-allowed";
const BTN_CATALOGO = "Button relative flex items-center justify-center outline-none disabled:cursor-default cursor-pointer opacity-100 rounded border [&_path]:fill-white dark:hover:text-neutral-300 hover:disabled:shadow-[1px_1px_2px_rgba(0,0,0,0.3)] active:shadow-[0px_1px_2px_rgba(0,0,0,0.5)] disabled:border-neutral-200 disabled:bg-neutral-200 disabled:text-neutral-500 border-background-accent font-kfc-serif-heavy-italic !rounded-[4px] uppercase shadow-none hover:shadow-none sm:text-md -z-0 max-h-9 flex-1 !border-none p-5 text-sm !shadow-none transition-all";

export function Contador({ valor, min, max, onChange }: { valor: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="Counter flex items-center [&_svg]:fill-white [&_svg]:stroke-white Counter">
      {/* el SVG debe ser hijo directo del botón: el CSS real usa [&>svg] */}
      <button className={BTN_CONTADOR} disabled={valor <= min} type="button" style={{ gap: 8 }} onClick={() => onChange(valor - 1)} aria-label="Disminuir" dangerouslySetInnerHTML={{ __html: T.menos }} />
      <p className="Counter__quantity min-w-[2ch] text-center font-[500] dark:text-white py-0 font-kfc-serif-heavy-italic text-base mx-0">{valor}</p>
      <button className={BTN_CONTADOR} disabled={valor >= max} type="button" style={{ gap: 8 }} onClick={() => onChange(valor + 1)} aria-label="Aumentar" dangerouslySetInnerHTML={{ __html: T.mas }} />
    </div>
  );
}

/** Navbar original. Los enlaces los resuelve el manejador global (rutaApp); aquí se conectan búsqueda, hamburguesa, carrito y usuario. */
export function Navbar() {
  const { items, usuario, abrirModal } = useEstado();
  const ruta = useRouterState({ select: (s) => s.location.pathname });
  return (
    <Plantilla html={T.navbar} portales={{ "form.SearchBar": <Buscador /> }} deps={[items, usuario, ruta]} alMontar={(el) => {
      const form = el.querySelector("form.SearchBar") as HTMLFormElement | null;
      if (form) form.onsubmit = (e) => e.preventDefault();
      const hamb = el.querySelector(".col-span-1.flex.sm\\:hidden button") as HTMLButtonElement | null;
      if (hamb) hamb.onclick = () => abrirModal("menu");
      // Ícono del carrito: el original dibuja la cantidad dentro del SVG (rojo con productos)
      const carrito = el.querySelector('a[title="Carrito"]');
      if (carrito) {
        carrito.innerHTML = items ? T.carritoIcono : T.carritoIconoVacio;
        const txt = carrito.querySelector("text");
        if (txt) txt.textContent = String(items);
      }
      const ing = el.querySelector('a[title="Registrarse"]');
      if (ing) {
        ing.setAttribute("href", usuario ? "/perfil" : "/autorizacion/iniciar-sesion");
        const b = ing.querySelector("button");
        if (b) b.textContent = usuario ? usuario.nombre : "Ingresar ";
      }
      const ordenar = el.querySelector('a[title="Ordenar"]');
      if (ordenar) {
        const activo = ruta.startsWith("/menu") || ruta.startsWith("/products");
        ordenar.classList.toggle("text-typography-accent", activo);
        ordenar.classList.toggle("text-typography-negative", !activo);
      }
    }} />
  );
}

export function Footer() {
  return <Plantilla html={T.footer} />;
}

/** Barra Domicilio / KFC Express + "Ingresa tu ubicación" (clases literales del original). */
export function BarraCatalogo() {
  const { catalogoId, pedirCambioCatalogo, local, direccion, abrirModal, maquina, consumo } = useEstado();
  const etiqueta = maquina
    ? `${maquina.nombre} · ${(local ?? maquina.local).nombre} · ${consumo === "servirse" ? "Para servirse" : "Para llevar"}`
    : !local ? "Ingresa tu ubicación" : catalogoId === 1 ? (direccion || local.nombre) : local.nombre;
  return (
    <div className="layout bg-background-2 border-b border-black/10">
      <div className="layout-content relative flex min-w-0 items-center justify-start gap-2 py-2">
        <div className="ChooseCatalogue flex shrink-0 flex-row rounded-[4px] bg-black/5">
          {([1, 3] as const).map((c) => (
            <button key={c} disabled={!!maquina && c === 1} title={maquina && c === 1 ? "Esta máquina de autoservicio atiende en el local" : undefined}
              className={`${BTN_CATALOGO} ${catalogoId === c ? "bg-background-accent text-typography-contrast" : "bg-background-accent !bg-transparent text-black"}`} type="button" style={{ gap: 8 }} onClick={() => pedirCambioCatalogo(c)}>
              <span className="whitespace-nowrap">{c === 1 ? "Domicilio" : "KFC Express"}</span>
            </button>
          ))}
        </div>
        <div className="CatalogueOptions flex w-auto max-w-full flex-1 basis-0 flex-col overflow-hidden px-1 lg:w-44 lg:min-w-[11rem] lg:flex-none lg:basis-auto min-w-0">
          <a className="block w-full min-w-0 cursor-pointer overflow-hidden" onClick={() => abrirModal(catalogoId === 1 ? "domicilio" : "pickup")}>
            <p className="flex w-full min-w-0 items-center justify-start overflow-hidden text-black after:content-[''] after:inline-block after:h-0 after:w-0 after:ml-1 after:border-solid after:[border-width:5px_4px_0_4px] after:[border-color:currentColor_transparent_transparent_transparent] after:top-1/2 after:mb-[3px] after:translate-y-1/2">
              <span className="flex items-center overflow-hidden">
                <span className="MissingLocationMessage font-kfc-sans-regular text-black block w-full min-w-0 overflow-hidden text-xs" style={{ whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{etiqueta}</span>
              </span>
            </p>
          </a>
        </div>
      </div>
    </div>
  );
}

export function Migas({ items }: { items: { texto: string; to?: string; params?: Record<string, string> }[] }) {
  return (
    <nav className="breadcrumbs text-background-secondary my-4 text-sm min-w-0 flex-1 truncate">
      <ul className="flex space-x-2">
        {items.map((it, i) => (
          <li key={i} className={i ? "flex items-center space-x-2" : undefined}>
            {i > 0 && <Svg html={T.chevronMigas} />}
            {it.to ? <Link className="hover:underline" to={it.to} params={it.params as never}>{it.texto}</Link> : <a className="hover:underline" aria-current="page">{it.texto}</a>}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const Atras = ({ onClick }: { onClick: () => void }) => (
  <div data-propio className="Back text-typography flex cursor-pointer items-center gap-2 mt-4" onClick={onClick}>
    <Svg html={T.atras} /><p className="font-kfc-serif-heavy-italic text-base uppercase">Atrás</p>
  </div>
);

export const Titulo = ({ children }: { children: ReactNode }) => (
  <h2 className="font-kfc-stripes-heavy text-typography-accent mb-3 line-clamp-2 break-words pl-2 pt-6 text-[clamp(1.25rem,9.5cqi,2.25rem)] uppercase leading-[1.35] sm:pt-3 sm:text-[clamp(2.25rem,9.5cqi,90px)]">{children}</h2>
);
