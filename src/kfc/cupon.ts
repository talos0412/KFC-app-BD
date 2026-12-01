/** Descuento del cupón aplicado, validado por la API en el nodo de la región del local elegido. */
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useEstado } from "./estado";

export function useDescuento() {
  const { cupon, local, catalogoId, subtotal } = useEstado();
  const q = useQuery({
    queryKey: ["cupon", cupon, local?.region, catalogoId, subtotal],
    queryFn: () => api<{ descuento: number; cupon: { titulo: string } }>("/cupones/validar", { method: "POST", body: { codigo: cupon, region: local!.region, catalogoId, subtotal } }),
    enabled: !!cupon && !!local && subtotal > 0,
    retry: false,
  });
  return { descuento: q.data?.descuento ?? 0, titulo: q.data?.cupon.titulo, error: cupon && q.error ? (q.error as Error).message : null };
}
