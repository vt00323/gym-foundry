import type { ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Mascot } from "./Mascot";
import { PillButton } from "./PillButton";

export function ErrorState({ message, onRetry, className }: { message?: string; onRetry?: () => void; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-14 text-center", className)}>
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
        <AlertCircle className="h-7 w-7 text-destructive" />
      </div>
      <div>
        <p className="font-semibold text-foreground">Algo deu errado</p>
        {message && <p className="mt-1 text-sm text-muted-foreground">{message}</p>}
      </div>
      {onRetry && (
        <PillButton variant="outline" size="md" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" /> Tentar de novo
        </PillButton>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
  mascot = true,
  className,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
  mascot?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-10 text-center", className)}>
      {mascot && <Mascot glow alt="" className="w-24 animate-float" />}
      <div>
        <p className="font-bold text-foreground">{title}</p>
        {message && <p className="mt-1 text-sm text-muted-foreground">{message}</p>}
      </div>
      {action}
    </div>
  );
}
