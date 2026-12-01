import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, Outlet, createRootRouteWithContext, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { EstadoProvider, useEstado } from "@/kfc/estado";
import { BarraCatalogo, Footer, Navbar, Titulo } from "@/kfc/ui";
import { Modales } from "@/kfc/Modales";
import { rutaApp } from "@/kfc/Plantilla";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Raiz,
  notFoundComponent: () => (
    <div className="layout"><div className="layout-content py-16 text-center"><Titulo>Página no encontrada</Titulo>
      <Link to="/menu" className="font-kfc-sans-regular underline">Ir al menú</Link></div></div>
  ),
});

/**
 * Manejador global: todos los <a> del markup literal (navbar, footer, plantillas) navegan dentro de la app.
 * También resuelve los "Atrás" (.Back) y /modalidad/* (abre el modal real de Domicilio / Recoge en el local).
 */
function Enlaces() {
  const navigate = useNavigate();
  const router = useRouter();
  const { cambiarCatalogo, abrirModal, pedirCambioCatalogo, catalogoId } = useEstado();
  const ruta = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => { document.getElementById("pagina")?.scrollTo({ top: 0 }); }, [ruta]);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
      const t = e.target as HTMLElement;
      if (t.closest(".Back") && !t.closest("[data-propio]")) { e.preventDefault(); router.history.back(); return; }
      const a = t.closest("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href")!;
      if (/^(mailto:|tel:)/.test(href)) return;
      if (/^https?:/.test(href) && !href.includes("kfc.com.ec")) { a.target = "_blank"; a.rel = "noopener"; return; }
      e.preventDefault();
      const r = rutaApp(href);
      if (!r) return;
      if (r === "/modalidad/pickup") { if (catalogoId !== 3) pedirCambioCatalogo(3); else abrirModal("pickup"); return; }
      if (r === "/modalidad/domicilio") { cambiarCatalogo(1); abrirModal("domicilio"); return; }
      navigate({ to: r });
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [navigate, router, cambiarCatalogo, abrirModal, pedirCambioCatalogo, catalogoId]);
  return null;
}

/** Rutas que en kfc.com.ec muestran la barra Domicilio / KFC Express. */
const CON_BARRA = ["/menu", "/products"];

function Pagina() {
  const ruta = useRouterState({ select: (s) => s.location.pathname });
  const barra = CON_BARRA.some((p) => ruta.startsWith(p));
  return (
    <div className="Page h-screen-dynamic flex min-h-full flex-col">
      <div className="TabsMenu relative isolate flex h-auto max-h-full min-h-full w-full flex-1 flex-col overflow-hidden">
        <div className="TabsMenu__page flex max-h-[100vh] flex-1 flex-col items-stretch overflow-auto scroll-pt-14" id="pagina">
          {ruta !== "/autorizacion/iniciar-sesion" && <Navbar />}
          {barra && <BarraCatalogo />}
          <main className={`Main bg-background-2 flex-1${ruta === "/autorizacion/iniciar-sesion" ? " [&>:first-child]:h-screen-dynamic" : ""}`}><Outlet /></main>
          {ruta !== "/autorizacion/iniciar-sesion" && ruta !== "/checkout" && <Footer />}
        </div>
      </div>
    </div>
  );
}

/** Estructura de página idéntica a kfc.com.ec: Page > TabsMenu > TabsMenu__page > Navbar · barra · Main · Footer */
function Raiz() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <EstadoProvider>
        <Pagina />
        <Modales />
        <Enlaces />
      </EstadoProvider>
    </QueryClientProvider>
  );
}
