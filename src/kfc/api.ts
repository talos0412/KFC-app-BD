/** Cliente de la API (el navegador nunca accede directo a las BD). */
export type Region = "sierra" | "costa" | "oriente";
export type ProductoMenu = { productoId: number; nombre: string; slug: string; descripcion: string | null; imagen: string | null; precio: number; disponible: boolean; tieneOpciones: boolean };
export type CategoriaMenu = { categoriaId: string; nombre: string; slug: string; imagen: string | null; orden: number; productos: ProductoMenu[] };
export type Respuesta = { respuestaId: number; nombre: string; descripcion: string | null; tipo: string; precio: number; imagen: string | null; porDefecto: boolean; posicion: number };
export type Pregunta = { preguntaId: number; respuestaPadreId: number | null; nombre: string; descripcion: string | null; minimo: number; maximo: number; posicion: number; respuestas: Respuesta[] };
export type ProductoDet = Omit<ProductoMenu, "tieneOpciones"> & { ivaPct: number; preguntas: Pregunta[] };
export type Local = { localId: number; nombre: string; region: Region; provincia: string | null; ciudad: string | null; direccion: string | null; telefono: string | null; horario: string | null; delivery: boolean; pickup: boolean; latitud: number | null; longitud: number | null };
export type Cupon = { codigo: string; titulo: string; descripcion: string | null; tipo: "PORCENTAJE" | "MONTO"; valor: number; minimoCompra: number; region: Region | null; catalogoId: number | null; imagen: string | null; hasta: string };
export type Usuario = { usuarioId: number; email: string; nombre: string; apellido: string; telefono: string | null; rol: "cliente" | "admin" };

export class ApiError extends Error { constructor(msg: string, public status: number) { super(msg); } }

export async function api<T>(ruta: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(`/api${ruta}`, {
    method: opts.method ?? "GET",
    headers: opts.body ? { "content-type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(j.error ?? `Error ${r.status}`, r.status);
  return j as T;
}

export const precio = (n: number) => `$ ${n.toFixed(2)}`;
