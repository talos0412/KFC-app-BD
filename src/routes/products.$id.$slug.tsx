/**
 * Página de producto con sus submenús, markup idéntico a kfc.com.ec:
 *  - min=1,max=1  -> RadioModifier   ("Es necesario elegir uno")
 *  - max=1        -> CheckboxModifier ("Puede seleccionar hasta 1 opción")
 *  - max>1        -> CounterModifier  ("Puede seleccionar hasta N opciones")
 */
import { useMemo, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api, precio, type Pregunta, type ProductoDet } from "@/kfc/api";
import { useEstado } from "@/kfc/estado";
import { Atras, BTN_ROJO, Contador, Migas, Svg } from "@/kfc/ui";
import T from "@/kfc/plantillas.json";

export const Route = createFileRoute("/products/$id/$slug")({ component: Producto });

type Sel = Record<number, Record<number, number>>; // preguntaId -> respuestaId -> cantidad

const texto = (q: Pregunta) =>
  q.minimo === 1 && q.maximo === 1 ? "Es necesario elegir uno"
    : q.minimo > 0 ? `Es necesario elegir ${q.minimo === q.maximo ? q.minimo : `entre ${q.minimo} y ${q.maximo}`} opciones`
      : `Puede seleccionar hasta ${q.maximo} ${q.maximo === 1 ? "opción" : "opciones"}`;

