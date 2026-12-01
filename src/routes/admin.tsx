/** Panel de la BD distribuida (solo rol admin): estado de nodos, replicación, consolidación y 10 consultas. */
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/kfc/api";
import { useEstado } from "@/kfc/estado";
import { BTN_ROJO, Migas, Titulo } from "@/kfc/ui";

export const Route = createFileRoute("/admin")({ component: Admin });

function Tabla({ filas }: { filas: Record<string, unknown>[] }) {
  if (!filas.length) return <p className="py-2 text-sm">Sin filas.</p>;
  const cols = Object.keys(filas[0]);
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="kfc-tabla"><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{filas.map((f, i) => <tr key={i}>{cols.map((c) => <td key={c}>{f[c] == null ? "—" : typeof f[c] === "boolean" ? (f[c] ? "sí" : "no") : String(f[c])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Admin() {
  const { usuario } = useEstado();
  const nodos = useQuery({ queryKey: ["admin-nodos"], queryFn: () => api<{ nodos: any[] }>("/admin/nodos"), enabled: usuario?.rol === "admin" });
  const maq = useQuery({ queryKey: ["admin-maquinas"], queryFn: () => api<{ maquinas: any[] }>("/maquina"), enabled: usuario?.rol === "admin", refetchInterval: 15000 });
  const lista = useQuery({ queryKey: ["admin-consultas"], queryFn: () => api<{ consultas: { n: number; titulo: string; sql: string }[] }>("/admin/consultas"), enabled: usuario?.rol === "admin" });
  const [sync, setSync] = useState<any>(null);
  const [ocupado, setOcupado] = useState("");
  const [res, setRes] = useState<Record<number, any>>({});
  const [verSql, setVerSql] = useState<number | null>(null);

  if (usuario?.rol !== "admin") return <div className="layout"><div className="layout-content py-10"><Titulo>Solo administradores</Titulo></div></div>;

  const accion = async (ruta: string) => {
    setOcupado(ruta);
    try { setSync(await api(ruta, { method: "POST" })); nodos.refetch(); } catch (e) { setSync({ error: (e as Error).message }); }
    setOcupado("");
  };
  const correr = async (n: number) => {
    setRes((r) => ({ ...r, [n]: { cargando: true } }));
    try { setRes((r) => ({ ...r, [n]: null })); const x = await api<any>(`/admin/consultas/${n}`); setRes((r) => ({ ...r, [n]: x })); }
    catch (e) { setRes((r) => ({ ...r, [n]: { error: (e as Error).message } })); }
  };

  return (
    <div className="layout animate-page bg-background-2">
      <div className="layout-content pb-16 font-kfc-sans-regular">
        <Migas items={[{ texto: "Inicio", to: "/menu" }, { texto: "Perfil", to: "/perfil" }, { texto: "Administración" }]} />
        <Titulo>BD distribuida</Titulo>
        <p className="font-kfc-serif-heavy-italic text-2xl uppercase pt-2">Máquinas de autoservicio</p>
        {maq.isLoading ? <p>Consultando las máquinas…</p> : <Tabla filas={(maq.data?.maquinas ?? []).map((m) => ({ máquina: m.maquinaId ?? "—", región: m.region, local: m.local, "esta máquina": m.esEsta, "BD en línea": m.bdEnLinea, "API en línea": m.apiEnLinea, puerto: m.puertoApi, pedidos: m.pedidos, "último pedido": m.ultimoPedido, "último latido": m.ultimaConexion, ms: m.ms, error: m.error }))} />}
        <p className="font-kfc-serif-heavy-italic text-2xl uppercase pt-6">Nodos</p>
        {nodos.isLoading ? <p>Consultando los 4 nodos…</p> : <Tabla filas={(nodos.data?.nodos ?? []).map(({ ok, ...n }) => ({ estado: ok ? "EN LÍNEA" : "CAÍDO", ...n }))} />}
        <div className="flex flex-wrap gap-3 py-4">
          <button className={BTN_ROJO} style={{ gap: 8 }} type="button" disabled={!!ocupado} onClick={() => accion("/admin/replicar-catalogo")}>{ocupado.includes("replicar") ? "Replicando…" : "Replicar catálogo Main → regiones"}</button>
          <button className={BTN_ROJO} style={{ gap: 8 }} type="button" disabled={!!ocupado} onClick={() => accion("/admin/consolidar")}>{ocupado.includes("consolidar") ? "Consolidando…" : "Consolidar pedidos regiones → Main"}</button>
          <button className={BTN_ROJO + " kfc-btn-borde"} style={{ gap: 8 }} type="button" onClick={() => nodos.refetch()}>Actualizar</button>
        </div>
        {sync?.error && <p className="kfc-error">{sync.error}</p>}
        {sync?.resultados && <Tabla filas={sync.resultados.map((r: any) => ({ operacion: sync.operacion, nodo: r.nodo, ok: r.ok, ms: r.ms, cambios: Object.entries(r.tablas).map(([t, v]: any) => `${t}:${v.cambios}${v.borrados ? `/-${v.borrados}` : ""}`).join(" "), error: r.error }))} />}

        <p className="font-kfc-serif-heavy-italic text-2xl uppercase pt-8">10 consultas distribuidas (linked servers desde Sierra)</p>
        {lista.data?.consultas.map((c) => (
          <div key={c.n} className="border-b border-black/[0.12] py-3">
            <div className="flex items-center justify-between gap-3">
              <p><b>{c.n}.</b> {c.titulo}</p>
              <div className="flex gap-2">
                <button type="button" className="text-sm underline" onClick={() => setVerSql(verSql === c.n ? null : c.n)}>SQL</button>
                <button className={BTN_ROJO} style={{ gap: 8, height: 36 }} type="button" onClick={() => correr(c.n)}>Ejecutar</button>
              </div>
            </div>
            {verSql === c.n && <pre style={{ fontSize: 11, background: "rgba(0,0,0,.05)", padding: 8, overflowX: "auto" }}>{c.sql}</pre>}
            {res[c.n] === null && <p className="text-sm">Ejecutando…</p>}
            {res[c.n]?.error && <p className="kfc-error">{res[c.n].error}</p>}
            {res[c.n]?.filas && <><p className="text-xs text-black/50">{res[c.n].ms} ms · {res[c.n].filas.length} filas</p><Tabla filas={res[c.n].filas} /></>}
          </div>
        ))}
      </div>
    </div>
  );
}
