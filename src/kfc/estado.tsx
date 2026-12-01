/**
 * Estado del pedido en el navegador (como kfc.com.ec): modalidad/catálogo, local, carrito, cupón y modal abierto.
 * El carrito solo guarda ids y cantidades; los precios definitivos y el cupón los valida el servidor.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Local, type Usuario } from "./api";

export type OpcionCarrito = { preguntaId: number; respuestaId: number; cantidad: number; nombre: string; precio: number };
export type LineaCarrito = { clave: string; productoId: number; slug: string; nombre: string; imagen: string | null; precioBase: number; cantidad: number; opciones: OpcionCarrito[]; comentario?: string };
export type Modal = null | "domicilio" | "pickup" | "menu" | { cambiarA: 1 | 3 } | "cupon";

export type Consumo = "llevar" | "servirse";
export type MaquinaInfo = { maquinaId: string; nombre: string; region: Local["region"]; puertoApi: number; local: Local };
type Persistido = { catalogoId: 1 | 3; local: Local | null; carrito: LineaCarrito[]; direccion: string; cupon: string | null; consumo: Consumo };

/** Máquina de autoservicio que sirve este frontend (vacío = modo web). La fija vite.config.ts con MAQUINA. */
export const MAQUINA_FRONT: string = import.meta.env.VITE_MAQUINA ?? "";
const CLAVE = `kfc-bd-pedido${MAQUINA_FRONT ? `-${MAQUINA_FRONT}` : ""}`;
const VACIO: Persistido = { catalogoId: MAQUINA_FRONT ? 3 : 1, local: null, carrito: [], direccion: "", cupon: null, consumo: "llevar" };

function cargar(): Persistido {
  try { return { ...VACIO, ...JSON.parse(localStorage.getItem(CLAVE) ?? "{}") }; } catch { return VACIO; }
}

type Ctx = Persistido & {
  usuario: Usuario | null;
  /** Máquina de autoservicio (null en modo web). */
  maquina: MaquinaInfo | null;
  setConsumo: (c: Consumo) => void;
  recargarUsuario: () => void;
  cambiarCatalogo: (c: 1 | 3) => void;
  /** Cambio pedido por el usuario: si hay carrito pide confirmación con el modal real de KFC. */
  pedirCambioCatalogo: (c: 1 | 3) => void;
  elegirLocal: (l: Local) => void;
  setDireccion: (d: string) => void;
  setCupon: (c: string | null) => void;
  agregar: (l: Omit<LineaCarrito, "clave">) => void;
  cambiarCantidad: (clave: string, cantidad: number) => void;
  quitar: (clave: string) => void;
  vaciar: () => void;
  totalLinea: (l: LineaCarrito) => number;
  items: number;
  subtotal: number;
  modal: Modal;
  abrirModal: (m: Modal) => void;
};

const EstadoCtx = createContext<Ctx | null>(null);

export function EstadoProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Persistido>(cargar);
  const [modal, abrirModal] = useState<Modal>(null);
  const qc = useQueryClient();
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(s)); } catch { /* sin almacenamiento */ } }, [s]);
  const yo = useQuery({ queryKey: ["yo"], queryFn: () => api<{ usuario: Usuario | null }>("/auth/yo"), staleTime: 5 * 60_000 });
  const maq = useQuery({ queryKey: ["maquina"], queryFn: () => api<{ maquina: MaquinaInfo | null }>("/maquina"), enabled: !!MAQUINA_FRONT, staleTime: 5 * 60_000 });
  const maquina = maq.data?.maquina ?? null;
  // La máquina vende en KFC Express (retiro) en cualquier local de SU región; por defecto, el local donde está.
  useEffect(() => {
    if (!maquina) return;
    setS((x) => {
      const local = x.local && x.local.region === maquina.region && x.local.pickup ? x.local : maquina.local;
      return x.local === local && x.catalogoId === 3 ? x : { ...x, local, catalogoId: 3 };
    });
  }, [maquina]);

  const totalLinea = (l: LineaCarrito) => Math.round((l.precioBase + l.opciones.reduce((a, o) => a + o.precio * o.cantidad, 0)) * l.cantidad * 100) / 100;

  const v = useMemo<Ctx>(() => {
    // Cambiar de modalidad vacía el carrito, igual que en kfc.com.ec (los precios dependen del catálogo)
    const cambiarCatalogo = (c: 1 | 3) => setS((x) => (x.catalogoId === c ? x : { ...x, catalogoId: c, carrito: [], cupon: null, local: x.local && (c === 1 ? x.local.delivery : x.local.pickup) ? x.local : null }));
    return {
      ...s,
      usuario: yo.data?.usuario ?? null,
      maquina,
      setConsumo: (c) => setS((x) => ({ ...x, consumo: c })),
      recargarUsuario: () => qc.invalidateQueries({ queryKey: ["yo"] }),
      cambiarCatalogo,
      pedirCambioCatalogo: (c) => {
        if (MAQUINA_FRONT && c === 1) return; // la máquina de autoservicio no vende a domicilio
        if (c === s.catalogoId) return;
        if (s.carrito.length) abrirModal({ cambiarA: c });
        else { cambiarCatalogo(c); if (c === 3) abrirModal("pickup"); }
      },
      elegirLocal: (l) => setS((x) => ({ ...x, local: l })),
      setDireccion: (d) => setS((x) => ({ ...x, direccion: d })),
      setCupon: (c) => setS((x) => ({ ...x, cupon: c })),
      agregar: (l) => setS((x) => ({ ...x, carrito: [...x.carrito, { ...l, clave: `${l.productoId}-${Date.now()}` }] })),
      cambiarCantidad: (clave, cantidad) => setS((x) => ({ ...x, carrito: x.carrito.map((l) => (l.clave === clave ? { ...l, cantidad: Math.max(1, Math.min(50, cantidad)) } : l)) })),
      quitar: (clave) => setS((x) => ({ ...x, carrito: x.carrito.filter((l) => l.clave !== clave) })),
      vaciar: () => setS((x) => ({ ...x, carrito: [], cupon: null })),
      totalLinea,
      items: s.carrito.reduce((a, l) => a + l.cantidad, 0),
      subtotal: Math.round(s.carrito.reduce((a, l) => a + totalLinea(l), 0) * 100) / 100,
      modal,
      abrirModal,
    };
  }, [s, yo.data, modal, qc, maquina]);

  return <EstadoCtx.Provider value={v}>{children}</EstadoCtx.Provider>;
}

export function useEstado(): Ctx {
  const c = useContext(EstadoCtx);
  if (!c) throw new Error("useEstado fuera de EstadoProvider");
  return c;
}
