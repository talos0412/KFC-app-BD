import { ChevronDown, MapPin } from "lucide-react";

import { useStore } from "@/lib/kfc/store";
import { describeLocation } from "@/lib/kfc/locations";

export function DeliveryStrip() {
  const { method, location, openLocation, hydrated } = useStore();
  const label = hydrated ? describeLocation(location?.method === method ? location : null) : "Elige cómo y dónde";
  const isDelivery = !hydrated || method === "delivery";
  return (
    <div className="bg-ink text-ink-foreground">
      <div className="mx-auto flex min-h-14 max-w-[1320px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 lg:px-8">
        <button
          type="button"
          onClick={() => openLocation({ method: isDelivery ? "delivery" : "pickup" })}
          className="rounded-full bg-primary px-4 py-1.5 font-display text-sm font-bold uppercase tracking-wide text-primary-foreground hover:bg-primary-hover"
          aria-label={`Modo de pedido: ${isDelivery ? "domicilio" : "retiro en local"}. Cambiar`}
        >
          {isDelivery ? "Domicilio" : "Recoge en local"}
        </button>
        <span className="font-display text-sm font-bold uppercase italic tracking-wider text-ink-muted">KFC Express</span>
        <button
          type="button"
          onClick={() => openLocation()}
          className="ml-auto flex min-w-0 items-center gap-2 rounded-full px-2 py-1 text-sm hover:bg-ink-soft"
        >
          <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="text-ink-muted">{isDelivery ? "Entregar en" : "Retirar en"}:</span>
          <span className="truncate font-semibold">{label}</span>
          <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

