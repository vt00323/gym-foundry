import { useState } from "react";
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
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  return (
    <div className={cn("@container flex h-11 min-w-0 items-center rounded-xl bg-secondary", className)}>
      <button
        type="button"
        aria-label={`Diminuir ${label}`}
        onClick={() => onChange(clamp(value - step))}
        className="hidden h-full w-6 shrink-0 @min-[90px]:flex items-center justify-center text-muted-foreground active:text-primary"
      >
        <Minus className="h-4 w-4" />
      </button>
      <input
        inputMode={decimals ? "decimal" : "numeric"}
        aria-label={label}
        value={draft ?? (Number.isFinite(value) ? String(value).replace(".", ",") : "")}
        onChange={(e) => {
          const text = e.target.value;
          if (!/^\d*([.,]\d*)?$/.test(text)) return;
          setDraft(text);
          if (text !== "" && !/[.,]$/.test(text)) {
            const n = Number(text.replace(",", "."));
            if (Number.isFinite(n)) onChange(clamp(n));
          }
        }}
        onFocus={(e) => { setDraft(e.target.value); e.target.select(); }}
        onBlur={() => {
          if (draft !== null) {
            const n = Number(draft.replace(",", "."));
            if (Number.isFinite(n)) onChange(clamp(n));
          }
          setDraft(null);
        }}
        className="tabular w-full min-w-0 bg-transparent text-center text-sm font-bold text-foreground outline-none"
      />
      {suffix && <span className="-ml-1 pr-1 text-[10px] font-semibold text-muted-foreground">{suffix}</span>}
      <button
        type="button"
        aria-label={`Aumentar ${label}`}
        onClick={() => onChange(clamp(value + step))}
        className="hidden h-full w-6 shrink-0 @min-[90px]:flex items-center justify-center text-muted-foreground active:text-primary"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
