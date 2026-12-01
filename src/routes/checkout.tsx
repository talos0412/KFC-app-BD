/** Checkout "Tu pedido": markup literal de kfc.com.ec. El pedido se guarda en el nodo de la región del local. */
import { useRef } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import html from "@/kfc/plantillas/checkout.html?raw";
import { api, precio } from "@/kfc/api";
import { useEstado } from "@/kfc/estado";
import { useDescuento } from "@/kfc/cupon";
import { Plantilla } from "@/kfc/Plantilla";
import { ENVIO, pintarResumen } from "@/kfc/resumen";

export const Route = createFileRoute("/checkout")({ component: Checkout });

const METODO: Record<string, string> = { efectivo: "efectivo", tarjeta: "tarjeta", "punto de venta": "punto_venta" };
const INPUT = "TextInput__input input !border-transparent !bg-transparent px-0 text-typography !shadow-none !ring-0 placeholder:text-typography-low-contrast hover:!border-transparent focus:!border-transparent focus:!shadow-none focus:!ring-0 focus-within:!border-transparent focus-within:!shadow-none";
const REGION = { sierra: "Sierra · SQL Server local", costa: "Costa · Azure SQL", oriente: "Oriente · Amazon RDS" } as const;

function Checkout() {
  const e = useEstado();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { descuento } = useDescuento();
  const metodo = useRef("efectivo");
  const enviando = useRef(false);
  const domicilio = e.catalogoId === 1;

  if (!e.carrito.length) {
    return <div className="layout"><div className="layout-content py-16 text-center font-kfc-sans-regular">Tu carrito está vacío. <a href="/menu" className="underline">Explorar menú</a></div></div>;
  }

  const direccion = (
    <div className="w-ful my-2 flex flex-col gap-2 p-2">
      {domicilio ? (
        <div className="TextInput input-wrapper Input field-outlined">
          <label className="TextInput__label input-label text-xs font-normal leading-4 text-typography-low-contrast font-kfc-sans-light" htmlFor="direccion">Dirección</label>
          <input id="direccion" className={INPUT} maxLength={300} placeholder="Calle principal, número y referencia" value={e.direccion} onChange={(x) => e.setDireccion(x.target.value)} />
        </div>
      ) : null}
      <p className="text-sm">{e.local ? <>{domicilio ? "Despacha" : "Retira en"}: <b>{e.local.nombre}</b> · {e.local.direccion} <span className="text-typography-neutral">({REGION[e.local.region]})</span></> : "Elige un local"}
        {" · "}<a className="text-typography-accent cursor-pointer" onClick={() => e.abrirModal(domicilio ? "domicilio" : "pickup")}>Cambiar</a></p>
    </div>
  );

  return (
    <Plantilla html={html} portales={{ ".FulfillIncompleteAddress": direccion }} deps={[e.local, e.usuario, descuento, e.subtotal, e.catalogoId, e.consumo]} alMontar={(el) => {
      const val = (id: string) => (el.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement | null)?.value.trim() ?? "";
      const titulo = el.querySelector(".CheckoutTitle span");
      if (titulo) titulo.textContent = e.local?.nombre ?? "";
      const h2 = el.querySelector(".FulfillAddress h2");
      if (h2) h2.textContent = domicilio ? "Dirección de entrega" : `Retiro en el local · ${e.consumo === "servirse" ? "Para servirse" : "Para llevar"}`;
      const completar = el.querySelector(".FulfillAddress .CheckoutHeading button") as HTMLButtonElement | null;
      if (completar) completar.onclick = () => (domicilio ? (el.querySelector("#direccion") as HTMLInputElement)?.focus() : e.abrirModal("pickup"));
      const signIn = el.querySelector(".CheckoutSignIn") as HTMLElement | null;
      if (signIn) signIn.style.display = e.usuario ? "none" : "";

      // Prellenar con la cuenta (Main) una sola vez
      if (e.usuario && !el.dataset.prellenado) {
        el.dataset.prellenado = "1";
        const pon = (id: string, v: string | null) => { const i = el.querySelector(`#${id}`) as HTMLInputElement | null; if (i && v) i.value = v; };
        pon("name", e.usuario.nombre); pon("lastName", e.usuario.apellido); pon("email", e.usuario.email); pon("phone", e.usuario.telefono);
      }

      // Métodos de pago (Efectivo / Tarjeta / Punto de venta)
      const opciones = [...el.querySelectorAll(".PaymentMethodsList button")] as HTMLButtonElement[];
      const marcar = (b: HTMLButtonElement) => {
        opciones.forEach((o) => { const r = o.querySelector("input"); if (r) r.checked = o === b; });
        metodo.current = METODO[(b.querySelector("img")?.alt ?? "").toLowerCase()] ?? "efectivo";
      };
      opciones.forEach((b) => { b.onclick = () => marcar(b); if (METODO[(b.querySelector("img")?.alt ?? "").toLowerCase()] === metodo.current) marcar(b); });

      const total = pintarResumen(el, { subtotal: e.subtotal, descuento, envio: domicilio ? ENVIO : 0, domicilio });
      const pagar = el.querySelector('button[type="submit"]') as HTMLButtonElement | null;
      let err = el.querySelector("[data-error]") as HTMLElement | null;
      if (pagar && !err) { err = document.createElement("p"); err.dataset.error = "1"; err.className = "text-typography-accent text-sm pb-2"; pagar.parentElement!.insertBefore(err, pagar); }
      if (pagar) {
        pagar.disabled = false;
        const sp = pagar.querySelector("span"); if (sp) sp.textContent = precio(total);
        pagar.onclick = async (ev) => {
          ev.preventDefault();
          if (enviando.current) return;
          const nombre = `${val("name")} ${val("lastName")}`.trim();
          const falta = !e.local ? "Elige el local" : domicilio && !e.direccion.trim() ? "Completa tu dirección de entrega" : !nombre ? "Completa nombre y apellido" : !val("phone") ? "Ingresa tu celular" : "";
          if (falta) { err!.textContent = falta; return; }
          enviando.current = true; pagar.disabled = true; err!.textContent = "";
          try {
            const r = await api<{ pedidoId: string }>("/pedidos", {
              method: "POST",
              body: {
                localId: e.local!.localId, catalogoId: e.catalogoId, direccion: e.direccion, consumo: domicilio ? undefined : e.consumo, metodoPago: metodo.current, cupon: e.cupon ?? undefined,
                notas: e.carrito.filter((l) => l.comentario).map((l) => `${l.nombre}: ${l.comentario}`).join(" | "),
                cliente: { nombre, email: val("email"), telefono: `+593 ${val("phone")}` },
                lineas: e.carrito.map((l) => ({ productoId: l.productoId, cantidad: l.cantidad, opciones: l.opciones.map(({ preguntaId, respuestaId, cantidad }) => ({ preguntaId, respuestaId, cantidad })) })),
              },
            });
            e.vaciar();
            qc.invalidateQueries({ queryKey: ["mis-pedidos"] });
            navigate({ to: "/pedido/$id", params: { id: r.pedidoId } });
          } catch (x) {
            err!.textContent = (x as Error).message;
            pagar.disabled = false;
          } finally { enviando.current = false; }
        };
      }
    }} />
  );
}
