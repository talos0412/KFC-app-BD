/**
 * Recuadros desplegables con el markup LITERAL de kfc.com.ec (src/kfc/plantillas):
 *  modal-pickup (RECOGE EN EL LOCAL), modal-domicilio (DOMICILIO), modal-catalogo (SI CAMBIAS…),
 *  menu-movil (NavbarDrawer) y el modal de cupón (estructura de IdentityModal).
 */
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import pickupHtml from "./plantillas/modal-pickup.html?raw";
import domicilioHtml from "./plantillas/modal-domicilio.html?raw";
import catalogoHtml from "./plantillas/modal-catalogo.html?raw";
import menuMovilHtml from "./plantillas/menu-movil.html?raw";
import identidadHtml from "./plantillas/modal-identidad.html?raw";
import { api, precio, type Local } from "./api";
import { useEstado } from "./estado";
import { Plantilla, distanciaKm, pintarLocales, porTexto, type LocalConDist } from "./Plantilla";

/** Abre el <dialog> de la plantilla como modal nativo (con fondo oscurecido) y conecta el cierre. */
function abrirDialogo(el: HTMLElement, cerrar: () => void) {
  const d = el.querySelector("dialog") as HTMLDialogElement | null;
  if (!d) return () => {};
  // Se abre una sola vez; al desmontar, el <dialog> sale del DOM y abandona la capa superior solo.
  if (!d.dataset.abierto) {
    d.dataset.abierto = "1";
    d.removeAttribute("open");
    try { d.showModal(); } catch { d.setAttribute("open", ""); }
  }
  const x = d.querySelector(".close");
  const onX = () => cerrar();
  const onCancel = (e: Event) => { e.preventDefault(); cerrar(); };
  const onFondo = (e: MouseEvent) => { if (e.target === d) cerrar(); };
  x?.addEventListener("click", onX);
  d.addEventListener("cancel", onCancel);
  d.addEventListener("click", onFondo);
  (x as HTMLElement | null)?.style.setProperty("cursor", "pointer");
  return () => { x?.removeEventListener("click", onX); d.removeEventListener("cancel", onCancel); d.removeEventListener("click", onFondo); };
}

function useLocales() {
  return useQuery({ queryKey: ["locales"], queryFn: () => api<{ locales: Local[] }>("/locales"), staleTime: 10 * 60_000 });
}

function ordenar(lista: LocalConDist[], pos: { lat: number; lng: number } | null): LocalConDist[] {
  if (!pos) return lista;
  return lista.map((l) => ({ ...l, km: distanciaKm(pos, l) })).sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9));
}

function usarUbicacion(set: (p: { lat: number; lng: number }) => void) {
  navigator.geolocation?.getCurrentPosition((p) => set({ lat: p.coords.latitude, lng: p.coords.longitude }), () => alert("No se pudo obtener tu ubicación"));
}

const filtrar = (lista: LocalConDist[], q: string) => {
  const t = q.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  if (!t) return lista;
  const n = (s: string | null) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return lista.filter((l) => n(l.nombre).includes(t) || n(l.direccion).includes(t) || n(l.ciudad).includes(t) || n(l.provincia).includes(t));
};

/** Pares de botones (De inmediato/Hora programada, Para llevar/Para servirse): alterna las clases del activo. */
function alternarPares(el: HTMLElement) {
  for (const par of el.querySelectorAll(".ChooseStoreInMap .flex.w-full.items-center")) {
    const bs = [...par.querySelectorAll(":scope > button")] as HTMLButtonElement[];
    if (bs.length !== 2 || /Para llevar/i.test(par.textContent ?? "")) continue; // ese par lo maneja el estado (consumo)
    const [activa, inactiva] = [bs[0].className, bs[1].className];
    bs.forEach((b, i) => b.addEventListener("click", () => { bs[i].className = activa; bs[1 - i].className = inactiva; }));
  }
}

