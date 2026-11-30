import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Link, createRootRouteWithContext, HeadContent, useRouterState } from "@tanstack/react-router";
import { StoreProvider } from "@/lib/kfc/store";
import { SiteHeader } from "@/components/kfc/SiteHeader";
import { SiteFooter } from "@/components/kfc/SiteFooter";
import { ProductModal } from "@/components/kfc/ProductModal";
import { LocationModal } from "@/components/kfc/LocationModal";
import { CartDrawer } from "@/components/kfc/CartDrawer";
import { DeliveryStrip } from "@/components/kfc/DeliveryStrip";
import { Toaster } from "@/components/ui/sonner";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [{ title: "KFC Ecuador · Demo" }, { name: "description", content: "Demo no oficial inspirada en KFC Ecuador. Explora el menú, personaliza combos y prueba un pedido simulado." }] }),
  component: Root,
  notFoundComponent: () => <main className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="heading-display text-5xl">Esta página no está en el menú</h1><Link to="/menu" className="mt-6 inline-block rounded-full bg-primary px-8 py-3 font-bold text-white">Ver menú</Link></main>,
  errorComponent: ({ reset }) => <main className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="heading-display text-4xl">No pudimos cargar esta vista</h1><button onClick={reset} className="mt-6 rounded-full bg-primary px-8 py-3 font-bold text-white">Intentar de nuevo</button><a href="/" className="ml-4 underline">Inicio</a></main>,
});

function Root() {
  const { queryClient } = Route.useRouteContext();
  const path = useRouterState({ select: s => s.location.pathname });
  const ordering = ["/menu", "/buscar", "/carrito", "/checkout"].some(p => path.startsWith(p));
  return <QueryClientProvider client={queryClient}><StoreProvider>
    <HeadContent /><a href="#contenido" className="skip-link">Saltar al contenido</a><SiteHeader />
    {ordering && <DeliveryStrip />}
    <div id="contenido" className="min-h-[55vh]" tabIndex={-1}><Outlet /></div>
    <SiteFooter /><ProductModal /><LocationModal /><CartDrawer /><Toaster position="bottom-center" richColors />
  </StoreProvider></QueryClientProvider>;
}
