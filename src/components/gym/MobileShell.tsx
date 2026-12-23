import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BottomNav } from "./BottomNav";

interface MobileShellProps {
  children: ReactNode;
  withNav?: boolean;
  className?: string;
}

/** Coluna com largura de celular usada por todas as telas; opcionalmente mostra a barra inferior. */
export function MobileShell({ children, withNav = false, className }: MobileShellProps) {
  return (
    <div className="min-h-screen bg-muted/60">
      <div className={cn("relative mx-auto min-h-screen w-full max-w-md bg-background shadow-soft", withNav && "pb-28", className)}>
        <div className="animate-page-in">{children}</div>
        {withNav && <BottomNav />}
      </div>
    </div>
  );
}

/** Cabeçalho escuro com brilho laranja, padrão das telas principais. */
export function PageHeader({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <header className="rounded-b-[28px] bg-gradient-header px-5 pb-6 pt-[calc(env(safe-area-inset-top)+20px)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-header-foreground">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm capitalize text-header-foreground/70">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </header>
  );
}
