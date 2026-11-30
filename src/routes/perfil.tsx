import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Database, RefreshCw, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { getProduct } from "@/lib/kfc/catalog";
import { ProductCard } from "@/components/kfc/ProductCard";
import { formatUSD } from "@/lib/kfc/money";
import { useStore, type UserRole } from "@/lib/kfc/store";

export const Route = createFileRoute("/perfil")({
  head: () => ({ meta: [
    { title: "Mi cuenta demo · KFC Ecuador Demo" },
    { name: "description", content: "Favoritos, historial y perfil de usuario o administrador." },
    { property: "og:title", content: "Mi cuenta demo · KFC Ecuador Demo" },
    { property: "og:description", content: "Perfiles de usuario y administrador para bases distribuidas." },
  ] }),
  component: ProfilePage,
});

type NodeStatus = { node: string; ok: boolean; productsCount: number; ordersCount: number; error?: string };

function ProfilePage() {
  const s = useStore();
  const favs = s.favorites.map(getProduct).filter((p) => !!p);
  const [nodes, setNodes] = useState<NodeStatus[] | null>(null);
  const [loadingNodes, setLoadingNodes] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);

  const checkNodes = async () => {
    setLoadingNodes(true);
    try {
      const res = await fetch("/api/admin/summary");
      const data = (await res.json()) as { nodes?: NodeStatus[]; error?: string };
      if (!res.ok || !data.nodes) throw new Error(data.error ?? "No se pudo consultar el estado");
      setNodes(data.nodes);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al verificar nodos");
    } finally {
      setLoadingNodes(false);
    }
  };

  const handleSyncMain = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/admin/sync-main", { method: "POST" });
      const data = (await res.json()) as { syncedAt?: string; productsCount?: number; categoriesCount?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Error en la sincronización");
      setLastSync(`${data.productsCount ?? 0} productos y ${data.categoriesCount ?? 0} categorías sincronizados a Main`);
      toast.success("Sincronización nocturna hacia Main completada");
      void checkNodes();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al sincronizar con Main");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-10 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-display text-4xl">Mi cuenta demo</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Cambia entre el perfil de <strong>Usuario</strong> y <strong>Administrador</strong> para gestionar la arquitectura distribuida.
          </p>
        </div>
        <div className="inline-flex rounded-full border bg-surface p-1" role="group" aria-label="Tipo de perfil">
          {([
            ["usuario", "Usuario", User],
            ["admin", "Administrador", ShieldCheck],
          ] as const).map(([id, label, Icon]: readonly [UserRole, string, typeof User]) => (
            <button
              key={id}
              type="button"
              aria-pressed={s.role === id}
              onClick={() => s.setRole(id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                s.role === id ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-surface-strong"
              }`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {s.role === "admin" && (
        <section className="mt-8 rounded-3xl border bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="heading-display text-2xl">Panel Administrador · Bases Distribuidas</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Supervisa los nodos <strong>Costa</strong>, <strong>Sierra</strong> y <strong>Oriente</strong> y ejecuta la consolidación nocturna hacia la base <strong>Main</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={checkNodes}
                disabled={loadingNodes}
                className="inline-flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm font-semibold hover:bg-surface-strong disabled:opacity-50"
              >
                <Database className="size-4" />
                {loadingNodes ? "Verificando..." : "Verificar nodos"}
              </button>
              <button
                type="button"
                onClick={handleSyncMain}
                disabled={syncing}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
              >
                <RefreshCw className={`size-4 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Sincronizando..." : "Pasar datos a base Main"}
              </button>
            </div>
          </div>

          {lastSync && (
            <p className="mt-4 rounded-xl bg-background px-4 py-2.5 text-sm font-semibold text-primary">
              {lastSync}
            </p>
          )}

          {nodes && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {nodes.map((n) => (
                <div key={n.node} className="rounded-2xl border bg-background p-4">
                  <p className="font-display text-lg font-bold uppercase">{n.node}</p>
                  <p className={`mt-1 text-xs font-semibold ${n.ok ? "text-emerald-700" : "text-primary"}`}>
                    {n.ok ? `Conectado · ${n.productsCount} productos · ${n.ordersCount} pedidos` : "Sin conexión"}
                  </p>
                  {n.error && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{n.error}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <label htmlFor="nick" className="mt-8 block text-sm font-semibold">Apodo local</label>
      <input id="nick" value={s.nickname} maxLength={30} onChange={(e) => s.setNickname(e.target.value)} className="mt-1 h-11 w-full max-w-sm rounded-full border px-4" />
      <h2 className="heading-display mt-10 text-2xl">Favoritos</h2>
      {favs.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Aún no tienes favoritos.</p> : (
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">{favs.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
      <h2 className="heading-display mt-10 text-2xl">Pedidos de prueba</h2>
      {s.orders.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Sin pedidos de prueba.</p> : (
        <ul className="mt-4 space-y-2">{s.orders.map((o) => <li key={o.id}><Link to="/pedido/$id" params={{ id: o.id }} className="flex items-center justify-between gap-4 rounded-xl border p-4 hover:border-primary"><span><span className="block font-semibold">{o.id}</span><span className="text-xs text-muted-foreground">{o.lines.length} productos · Ver recibo →</span></span><strong>{formatUSD(o.totals.totalCents)}</strong></Link></li>)}</ul>
      )}
    </main>
  );
}
