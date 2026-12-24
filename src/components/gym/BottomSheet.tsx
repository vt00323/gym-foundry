import type { ReactNode } from "react";
import { Drawer } from "vaul";
import { cn } from "@/lib/utils";

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/** Folha inferior arrastável. */
export function BottomSheet({ open, onOpenChange, title, description, children, footer, className }: BottomSheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-brand-black/50 backdrop-blur-[2px]" />
        <Drawer.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92vh] w-full max-w-md flex-col rounded-t-2xl border border-border bg-card outline-none sm:max-w-xl min-[900px]:bottom-auto min-[900px]:top-1/2 min-[900px]:max-h-[min(82vh,760px)] min-[900px]:max-w-2xl min-[900px]:-translate-y-1/2 min-[900px]:rounded-2xl",
            className,
          )}
        >
          <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-border min-[900px]:hidden" />
          <div className="px-5 pb-2 pt-4">
            <Drawer.Title className="text-lg font-bold text-foreground">{title}</Drawer.Title>
            <Drawer.Description className={cn("mt-0.5 text-sm text-muted-foreground", !description && "sr-only")}>
              {description ?? title}
            </Drawer.Description>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>
          {footer && (
            <div className="border-t border-border bg-card px-5 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3">
              {footer}
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
