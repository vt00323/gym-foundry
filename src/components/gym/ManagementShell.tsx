import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Dumbbell, Menu, ShieldCheck, Users } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/gym/ThemeToggle";
import { cn } from "@/lib/utils";

export interface ManagementNav { id: string; label: string; icon: ReactNode; count?: number }
export function ManagementShell({ area, title, subtitle, items, current, onSelect, admin, children, action }: {
  area: "Administração" | "Professor"; title: string; subtitle: string; items: ManagementNav[]; current: string;
  onSelect: (id: string) => void; admin?: boolean; children: ReactNode; action?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const nav = <div className="flex h-full flex-col">
    <div className="px-6 pb-8 pt-8"><div className="flex items-center gap-2 text-primary"><Dumbbell className="h-6 w-6" /><span className="font-display text-2xl font-bold tracking-wide text-foreground">GYM FOUNDRY<span className="text-primary">.</span></span></div><p className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground">Workspace / {area}</p></div>
    <nav aria-label="Navegação da gestão" className="space-y-1 px-3">{items.map(i => <button type="button" key={i.id} aria-current={current === i.id ? "page" : undefined} onClick={() => { onSelect(i.id); setOpen(false); }} className={cn("flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition-colors", current === i.id ? "bg-primary-soft text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}><span className="shrink-0">{i.icon}</span><span className="flex-1">{i.label}</span>{!!i.count && <span className="rounded-md bg-background px-2 py-0.5 font-mono text-xs">{i.count}</span>}</button>)}</nav>
    <div className="mt-auto space-y-2 p-4"><p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Seu espaço de trabalho</p>{area === "Administração" ? <Link to="/professor" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted-foreground hover:bg-secondary"><Users className="h-4 w-4" /> Área do Professor <ArrowUpRight className="ml-auto h-4 w-4" /></Link> : admin && <Link to="/admin" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-muted-foreground hover:bg-secondary"><ShieldCheck className="h-4 w-4" /> Administração <ArrowUpRight className="ml-auto h-4 w-4" /></Link>}<Link to="/inicio" className="flex items-center gap-3 border-t border-border px-3 py-4 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Voltar ao meu treino</Link></div>
  </div>;
  return <div className="management min-h-screen bg-background text-foreground min-[900px]:flex">
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto overscroll-contain border-r border-border bg-card min-[900px]:block">{nav}</aside>
    <Sheet open={open} onOpenChange={setOpen}><SheetContent side="left" className="w-72 max-w-[calc(100%-24px)] overflow-y-auto bg-card p-0"><SheetHeader className="sr-only"><SheetTitle>Menu de gestão</SheetTitle><SheetDescription>Áreas de trabalho da academia</SheetDescription></SheetHeader>{nav}</SheetContent></Sheet>
    <div className="min-w-0 flex-1"><div className="flex h-16 items-center gap-3 border-b border-border bg-card px-4 sm:px-8"><button type="button" aria-label="Abrir menu de gestão" onClick={() => setOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-xl border border-border min-[900px]:hidden"><Menu className="h-5 w-5" /></button><p className="min-w-0 flex-1 text-xs text-muted-foreground">Gestão da academia <span className="mx-2 text-border">/</span><span className="text-foreground">{area}</span></p><ThemeToggle /></div>
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-10"><header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div className="min-w-0 break-words"><p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">GYM FOUNDRY / {area}</p><h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1><p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{subtitle}</p></div>{action}</header>{children}</main>
    </div>
  </div>;
}
export function ManagementCard({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return <section className="overflow-hidden rounded-xl border border-border bg-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4"><div><h2 className="text-base font-bold">{title}</h2>{description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}</div>{action}</div><div className="p-5">{children}</div></section>;
}
export function ManagementStat({ label, value, detail, accent }: { label: string; value: number | string; detail: string; accent?: boolean }) {
  return <div className={cn("rounded-xl border p-5", accent ? "border-primary/40 bg-primary-soft" : "border-border bg-card")}><p className="text-xs font-semibold text-muted-foreground">{label}</p><p className={cn("my-3 font-display text-5xl font-bold tabular-nums", accent && "text-primary")}>{value}</p><p className="text-xs text-muted-foreground">{detail}</p></div>;
}
export function ManagementEmpty({ title, description }: { title: string; description: string }) {
  return <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center"><p className="font-semibold">{title}</p><p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p></div>;
}
/** Tela limpa (sem navegação do aluno) para carregamento, acesso restrito e erros de papel. */
export function ManagementGate({ loading, title, description, action }: { loading?: boolean; title: string; description?: string; action?: ReactNode }) {
  return <div className="management flex min-h-screen items-center justify-center bg-background px-5 text-foreground"><div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 text-center">{loading ? <p role="status" className="text-sm text-muted-foreground">{title}</p> : <><p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">GYM FOUNDRY</p><h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>{description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>}{action && <div className="mt-6 flex justify-center">{action}</div>}</>}</div></div>;
}
