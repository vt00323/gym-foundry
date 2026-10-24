import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Campo numérico com − e +, pensado para o dedo na academia. */
export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 9999,
  suffix,
  label,
  className,
  decimals = false,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
  label: string;
  className?: string;
  decimals?: boolean;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  return (
    <div className={cn("flex h-11 items-center rounded-xl bg-secondary", className)}>
      <button
        type="button"
        aria-label={`Diminuir ${label}`}
        onClick={() => onChange(clamp(value - step))}
        className="flex h-full w-9 shrink-0 items-center justify-center text-muted-foreground active:text-primary"
      >
        <Minus className="h-4 w-4" />
      </button>
      <input
        inputMode={decimals ? "decimal" : "numeric"}
        aria-label={label}
        value={Number.isFinite(value) ? String(value).replace(".", ",") : ""}
        onChange={(e) => {
          const n = Number(e.target.value.replace(",", "."));
          if (!Number.isNaN(n)) onChange(clamp(n));
        }}
        onFocus={(e) => e.target.select()}
        className="tabular w-full min-w-0 bg-transparent text-center text-[15px] font-bold text-foreground outline-none"
      />
      {suffix && <span className="-ml-1 pr-1 text-[10px] font-semibold text-muted-foreground">{suffix}</span>}
      <button
        type="button"
        aria-label={`Aumentar ${label}`}
        onClick={() => onChange(clamp(value + step))}
        className="flex h-full w-9 shrink-0 items-center justify-center text-muted-foreground active:text-primary"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