function Producto() {
  const { id } = Route.useParams();
  const { catalogoId, local, agregar } = useEstado();
  const navigate = useNavigate();
  const router = useRouter();
  const q = useQuery({
    queryKey: ["producto", id, catalogoId, local?.region ?? "main"],
    queryFn: () => api<{ nodo: string; producto: ProductoDet }>(`/productos/${id}?catalogo=${catalogoId}${local ? `&region=${local.region}` : ""}`),
  });
  const [sel, setSel] = useState<Sel>({});
  const [cantidad, setCantidad] = useState(1);
  const [comentario, setComentario] = useState("");
  const [faltan, setFaltan] = useState<number[]>([]);
  const p = q.data?.producto;

  const elegidas = (qid: number) => Object.values(sel[qid] ?? {}).reduce((a, n) => a + n, 0);
  const unitario = useMemo(() => {
    if (!p) return 0;
    let t = p.precio;
    for (const pr of p.preguntas) for (const r of pr.respuestas) t += (sel[pr.preguntaId]?.[r.respuestaId] ?? 0) * r.precio;
    return Math.round(t * 100) / 100;
  }, [p, sel]);

  const poner = (qid: number, rid: number, n: number, unico: boolean) => setSel((s) => {
    const actual = unico ? {} : { ...(s[qid] ?? {}) };
    if (n > 0) actual[rid] = n; else delete actual[rid];
    return { ...s, [qid]: actual };
  });

  if (q.isLoading) return <div className="layout"><div className="layout-content py-8 font-kfc-sans-regular">Cargando…</div></div>;
  if (q.error || !p) return <div className="layout"><div className="layout-content py-8 kfc-error">{(q.error as Error)?.message ?? "Producto no encontrado"}</div></div>;

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const malas = p.preguntas.filter((pr) => elegidas(pr.preguntaId) < pr.minimo).map((pr) => pr.preguntaId);
    setFaltan(malas);
    if (malas.length) { document.getElementById(`q-${malas[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    agregar({
      productoId: p.productoId, slug: p.slug, nombre: p.nombre, imagen: p.imagen, precioBase: p.precio, cantidad, comentario,
      opciones: p.preguntas.flatMap((pr) => Object.entries(sel[pr.preguntaId] ?? {}).map(([rid, n]) => {
        const r = pr.respuestas.find((x) => x.respuestaId === Number(rid))!;
        return { preguntaId: pr.preguntaId, respuestaId: r.respuestaId, cantidad: n, nombre: r.nombre, precio: r.precio };
      })),
    });
    navigate({ to: "/menu" }); // igual que kfc.com.ec: vuelve al menú y el ícono del carrito muestra la cantidad
  };

  const nombreMigas = p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase();
  return (
    <div className="ProductPage layout animate-page bg-background-2">
      <div className="layout-content">
        <Migas items={[{ texto: "Inicio", to: "/" }, { texto: "Menú", to: "/menu" }, { texto: nombreMigas }]} />
        <Atras onClick={() => router.history.back()} />
      </div>
      <div className="layout-bleed">
        <form className="ProductDetails layout relative" onSubmit={enviar}>
          <div className="layout-content relative grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,352px)_minmax(50%,1fr)] md:grid-cols-[minmax(0,492px)_minmax(50%,1fr)] !py-4 sm:!py-8">
            <div className="top-0 justify-center self-start sm:sticky bg-background-2 p-4">
              <div className="ProductHero @container relative flex w-full flex-col items-start">
                <img alt={p.nombre} width={460} height={460} decoding="async" className="mx-auto h-auto w-full max-w-[460px] self-center overflow-hidden rounded-[4px]" src={p.imagen ?? ""} style={{ color: "transparent" }} />
                <div>
                  <div className="ProductCard relative flex cursor-pointer flex-col gap-2">
                    <p title={p.nombre} className="ProductCardName line-clamp-2 font-kfc-serif-heavy-italic text-4xl">{p.nombre}</p>
                    <div className="ProductPrices flex flex-row items-center gap-2 pb-1"><p className="text-black font-kfc-sans-regular text-2xl">{precio(p.precio)}</p></div>
                    {p.descripcion && <p className="ProductCardDescription line-clamp-3 font-kfc-sans-regular text-base text-black/60" title={p.descripcion}>{p.descripcion}</p>}
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-background-2 flex border-l border-black/5 p-4 flex-col gap-5">
              <div className="ProductForm w-full">
                {p.preguntas.map((pr) => {
                  const radio = pr.minimo === 1 && pr.maximo === 1;
                  const check = !radio && pr.maximo === 1;
                  const n = elegidas(pr.preguntaId);
                  return (
                    <div key={pr.preguntaId} className="ModifiersGroup" id={`q-${pr.preguntaId}`}>
                      <div className="flex items-start gap-2 pb-8">
                        <div className="flex-1 text-sm">
                          <h3 className="font-kfc-sans-regular text-lg">{pr.nombre}</h3>
                          <p className={`font-kfc-sans-regular text-sm ${faltan.includes(pr.preguntaId) && n < pr.minimo ? "text-typography-accent" : "text-typography-low-contrast"}`}>{texto(pr)}</p>
                        </div>
                        <div className="ReadonlyCounter rounded-theme font-kfc-sans-regular bg-black/5 px-3 py-1 text-sm"><span>{n}</span> / <span>{pr.maximo}</span></div>
                      </div>
                      <div className="flex flex-col gap-4">
                        {pr.respuestas.map((r) => {
                          const idc = `${r.respuestaId}-${pr.preguntaId}`;
                          const v = sel[pr.preguntaId]?.[r.respuestaId] ?? 0;
                          return (
                            <div key={r.respuestaId} className={`Modifier font-kfc-sans-regular flex h-[4rem] items-center justify-between border-b border-black/[0.12] ${radio ? "RadioModifier" : check ? "CheckboxModifier" : "CounterModifier"}`}>
                              <div>
                                <p className="text-base">{r.nombre}</p>
                                {r.precio > 0 && <p className="text-typography-low-contrast text-sm">+{precio(r.precio)}</p>}
                              </div>
                              {radio ? (
                                <div className="RadioButton">
                                  <input id={idc} className="peer hidden" type="radio" name={`q-${pr.preguntaId}`} checked={v > 0} onChange={() => poner(pr.preguntaId, r.respuestaId, 1, true)} />
                                  <label htmlFor={idc} className="border-background-disabled peer-checked:bg-background-accent peer-checked:border-background-accent peer-checked:[&_path]:!fill-background-2 bg-background-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border [&_path]:!fill-transparent"><Svg html={T.radio} /></label>
                                </div>
                              ) : check ? (
                                <div className="Checkbox">
                                  <label htmlFor={idc} className="flex items-center">
                                    <input id={idc} className="peer hidden" type="checkbox" checked={v > 0} onChange={(e) => poner(pr.preguntaId, r.respuestaId, e.target.checked ? 1 : 0, true)} />
                                    <div className="border-background-disabled peer-checked:bg-background-accent peer-checked:border-background-accent peer-checked:[&_path]:!fill-background-2 bg-background-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded border [&_path]:!fill-transparent"><Svg html={T.checkbox} /></div>
                                  </label>
                                </div>
                              ) : (
                                <Contador valor={v} min={0} max={v + pr.maximo - n} onChange={(x) => poner(pr.preguntaId, r.respuestaId, x, false)} />
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <hr className="Divider border-background-semi-contrast h-[1px] my-10 border-2" />
                    </div>
                  );
                })}
                <div className="TextArea input-wrapper field-outlined">
                  <label className="TextArea__label input-label text-xs font-normal leading-4 font-kfc-sans-light text-typography-neutral" htmlFor="comment">Comentarios del producto</label>
                  <textarea className="TextArea__textarea input py-3 !border-transparent !bg-transparent px-0 text-typography !shadow-none !ring-0 placeholder:text-typography-low-contrast hover:!border-transparent focus:!border-transparent focus:!shadow-none focus:!ring-0 focus-within:!border-transparent focus-within:!shadow-none bg-background-neutral text-base md:text-sm h-16 border-transparent"
                    id="comment" rows={4} placeholder="Preferencias, alergias o tus comentarios" maxLength={200} style={{ resize: "none" }} value={comentario} onChange={(e) => setComentario(e.target.value)} />
                </div>
              </div>
            </div>
          </div>
          <div className="layout-bleed">
            <div className="ProductTotals layout bg-background-2 border-y-background-semi-contrast left-0 z-50 w-full border-y py-4 fixed bottom-[--tabsMenu-bar-height]" style={{ height: 80, bottom: 0 }}>
              <div className="layout-content flex items-center justify-end gap-6">
                <Contador valor={cantidad} min={1} max={50} onChange={setCantidad} />
                <button className={BTN_ROJO} type="submit" data-testid="add-to-cart" style={{ gap: 8 }}>Agregar {precio(unitario * cantidad)}</button>
              </div>
            </div>
          </div>
        </form>
      </div>
      <div className="layout-content" style={{ height: 96 }} />
    </div>
  );
}
