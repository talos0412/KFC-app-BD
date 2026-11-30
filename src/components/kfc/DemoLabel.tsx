import { Info } from "lucide-react";

export function DemoLabel({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <p
      className={
        tone === "dark"
          ? "flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted"
          : "flex items-center justify-center gap-1.5 bg-surface-strong py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
      }
    >
      <Info className="size-3" aria-hidden="true" />
      Demo no oficial · pedidos simulados
    </p>
  );
}

