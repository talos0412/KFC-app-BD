import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { MapPin, Bike, Store } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { REGIONS, REGION_FILTER_OPTIONS, REGION_LABELS, ZONES, STORES, type Region, type RegionFilter } from "@/lib/kfc/locations";
import { type Method } from "@/lib/kfc/pricing";
import { useStore } from "@/lib/kfc/store";

export function LocationModal() {
  const s = useStore();
  return <Dialog open={s.locationOpen} onOpenChange={open => { if (!open) s.closeLocation(); }}><DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-lg"><DialogTitle className="heading-display text-3xl">¿Dónde vas a disfrutarlo?</DialogTitle><DialogDescription>Selecciona una región, zona o local de ejemplo para tu pedido simulado.</DialogDescription>{s.locationOpen && <LocationForm />}</DialogContent></Dialog>;
}

function LocationForm() {
  const s = useStore();
  const navigate = useNavigate();
  const [method, setMethod] = useState<Method>(s.method);
  const initialRegion: RegionFilter =
    s.location?.method === "delivery"
      ? s.location.region
      : STORES.find(x => s.location?.method === "pickup" && x.id === s.location.storeId)?.region ?? s.regionFilter;
  const [regionFilter, setRegionFilter] = useState<RegionFilter>(initialRegion);
  const [zone, setZone] = useState(s.location?.method === "delivery" ? s.location.zone : "");
  const [zoneRegion, setZoneRegion] = useState<Region>(
    s.location?.method === "delivery" ? s.location.region : initialRegion === "todas" ? "sierra" : initialRegion,
  );
  const [storeId, setStoreId] = useState(s.location?.method === "pickup" ? s.location.storeId : "");

  const visibleRegions = regionFilter === "todas" ? REGIONS : [regionFilter];
  const visibleZones = visibleRegions.flatMap((r) => ZONES[r].map((z) => ({ region: r, zone: z })));
  const visibleStores = regionFilter === "todas" ? STORES : STORES.filter((x) => x.region === regionFilter);

  const valid =
    method === "delivery"
      ? ZONES[zoneRegion].includes(zone) && (regionFilter === "todas" || zoneRegion === regionFilter)
      : visibleStores.some((x) => x.id === storeId);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        s.setRegionFilter(regionFilter);
        s.setLocation(method === "delivery" ? { method, region: zoneRegion, zone } : { method, storeId });
        const to = s.locationRedirect;
        s.closeLocation();
        if (to === "/checkout" || to === "/menu") navigate({ to });
      }}
      className="space-y-5"
    >
      <div className="grid grid-cols-2 gap-3">
        {([["delivery", "A domicilio", Bike], ["pickup", "Recoger en local", Store]] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={method === id}
            onClick={() => setMethod(id)}
            className={`flex items-center justify-center gap-2 rounded-2xl border-2 p-4 text-sm font-bold ${method === id ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
          >
            <Icon className="size-5" />
            {label}
          </button>
        ))}
      </div>
      <label className="block text-sm font-semibold">
        Región
        <select
          value={regionFilter}
          onChange={(e) => {
            const next = e.target.value as RegionFilter;
            setRegionFilter(next);
            if (next !== "todas") setZoneRegion(next);
            setZone("");
            setStoreId("");
          }}
          className="mt-2 h-12 w-full rounded-xl border bg-white px-3"
        >
          {REGION_FILTER_OPTIONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{method === "delivery" ? "Zona de ejemplo" : "Local de ejemplo"}</legend>
        <div className="space-y-2">
          {method === "delivery"
            ? visibleZones.map(({ region, zone: z }) => (
                <label
                  key={`${region}-${z}`}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${zone === z && zoneRegion === region ? "border-primary bg-primary/5" : ""}`}
                >
                  <input
                    type="radio"
                    name="zone"
                    value={`${region}:${z}`}
                    checked={zone === z && zoneRegion === region}
                    onChange={() => {
                      setZone(z);
                      setZoneRegion(region);
                    }}
                    className="accent-primary"
                  />
                  <MapPin className="size-4 text-primary" />
                  <span>
                    {z}
                    {regionFilter === "todas" && <span className="ml-2 text-xs text-muted-foreground">({REGION_LABELS[region]})</span>}
                  </span>
                </label>
              ))
            : visibleStores.map((x) => (
                <label
                  key={x.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${storeId === x.id ? "border-primary bg-primary/5" : ""}`}
                >
                  <input
                    type="radio"
                    name="store"
                    value={x.id}
                    checked={storeId === x.id}
                    onChange={() => setStoreId(x.id)}
                    className="accent-primary"
                  />
                  <span>
                    <span className="block font-semibold">{x.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {REGION_LABELS[x.region]} · {x.hours}
                    </span>
                  </span>
                </label>
              ))}
        </div>
      </fieldset>
      <p className="text-xs text-muted-foreground">Ubicaciones ilustrativas. Esta demo no consulta cobertura real ni solicita tu dirección.</p>
      <button type="submit" disabled={!valid} className="h-12 w-full rounded-full bg-primary font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40">
        Confirmar selección
      </button>
    </form>
  );
}