// ---------------- RECOGE EN EL LOCAL ----------------
export function ModalPickup() {
  const e = useEstado();
  const q = useLocales();
  const [filtro, setFiltro] = useState("");
  const [todos, setTodos] = useState(false);
  const molde = useRef<Element | null>(null);
  const clasesConsumo = useRef<[string, string] | null>(null);
  // Máquina de autoservicio: los locales de SU región (su fragmento)
  const conPickup = (q.data?.locales ?? []).filter((l) => l.pickup);
  const base = e.maquina ? conPickup.filter((l) => l.region === e.maquina!.region) : conPickup;
  const lista = filtrar(base as LocalConDist[], filtro);
  const cerrar = () => e.abrirModal(null);

  return (
    <Plantilla html={pickupHtml} deps={[q.data, filtro, todos, e.local?.localId, e.consumo, e.maquina]} alMontar={(el) => {
      const limpiar = abrirDialogo(el, cerrar);
      const ul = el.querySelector(".PickupStoreList ul")!;
      if (!molde.current) { molde.current = ul.querySelector("li")!.cloneNode(true) as Element; alternarPares(el); }
      // Para llevar / Para servirse -> Pedido.consumo
      const llevar = porTexto<HTMLButtonElement>(el, "button", /^Para llevar$/i);
      const servirse = porTexto<HTMLButtonElement>(el, "button", /^Para servirse$/i);
      if (llevar && servirse) {
        if (!clasesConsumo.current) clasesConsumo.current = [llevar.className, servirse.className];
        const [activa, inactiva] = clasesConsumo.current;
        llevar.className = e.consumo === "llevar" ? activa : inactiva;
        servirse.className = e.consumo === "servirse" ? activa : inactiva;
        llevar.onclick = () => e.setConsumo("llevar");
        servirse.onclick = () => e.setConsumo("servirse");
      }
      const input = el.querySelector<HTMLInputElement>(".PickupStoreInMap .SearchBar__input")!;
      input.value = filtro;
      const onInput = () => setFiltro(input.value);
      input.addEventListener("input", onInput);
      el.querySelector(".PickupStoreInMap form")?.addEventListener("submit", (ev) => ev.preventDefault());
      pintarLocales(ul, molde.current, todos ? lista : lista.slice(0, 3), {
        seleccionado: e.local?.localId,
        onSeleccionar: (l) => { e.cambiarCatalogo(3); e.elegirLocal(l); cerrar(); },
        onDetalles: (l) => alert(`${l.nombre}\n${l.direccion ?? ""}\n${l.horario ?? ""}\nTel: ${l.telefono ?? "-"}`),
      });
      const mas = porTexto<HTMLButtonElement>(el, "button", /mostrar m[aá]s tiendas/i);
      if (mas) { mas.style.display = todos || lista.length <= 3 ? "none" : ""; mas.onclick = () => setTodos(true); }
      return () => { input.removeEventListener("input", onInput); limpiar(); };
    }} />
  );
}

// ---------------- DOMICILIO ----------------
export function ModalDomicilio() {
  const e = useEstado();
  const q = useLocales();
  const [dir, setDir] = useState(e.direccion);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [ver, setVer] = useState(!!e.direccion);
  const cerrar = () => e.abrirModal(null);
  const molde = useRef<Element | null>(null);
  if (!molde.current) {
    const d = new DOMParser().parseFromString(pickupHtml, "text/html");
    molde.current = d.querySelector(".PickupStoreList li");
  }
  const base = (q.data?.locales ?? []).filter((l) => l.delivery) as LocalConDist[];
  const porTextoDir = filtrar(base, dir.split(/[,/]/).pop() ?? "");
  const lista = ordenar(pos ? base : porTextoDir.length ? porTextoDir : base, pos).slice(0, 8);

  return (
    <Plantilla html={domicilioHtml} deps={[q.data, ver, pos, e.local?.localId]} alMontar={(el) => {
      const limpiar = abrirDialogo(el, cerrar);
      const form = el.querySelector("form.LocationSearchBar")!;
      const input = form.querySelector<HTMLInputElement>("input")!;
      input.value = dir;
      input.oninput = () => setDir(input.value);
      (form as HTMLFormElement).onsubmit = (ev) => { ev.preventDefault(); if (input.value.trim().length >= 4) { e.setDireccion(input.value.trim()); setVer(true); } };
      const [mapa, ubic] = [...el.querySelectorAll(".TriageLocation .py-4 > button")] as HTMLButtonElement[];
      if (mapa) mapa.onclick = () => input.focus();
      if (ubic) ubic.onclick = () => usarUbicacion((p) => { setPos(p); if (!input.value.trim()) { input.value = "Mi ubicación actual"; e.setDireccion("Mi ubicación actual"); } setVer(true); });
      const vacio = (el.querySelector("[data-lista-locales]") ?? el.querySelector(".TriageLocation > .flex.min-h-\\[200px\\]")) as HTMLElement | null;
      if (vacio) {
        if (ver && molde.current) {
          vacio.dataset.listaLocales = "1";
          vacio.className = "flex flex-col gap-2 py-4";
          vacio.innerHTML = '<p class="text-base">Despacha tu pedido desde</p><ul class="flex w-full flex-col gap-2 pt-4 sm:gap-4"></ul>';
          pintarLocales(vacio.querySelector("ul")!, molde.current, lista, {
            seleccionado: e.local?.localId,
            onSeleccionar: (l) => { e.setDireccion(input.value.trim() || e.direccion); e.cambiarCatalogo(1); e.elegirLocal(l); cerrar(); },
            onDetalles: (l) => alert(`${l.nombre}\n${l.direccion ?? ""}\n${l.horario ?? ""}`),
          });
        }
      }
      return limpiar;
    }} />
  );
}

