/** Cupones de una categoría: tabla Cupon (replicada desde Main) leída en el nodo de la región del local. */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, precio, type Cupon } from "@/kfc/api";
import { useEstado } from "@/kfc/estado";
import { BTN_ROJO, Migas } from "@/kfc/ui";

export const Route = createFileRoute("/cupones_/$tipo")({ component: Lista });

const TITULO: Record<string, string> = { domicilio: "Domicilio", retiro: "Pide y recoge", todos: "Todos los cupones" };

function Lista() {
  const { tipo } = Route.useParams();
  const e = useEstado();
  const navigate = useNavigate();
  const cat = tipo === "domicilio" ? 1 : tipo === "retiro" ? 3 : undefined;
  const q = useQuery({
    queryKey: ["cupones", tipo, e.local?.region],
    queryFn: () => api<{ nodo: string; cupones: Cupon[] }>(`/cupones?${cat ? `catalogo=${cat}&` : ""}${e.local ? `region=${e.local.region}` : ""}`),
  });
  const aplicar = (c: Cupon) => {
    if (c.catalogoId && c.catalogoId !== e.catalogoId) e.pedirCambioCatalogo(c.catalogoId as 1 | 3);
    e.setCupon(c.codigo);
    navigate({ to: "/carrito" });
  };
  return (
    <div className="bg-background-2 pb-12">
      <div className="CouponsPage layout animate-page relative">
        <div className="layout-content">
          <div className="Coupons">
            <Migas items={[{ texto: "Inicio", to: "/" }, { texto: "Cupones", to: "/cupones" }, { texto: TITULO[tipo] ?? "Cupones" }]} />
            <h3 className="font-kfc-serif-heavy-italic min-w-0 text-[36px] uppercase leading-tight pt-6">{TITULO[tipo] ?? "Cupones"}</h3>
            {q.isLoading && <p className="font-kfc-sans-regular py-4">Cargando…</p>}
            {q.error && <p className="text-typography-accent font-kfc-sans-regular py-4">{(q.error as Error).message}</p>}
            {q.data && !q.data.cupones.length && <p className="font-kfc-sans-regular py-6">No hay cupones disponibles para esta selección.</p>}
            <div className="grid max-w-[738px] grid-cols-2 gap-6 pt-6 sm:grid-cols-3">
              {q.data?.cupones.map((c) => (
                <div key={c.codigo} className="flex flex-col gap-2">
                  <div className="bg-background-accent relative block aspect-[166/180] w-full overflow-hidden rounded-[4px]">
                    {c.imagen && <img alt="" className="object-cover" src={c.imagen} style={{ position: "absolute", height: "100%", width: "100%", inset: 0, color: "transparent" }} />}
                    <span className="absolute inset-0 bg-black/10" />
                    <span className="font-kfc-serif-heavy-italic relative block p-2 text-base uppercase text-white">{c.tipo === "PORCENTAJE" ? `${c.valor}%` : precio(c.valor)} OFF</span>
                  </div>
                  <p className="ProductCardName font-kfc-serif-heavy-italic text-base uppercase">{c.titulo}</p>
                  <p className="font-kfc-sans-regular text-sm text-black/60">{c.descripcion}</p>
                  <p className="font-kfc-sans-regular text-xs text-black/40">Código {c.codigo} · válido hasta {new Date(c.hasta).toLocaleDateString("es-EC")}</p>
                  <button className={BTN_ROJO} style={{ gap: 8, height: 40 }} type="button" onClick={() => aplicar(c)}>{e.cupon === c.codigo ? "Aplicado" : "Usar cupón"}</button>
                </div>
              ))}
            </div>
            {q.data && <p className="font-kfc-sans-regular text-xs text-black/30 pt-6">Cupones leídos del nodo: {q.data.nodo}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
