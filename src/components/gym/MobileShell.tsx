import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, CalendarDays, Dumbbell, Home, ListChecks, MessageCircle, ShieldCheck, User, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthUser } from "@/hooks/use-auth-user";
import { myRoleQuery } from "@/lib/roles";
import { useActiveWorkout } from "@/lib/active-workout";
import { BottomNav } from "./BottomNav";

interface MobileShellProps {
  children: ReactNode;
  withNav?: boolean;
  className?: string;
}

const SIDEBAR_MAIN = [
  { to: "/inicio", label: "Início", icon: Home },
  { to: "/plano", label: "Plano", icon: CalendarDays },
  { to: "/treino", label: "Treinar", icon: Dumbbell },
  { to: "/progresso", label: "Progresso", icon: BarChart3 },
  { to: "/exercicios", label: "Exercícios", icon: ListChecks },
  { to: "/instrutor", label: "Instrutor", icon: MessageCircle },
  { to: "/perfil", label: "Perfil", icon: User },
] as const;

function DesktopSidebar() {
  const user = useAuthUser();
  const role = useQuery(myRoleQuery(user.id)).data;
  const active = useActiveWorkout();

  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto overscroll-contain min-[1200px]:w-64 border-r border-border bg-card min-[900px]:flex">
      <div className="flex items-center gap-2 px-6 pb-6 pt-7">
        <Dumbbell className="h-6 w-6 text-primary" />
        <span className="font-display text-2xl font-extrabold tracking-tight">
          GYM FOUNDRY<span className="text-primary">.</span>
        </span>
      </div>

      <nav aria-label="Navegação principal" className="space-y-1 px-3">
        {SIDEBAR_MAIN.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-primary-soft data-[status=active]:text-primary"
          >
            <item.icon className="h-5 w-5 shrink-0" strokeWidth={2} />
            <span className="flex-1">{item.label}</span>
            {item.to === "/treino" && active && <span className="h-2.5 w-2.5 rounded-full bg-highlight" aria-label="Treino em andamento" />}
          </Link>
        ))}
      </nav>

      {(role === "professor" || role === "admin") && (
        <div className="mt-4 space-y-1 border-t border-border px-3 pt-4">
          <p className="px-4 pb-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Gestão</p>
          <Link
            to="/professor"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-primary-soft data-[status=active]:text-primary"
          >
            <Users className="h-5 w-5 shrink-0" />
            Área do Professor
          </Link>
          {role === "admin" && (
            <Link
              to="/admin"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:bg-primary-soft data-[status=active]:text-primary"
            >
              <ShieldCheck className="h-5 w-5 shrink-0" />
              Painel Admin
            </Link>
          )}
        </div>
      )}
    </aside>
  );
}

/** Coluna única no celular; no desktop vira sidebar fixa + área principal ampla. */
export function MobileShell({ children, withNav = false, className }: MobileShellProps) {
  return (
    <div className="min-h-screen bg-muted/60">
      <div
        className={cn(
          "relative mx-auto min-h-screen w-full bg-background min-[900px]:flex min-[900px]:max-w-none",
          withNav && "pb-28 min-[900px]:pb-0",
          className,
        )}
      >
        <DesktopSidebar />
        <div className="min-w-0 flex-1">
          <div className="animate-page-in min-[900px]:mx-auto min-[900px]:w-full min-[900px]:max-w-7xl min-[900px]:px-6 min-[900px]:py-6 min-[1200px]:px-8 min-[1200px]:py-8">{children}</div>
        </div>
        {withNav && <BottomNav />}
      </div>
    </div>
  );
}

/** Cabeçalho escuro com brilho laranja, padrão das telas principais. */
export function PageHeader({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <header className="rounded-b-[28px] bg-gradient-header px-5 pb-6 pt-[calc(env(safe-area-inset-top)+20px)] min-[900px]:rounded-3xl min-[900px]:px-6 min-[900px]:pt-7 min-[900px]:pb-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0 break-words">
          <h1 className="text-2xl font-extrabold tracking-tight text-header-foreground lg:text-3xl">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm capitalize text-header-foreground/70">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </header>
  );
}
