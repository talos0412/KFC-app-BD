import { Plus } from "lucide-react";

import type { Product } from "@/lib/kfc/catalog";
import { formatUSD } from "@/lib/kfc/money";
import { useStore } from "@/lib/kfc/store";

export function ProductCard({ product }: { product: Product }) {
  const { openProduct } = useStore();
  return (
    <button
      type="button"
      onClick={() => openProduct({ productId: product.id })}
      className="group flex h-full flex-col rounded-2xl text-left focus-visible:outline-offset-4"
      aria-label={`${product.name}, ${formatUSD(product.priceCents)}. Ver opciones y agregar`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-surface">
        <img
          src={product.image}
          alt=""
          loading="lazy"
          width={744}
          height={744}
          className={
            product.verified
              ? "food-photo h-full w-full p-2 transition-transform duration-300 group-hover:scale-105"
              : "h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          }
        />
        {!product.verified && (
          <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            Muestra demo
          </span>
        )}
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 right-2.5 flex size-9 items-center justify-center rounded-full bg-ink text-ink-foreground shadow-card transition-colors group-hover:bg-primary"
        >
          <Plus className="size-5" strokeWidth={2.5} />
        </span>
      </div>
      <div className="flex flex-1 flex-col px-1 pt-3">
        <h3 className="font-display text-lg font-bold uppercase leading-tight">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted-foreground">{product.description}</p>
        <p className="mt-auto pt-2 text-base font-extrabold">{formatUSD(product.priceCents)}</p>
      </div>
    </button>
  );
}

