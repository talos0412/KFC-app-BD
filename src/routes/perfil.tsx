/**
 * Perfil: markup literal de kfc.com.ec (Greeting, ProfileLoyaltyCard, ProfileSidebar, OrdersPage).
 * Con sesión, "Pedidos" muestra la consulta distribuida /api/mis-pedidos (3 fragmentos regionales).
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import html from "@/kfc/plantillas/perfil.html?raw";
import { api, precio } from "@/kfc/api";
import { useEstado } from "@/kfc/estado";
import { Plantilla } from "@/kfc/Plantilla";

export const Route = createFileRoute("/perfil")({ component: Perfil });

const NODO: Record<string, string> = { sierra: "Sierra", costa: "Costa (Azure)", oriente: "Oriente (AWS)" };

function Pedidos() {
  const q = useQuery({ queryKey: ["mis-pedidos"], queryFn: () => api<{ pedidos: any[]; nodosNoDisponibles: string[] }>("/mis-pedidos") });
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col font-kfc-sans-regular">
      <h2 className="font-kfc-serif-heavy-italic text-xl uppercase pb-4">Pedidos</h2>
      {q.isLoading && <p className="text-sm">Consultando los nodos regionales…</p>}
      {q.data?.nodosNoDisponibles.length ? <p className="text-typography-accent text-sm pb-2">Sin conexión con: {q.data.nodosNoDisponibles.join(", ")}</p> : null}
      {q.data && !q.data.pedidos.length && (
        <div className="RepeatOrder section my-4 flex flex-1 flex-col items-center justify-center">
          <p className="text-typography font-kfc-serif-heavy-italic max-w-[400px] pb-4 text-center text-xl uppercase">Aún no tienes pedidos</p>
          <a href="/menu"><button className="Button relative flex items-center justify-center px-[1.2em] py-2 text-base outline-none transition-all cursor-pointer opacity-100 rounded border bg-background-accent text-typography-contrast border-background-accent font-kfc-serif-heavy-italic !rounded-[4px] uppercase shadow-none h-12" type="button"><span className="Button__wrapper flex">Explorar menú</span></button></a>
        </div>
      )}
      {q.data?.pedidos.map((p) => (
        <article key={p.pedidoId} className="flex items-start gap-x-3 gap-y-1 border-b border-black/[0.12] py-4 text-sm cursor-pointer" onClick={() => navigate({ to: "/pedido/$id", params: { id: p.pedidoId } })}>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start gap-2">
              <div className="flex min-w-0 flex-1 flex-col">
                <h5 className="font-kfc-serif-heavy-italic text-base uppercase">{p.pedidoId}</h5>
                <p className="text-sm text-black/40">{p.modalidad === "domicilio" ? "Domicilio" : "KFC Express"} · {p.localNombre} · {p.items} producto(s)</p>
                <p className="text-sm text-black/40">{new Date(p.creadoEn).toLocaleString("es-EC")} · nodo {NODO[p.region] ?? p.region} · {p.estado}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end"><p className="text-base">{precio(Number(p.total))}</p><span className="text-sm text-typography-accent">Ver detalle</span></div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function Perfil() {
  const { usuario, recargarUsuario } = useEstado();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const salir = async () => { await api("/auth/logout", { method: "POST" }); qc.removeQueries({ queryKey: ["mis-pedidos"] }); recargarUsuario(); navigate({ to: "/" }); };

  return (
    <Plantilla html={html} deps={[usuario]}
      portales={usuario ? { ".OrdersPage .layout-content": <Pedidos /> } : {}}
      alMontar={(el) => {
        const saludo = el.querySelector(".Greeting h2");
        if (saludo?.firstChild) saludo.firstChild.textContent = usuario ? `Hola, ${usuario.nombre}` : "Bienvenido/a a KFC";
        const barra = el.querySelector(".ProfileSidebar");
        if (!barra || !usuario || barra.querySelector("[data-extra]")) return;
        const molde = barra.querySelector("a")!;
        const extra = (texto: string, accion: () => void) => {
          const a = molde.cloneNode(true) as HTMLAnchorElement;
          a.dataset.extra = "1"; a.removeAttribute("href"); a.style.cursor = "pointer";
          a.querySelector("p")!.textContent = texto;
          a.onclick = (e) => { e.preventDefault(); accion(); };
          barra.appendChild(a);
        };
        if (usuario.rol === "admin") extra("Administrar BD distribuida", () => navigate({ to: "/admin" }));
        extra("Cerrar sesión", salir);
      }} />
  );
}
