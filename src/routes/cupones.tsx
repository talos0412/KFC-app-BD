/** Cupones: markup literal de kfc.com.ec. "¿Tienes un código? / Mi billetera" abre el modal de cupón. */
import { createFileRoute } from "@tanstack/react-router";
import html from "@/kfc/plantillas/cupones.html?raw";
import { useEstado } from "@/kfc/estado";
import { Plantilla } from "@/kfc/Plantilla";

export const Route = createFileRoute("/cupones")({ component: Cupones });

function Cupones() {
  const { abrirModal, cupon } = useEstado();
  return (
    <Plantilla html={html} deps={[cupon]} alMontar={(el) => {
      const b = el.querySelector(".WalletButton") as HTMLButtonElement | null;
      if (b) {
        b.onclick = () => abrirModal("cupon");
        const t = b.querySelector("span.text-xs");
        if (t) t.textContent = cupon ? `Cupón ${cupon} aplicado` : "¿Tienes un código?";
      }
    }} />
  );
}
