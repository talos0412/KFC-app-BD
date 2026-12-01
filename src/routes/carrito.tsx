/** Carrito: markup literal de kfc.com.ec (vacío: snapshot del clon; con productos: referencia). */
import { useRef } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import vacioHtml from "@/kfc/plantillas/carrito.html?raw";
import llenoHtml from "@/kfc/plantillas/carrito-lleno.html?raw";
import T from "@/kfc/plantillas.json";
import { precio } from "@/kfc/api";
import { useEstado } from "@/kfc/estado";
import { useDescuento } from "@/kfc/cupon";
import { Plantilla, porTexto } from "@/kfc/Plantilla";
import { ENVIO, pintarResumen } from "@/kfc/resumen";

export const Route = createFileRoute("/carrito")({ component: Carrito });

function Carrito() {
  const e = useEstado();
  const navigate = useNavigate();
  const { descuento, error } = useDescuento();
  const molde = useRef<{ art: Element; papelera: string } | null>(null);
  const domicilio = e.catalogoId === 1;
  const lleno = e.carrito.length > 0;

  return (
    <Plantilla html={lleno ? llenoHtml : vacioHtml} deps={[e.carrito, descuento, error, e.cupon, e.local, e.catalogoId]} alMontar={(el) => {
      // Botón "¿Tienes un código? / Mi billetera" -> modal de cupón
      const billetera = el.querySelector(".WalletButton") as HTMLButtonElement | null;
      if (billetera) {
        billetera.onclick = () => e.abrirModal("cupon");
        const t = billetera.querySelector("span.text-xs");
        if (t) t.textContent = e.cupon ? (error ? `Cupón ${e.cupon}: ${error}` : `Cupón ${e.cupon} aplicado`) : "¿Tienes un código?";
      }
      if (!lleno) return;

      // Productos: se clona el <article> original por cada línea del carrito
      const lista = el.querySelector(".ProductList > div")!;
      if (!molde.current) {
        const art = lista.querySelector("article")!;
        molde.current = { art: art.cloneNode(true) as Element, papelera: art.querySelector('button[aria-label="Eliminar"]')!.innerHTML };
      }
      lista.innerHTML = "";
      for (const l of e.carrito) {
        const a = molde.current.art.cloneNode(true) as HTMLElement;
        const img = a.querySelector("img")!;
        img.src = l.imagen ?? ""; img.alt = l.nombre; img.removeAttribute("srcset");
        a.querySelector("h5")!.textContent = l.nombre;
        a.querySelector("p.text-black\\/40")!.textContent = l.opciones.map((o) => `${o.nombre} x${o.cantidad}`).join(", ");
        a.querySelector(".items-end p")!.textContent = precio(e.totalLinea(l));
        a.querySelector("p.w-4")!.textContent = String(l.cantidad);
        const [menos, mas] = a.querySelectorAll("button");
        menos.innerHTML = l.cantidad > 1 ? T.menos : molde.current.papelera;
        menos.setAttribute("aria-label", l.cantidad > 1 ? "Disminuir" : "Eliminar");
        menos.onclick = () => (l.cantidad > 1 ? e.cambiarCantidad(l.clave, l.cantidad - 1) : e.quitar(l.clave));
        mas.onclick = () => e.cambiarCantidad(l.clave, l.cantidad + 1);
        const editar = a.querySelector("a")!;
        editar.removeAttribute("href");
        editar.style.cursor = "pointer";
        editar.onclick = () => navigate({ to: "/products/$id/$slug", params: { id: String(l.productoId), slug: l.slug } });
        lista.appendChild(a);
      }
      const vaciar = porTexto<HTMLButtonElement>(el, "button", /^Vaciar carrito$/i);
      if (vaciar) vaciar.onclick = () => e.vaciar();

      const total = pintarResumen(el, { subtotal: e.subtotal, descuento, envio: domicilio ? ENVIO : 0, domicilio });
      const pagar = el.querySelector("button.OrderTotal") as HTMLButtonElement | null;
      if (pagar) {
        const p = pagar.querySelector("span"); if (p) p.textContent = precio(total);
        pagar.onclick = (ev) => { ev.preventDefault(); if (!e.local) e.abrirModal(domicilio ? "domicilio" : "pickup"); else navigate({ to: "/checkout" }); };
      }
    }} />
  );
}