// ---------------- SI CAMBIAS A …, TU CARRITO SE VACIARÁ ----------------
export function ModalCatalogo({ destino }: { destino: 1 | 3 }) {
  const e = useEstado();
  const nombre = (c: 1 | 3) => (c === 1 ? "DOMICILIO" : "KFC EXPRESS");
  const cerrar = () => e.abrirModal(null);
  return (
    <Plantilla html={catalogoHtml} alMontar={(el) => {
      const limpiar = abrirDialogo(el, cerrar);
      const titulo = porTexto(el, "p, h1, h2, h3", /SI CAMBIAS/i);
      if (titulo) titulo.textContent = `SI CAMBIAS A ${nombre(destino)}, TU CARRITO SE VACIARÁ`;
      const [seguir, cambiar] = [...el.querySelectorAll("main button")] as HTMLButtonElement[];
      if (seguir) { seguir.textContent = `SEGUIR EN ${nombre(e.catalogoId)}`; seguir.onclick = cerrar; }
      if (cambiar) {
        cambiar.textContent = `CAMBIAR A ${nombre(destino)} Y VACIAR MI CARRITO`;
        cambiar.onclick = () => { e.cambiarCatalogo(destino); e.abrirModal(destino === 3 ? "pickup" : null); };
      }
      return limpiar;
    }} />
  );
}

// ---------------- ¿Tienes un código? (cupón) ----------------
export function ModalCupon() {
  const e = useEstado();
  const [codigo, setCodigo] = useState(e.cupon ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const cerrar = () => e.abrirModal(null);
  const validar = async () => {
    if (!e.local) { setMsg({ ok: false, t: "Primero elige tu local: la región define dónde se valida el cupón." }); return; }
    try {
      const r = await api<{ descuento: number; cupon: { codigo: string; titulo: string } }>("/cupones/validar", { method: "POST", body: { codigo, region: e.local.region, catalogoId: e.catalogoId, subtotal: e.subtotal } });
      e.setCupon(r.cupon.codigo);
      setMsg({ ok: true, t: `${r.cupon.titulo}: -${precio(r.descuento)} (validado en el nodo ${e.local.region})` });
    } catch (err) { setMsg({ ok: false, t: (err as Error).message }); }
  };
  return (
    <Plantilla html={identidadHtml}
      portales={{
        ".Modal__body": (
          <div className="flex flex-col gap-4 p-4 font-kfc-sans-regular">
            <div className="TextInput input-wrapper Input field-outlined">
              <label className="TextInput__label input-label text-xs font-normal leading-4 text-typography-low-contrast font-kfc-sans-light" htmlFor="cupon">Código</label>
              <input id="cupon" className="TextInput__input input" placeholder="KFC10" value={codigo} onChange={(x) => setCodigo(x.target.value.toUpperCase())} maxLength={30} />
            </div>
            {msg && <p className={msg.ok ? "text-sm" : "text-typography-accent text-sm"}>{msg.t}</p>}
            <button className="Button relative flex items-center justify-center px-[1.2em] py-2 text-base outline-none transition-all cursor-pointer opacity-100 rounded border bg-background-accent text-typography-contrast border-background-accent font-kfc-serif-heavy-italic !rounded-[4px] uppercase shadow-none h-12" type="button" onClick={validar}>Aplicar</button>
            {e.cupon && <button type="button" className="text-sm underline" onClick={() => { e.setCupon(null); setMsg(null); setCodigo(""); }}>Quitar cupón {e.cupon}</button>}
          </div>
        ),
      }}
      alMontar={(el) => {
        const limpiar = abrirDialogo(el, cerrar);
        const t = el.querySelector(".Modal__header p");
        if (t) t.textContent = "¿Tienes un código?";
        return limpiar;
      }} />
  );
}

// ---------------- Menú lateral móvil (NavbarDrawer) ----------------
export function MenuMovil() {
  const e = useEstado();
  const navigate = useNavigate();
  const cerrar = () => e.abrirModal(null);
  useEffect(() => { const k = (x: KeyboardEvent) => x.key === "Escape" && cerrar(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  return (
    <Plantilla html={menuMovilHtml} deps={[e.usuario]} alMontar={(el) => {
      const fondo = el.querySelector(".Backdrop") as HTMLElement;
      fondo.onclick = (x) => { if (x.target === fondo) cerrar(); };
      (el.querySelector(".close") as HTMLElement).onclick = cerrar;
      (el.querySelector(".close") as HTMLElement).style.cursor = "pointer";
      // cualquier enlace navega (lo resuelve el manejador global) y cierra el panel
      el.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setTimeout(cerrar, 0)));
      const ingresar = el.querySelector('a[title="Registrarse"]');
      if (e.usuario && ingresar) {
        ingresar.setAttribute("href", "/perfil");
        const b = ingresar.querySelector("button");
        if (b?.firstChild) b.firstChild.textContent = `Hola, ${e.usuario.nombre} `;
      }
      void navigate;
    }} />
  );
}

/** Monta el modal activo. */
export function Modales() {
  const { modal } = useEstado();
  if (!modal) return null;
  if (modal === "pickup") return <ModalPickup />;
  if (modal === "domicilio") return <ModalDomicilio />;
  if (modal === "menu") return <MenuMovil />;
  if (modal === "cupon") return <ModalCupon />;
  return <ModalCatalogo destino={modal.cambiarA} />;
}
