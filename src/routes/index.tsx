/** Inicio: markup literal de la portada de kfc.com.ec (banners, "¿Cómo quieres ordenar hoy?", banners dobles). */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import html from "@/kfc/plantillas/inicio.html?raw";
import { Plantilla, porTexto } from "@/kfc/Plantilla";
import { useEstado } from "@/kfc/estado";

export const Route = createFileRoute("/")({ component: Inicio });

/** Carrusel splide: rota cada 5 s y responde a flechas y puntos (en el original lo hace la librería Splide). */
function carrusel(raiz: HTMLElement): () => void {
  const timers: number[] = [];
  raiz.querySelectorAll(".splide").forEach((sp) => {
    const lista = sp.querySelector(".splide__list") as HTMLElement | null;
    const slides = sp.querySelectorAll(".splide__slide");
    const puntos = [...sp.querySelectorAll(".splide__pagination__page")];
    if (!lista || slides.length < 2) return;
    let i = 0;
    lista.style.transition = "transform 400ms ease";
    const ir = (n: number) => {
      i = (n + slides.length) % slides.length;
      lista.style.transform = `translateX(-${i * 100}%)`;
      puntos.forEach((p, k) => p.classList.toggle("is-active", k === i));
    };
    (sp.querySelector(".splide__arrow--prev") as HTMLElement | null)?.addEventListener("click", () => ir(i - 1));
    (sp.querySelector(".splide__arrow--next") as HTMLElement | null)?.addEventListener("click", () => ir(i + 1));
    puntos.forEach((p, k) => p.addEventListener("click", () => ir(k)));
    timers.push(window.setInterval(() => ir(i + 1), 5000));
  });
  return () => timers.forEach(clearInterval);
}

function Inicio() {
  const { cambiarCatalogo, pedirCambioCatalogo, abrirModal, catalogoId, maquina } = useEstado();
  const navigate = useNavigate();
  return (
    <Plantilla html={html} deps={[maquina]} alMontar={(el) => {
      const dom = porTexto<HTMLButtonElement>(el, "button", /^A Domicilio$/i);
      const rec = porTexto<HTMLButtonElement>(el, "button", /^Recoge en el local$/i);
      const cup = porTexto<HTMLButtonElement>(el, "button", /^Cupones$/i);
      if (dom) {
        // La máquina de autoservicio atiende en su local: "A Domicilio" queda deshabilitado
        if (maquina) { dom.disabled = true; dom.title = "Esta máquina de autoservicio atiende en el local"; }
        else dom.onclick = () => { cambiarCatalogo(1); abrirModal("domicilio"); navigate({ to: "/menu" }); };
      }
      if (rec) rec.onclick = () => { if (catalogoId !== 3) pedirCambioCatalogo(3); else abrirModal("pickup"); navigate({ to: "/menu" }); };
      if (cup) cup.onclick = () => navigate({ to: "/cupones" });
      el.querySelectorAll(".splide__slide img").forEach((img) => img.addEventListener("click", () => navigate({ to: "/menu" })));
      return carrusel(el);
    }} />
  );
}
