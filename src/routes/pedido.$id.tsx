import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, precio } from "@/kfc/api";
import { BTN_ROJO, Migas, Titulo } from "@/kfc/ui";

export const Route = createFileRoute("/pedido/$id")({ component: Pedido });

const NODO = { sierra: "Sierra (SQL Server local)", costa: "Costa (Azure SQL Database)", oriente: "Oriente (Amazon RDS)" } as Record<string, string>;

function Pedido() {
  const { id } = Route.useParams();
  const q = useQuery({ queryKey: ["pedido", id], queryFn: () => api<any>(`/pedidos/${id}`) });
  const p = q.data;
  return (
    <div className="layout animate-page bg-background-2">
      <div className="layout-content pb-16 font-kfc-sans-regular">
        <Migas items={[{ texto: "Inicio", to: "/menu" }, { texto: `Pedido ${id}` }]} />
        <Titulo>¡Pedido recibido!</Titulo>
        {q.isLoading && <p>Cargando…</p>}
        {q.error && <p className="kfc-error">{(q.error as Error).message}</p>}
        {p && (
          <div className="max-w-[640px] pl-2">
            <p className="font-kfc-serif-heavy-italic text-3xl">{p.pedidoId}</p>
            <p className="text-black/60 pb-4">Guardado en el nodo <b>{NODO[p.nodo]}</b> · {p.modalidad === "domicilio" ? `Domicilio desde ${p.localNombre}` : `Retiro en ${p.localNombre}${p.consumo ? ` · ${p.consumo === "servirse" ? "Para servirse" : "Para llevar"}` : ""}`}{p.maquinaId ? ` · Máquina ${p.maquinaId}` : ""} · {new Date(p.creadoEn).toLocaleString("es-EC")}
              {" · "}{p.enMain === true ? <b>Copiado a Main ✓</b> : p.enMain === false ? <b className="text-typography-accent">Pendiente de consolidar en Main</b> : <b className="text-typography-accent">Main no disponible</b>}</p>
            {p.lineas.map((l: any) => (
              <div key={l.linea} className="border-b border-black/[0.12] py-3">
                <div className="flex justify-between"><span className="font-kfc-serif-heavy-italic uppercase">{l.cantidad} x {l.nombreProducto}</span><span>{precio(Number(l.totalLinea))}</span></div>
                {l.opciones.map((o: any) => <p key={o.opcion} className="text-sm text-black/60">{o.nombrePregunta}: {o.cantidad > 1 ? `${o.cantidad} x ` : ""}{o.nombreRespuesta}</p>)}
              </div>
            ))}
            <div className="flex justify-between pt-3"><span>Subtotal</span><span>{precio(Number(p.subtotal))}</span></div>
            {Number(p.descuento) > 0 && <div className="flex justify-between text-typography-accent"><span>Cupón {p.cuponCodigo}</span><span>- {precio(Number(p.descuento))}</span></div>}
            {p.modalidad === "domicilio" && <div className="flex justify-between"><span>Envío</span><span>{precio(Number(p.envio))}</span></div>}
            <div className="flex justify-between text-sm text-black/60"><span>IVA incluido</span><span>{precio(Number(p.iva))}</span></div>
            <div className="flex justify-between text-xl font-kfc-serif-heavy-italic pt-2"><span>TOTAL</span><span>{precio(Number(p.total))}</span></div>
            <p className="pt-2 text-sm">Pago: {p.metodoPago} ({p.estadoPago}) · Estado: {p.estado}</p>
            <Link to="/menu"><button className={BTN_ROJO + " mt-6"} style={{ gap: 8 }} type="button">Seguir comprando</button></Link>
          </div>
        )}
      </div>
    </div>
  );
}
