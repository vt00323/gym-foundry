import { cn } from "@/lib/utils";

/** Halter laranja com linhas de velocidade (mesma linguagem do símbolo FoodUp). */
export function LogoSymbol({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-full w-auto shrink-0", className)} aria-hidden="true">
      <rect x="0" y="24" width="10" height="4.5" rx="2.25" className="fill-highlight" />
      <rect x="0" y="32" width="12" height="4.5" rx="2.25" className="fill-primary" />
      <rect x="3" y="40" width="7" height="4.5" rx="2.25" className="fill-primary" />
      <rect x="14" y="20" width="8" height="28" rx="3" className="fill-primary" />
      <rect x="23" y="25" width="6" height="18" rx="2.5" className="fill-primary" />
      <rect x="29" y="31.5" width="16" height="5" rx="2.5" className="fill-highlight" />
      <rect x="45" y="25" width="6" height="18" rx="2.5" className="fill-primary" />
      <rect x="52" y="20" width="8" height="28" rx="3" className="fill-primary" />
    </svg>
  );
}

interface LogoProps {
  variant?: "horizontal" | "symbol";
  /** "dark" = sobre fundo escuro. Sem valor, segue o tema. */
  theme?: "dark" | "light";
  className?: string;
}

export function Logo({ variant = "horizontal", theme, className }: LogoProps) {
  const ink = theme === "dark" ? "text-brand-white" : theme === "light" ? "text-brand-black" : "text-foreground";
  return (
    <span role="img" aria-label="OppsEvo Gym" className={cn("inline-flex h-8 items-center gap-2", className)}>
      <LogoSymbol />
      {variant === "horizontal" && (
        <span className="flex flex-col leading-none">
          <span className={cn("text-[1.35em] font-extrabold tracking-tight", ink)}>
            Opps<span className="text-primary">Evo</span>
          </span>
          <span className="mt-0.5 text-[0.55em] font-bold tracking-[0.35em] text-highlight">GYM</span>
        </span>
      )}
    </span>
  );
}
