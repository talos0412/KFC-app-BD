/** Resumen del pedido sobre el OrderSummary original (carrito y checkout). */
import { precio } from "./api";

export const ENVIO = 2.3; // referencia visual; el servidor aplica el valor oficial

/** Escribe Subtotal / Descuento / Envío / Total en el OrderSummary original. */
export function pintarResumen(el: HTMLElement, v: { subtotal: number; descuento: number; envio: number; domicilio: boolean }) {
  const set = (sel: string, t: string) => { const n = el.querySelector(sel); if (n) n.textContent = t; };
  const total = Math.round((v.subtotal - v.descuento + v.envio) * 100) / 100;
  set(".OrderSummarySubtotal__value", precio(v.subtotal));
  set(".OrderSummaryShippingCost__value", precio(v.envio));
  set(".OrderSummaryTotal__value", precio(total));
  const envio = el.querySelector(".OrderSummaryShippingCost") as HTMLElement | null;
  if (envio) envio.style.display = v.domicilio ? "" : "none";
  let desc = el.querySelector("[data-descuento]") as HTMLElement | null;
  if (!desc && envio) {
    desc = envio.cloneNode(true) as HTMLElement;
    desc.dataset.descuento = "1";
    envio.parentElement!.insertBefore(desc, envio);
  }
  if (desc) {
    desc.style.display = v.descuento > 0 ? "" : "none";
    const [t, n] = desc.querySelectorAll("p, div");
    if (t) t.textContent = "Descuento:";
    if (n) n.textContent = `- ${precio(v.descuento)}`;
  }
  return total;
}
