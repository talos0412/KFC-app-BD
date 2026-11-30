import { type Totals } from "@/lib/kfc/pricing";
import { formatUSD } from "@/lib/kfc/money";
export function OrderTotals({ totals: t }: { totals: Totals }) {
  return <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt>Productos y extras</dt><dd>{formatUSD(t.subtotalCents)}</dd></div>{t.foodDiscountCents > 0 && <div className="flex justify-between text-primary"><dt>Descuento DEMO10</dt><dd>−{formatUSD(t.foodDiscountCents)}</dd></div>}<div className="flex justify-between"><dt>Envío demo</dt><dd>{formatUSD(t.deliveryFeeCents)}</dd></div>{t.deliveryDiscountCents > 0 && <div className="flex justify-between text-primary"><dt>ENVIOGRATIS</dt><dd>−{formatUSD(t.deliveryDiscountCents)}</dd></div>}<div className="flex justify-between border-t pt-3 text-xl font-extrabold"><dt>Total demo</dt><dd>{formatUSD(t.totalCents)}</dd></div></dl>;
}
