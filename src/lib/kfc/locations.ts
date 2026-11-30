/** Sample zones and stores for the demo only — not real addresses or coverage. */
export type Region = "costa" | "sierra" | "oriente";
export type RegionFilter = Region | "todas";

export const REGIONS: Region[] = ["costa", "sierra", "oriente"];

export const REGION_LABELS: Record<Region, string> = {
  costa: "Costa",
  sierra: "Sierra",
  oriente: "Oriente",
};

export const REGION_FILTER_OPTIONS: { id: RegionFilter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "costa", label: REGION_LABELS.costa },
  { id: "sierra", label: REGION_LABELS.sierra },
  { id: "oriente", label: REGION_LABELS.oriente },
];

export const ZONES: Record<Region, string[]> = {
  costa: ["Guayaquil Norte (ejemplo)", "Guayaquil Centro (ejemplo)", "Samborondón (ejemplo)"],
  sierra: ["Quito Norte (ejemplo)", "Quito Centro (ejemplo)", "Cuenca Centro (ejemplo)"],
  oriente: ["Tena Centro (ejemplo)", "Puyo Centro (ejemplo)", "Nueva Loja (ejemplo)"],
};

export type Store = { id: string; name: string; region: Region; note: string; hours: string };

export const STORES: Store[] = [
  { id: "gye-norte", name: "KFC Demo · Guayaquil Norte", region: "costa", note: "Local de ejemplo en patio de comidas", hours: "Horario ilustrativo 10:00–22:00" },
  { id: "gye-centro", name: "KFC Demo · Guayaquil Centro", region: "costa", note: "Local de ejemplo", hours: "Horario ilustrativo 09:00–21:00" },
  { id: "gye-sambo", name: "KFC Demo · Samborondón", region: "costa", note: "Local de ejemplo con autoservicio", hours: "Horario ilustrativo 10:00–23:00" },
  { id: "uio-norte", name: "KFC Demo · Quito Norte", region: "sierra", note: "Local de ejemplo en centro comercial", hours: "Horario ilustrativo 10:00–22:00" },
  { id: "uio-centro", name: "KFC Demo · Quito Centro", region: "sierra", note: "Local de ejemplo con autoservicio", hours: "Horario ilustrativo 10:00–21:00" },
  { id: "cue-centro", name: "KFC Demo · Cuenca Centro", region: "sierra", note: "Local de ejemplo", hours: "Horario ilustrativo 10:00–21:00" },
  { id: "tena-centro", name: "KFC Demo · Tena Centro", region: "oriente", note: "Local de ejemplo", hours: "Horario ilustrativo 10:00–21:00" },
  { id: "puyo-centro", name: "KFC Demo · Puyo Centro", region: "oriente", note: "Local de ejemplo en centro comercial", hours: "Horario ilustrativo 10:00–22:00" },
];

export type LocationChoice =
  | { method: "delivery"; region: Region; zone: string }
  | { method: "pickup"; storeId: string };

export function describeLocation(loc: LocationChoice | null): string {
  if (!loc) return "Elige cómo y dónde";
  if (loc.method === "delivery") return `${loc.zone}, ${REGION_LABELS[loc.region]}`;
  return STORES.find((s) => s.id === loc.storeId)?.name ?? "Local de ejemplo";
}

export const OFFICIAL_SITE = "https://www.kfc.com.ec/";
