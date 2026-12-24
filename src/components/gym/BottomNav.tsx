import { Link } from "@tanstack/react-router";
import { BarChart3, CalendarDays, Dumbbell, Home, ListChecks } from "lucide-react";
import { useActiveWorkout } from "@/lib/active-workout";

const LEFT = [
  { to: "/inicio", label: "Início", icon: Home },
  { to: "/plano", label: "Plano", icon: CalendarDays },
] as const;
const RIGHT = [
  { to: "/progresso", label: "Progresso", icon: BarChart3 },
  { to: "/exercicios", label: "Exercícios", icon: ListChecks },
] as const;

function Item({ to, label, icon: Icon }: { to: string; label: string; icon: typeof Home }) {
  return (
    <li>
      <Link
        to={to}
        className="group relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary"
      >
        <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary opacity-0 transition-opacity group-data-[status=active]:opacity-100" />
        <span className="relative flex h-9 w-12 items-center justify-center rounded-full transition-colors group-data-[status=active]:bg-primary-soft">
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
        {label}
      </Link>
    </li>
  );
}

export function BottomNav() {
  const active = useActiveWorkout();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur min-[900px]:hidden"
    >
      <ul className="grid grid-cols-5 items-end">
        {LEFT.map((i) => (
          <Item key={i.to} {...i} />
        ))}
        <li className="flex justify-center">
          <Link
            to="/treino"
            aria-label={active ? "Continuar treino" : "Começar treino"}
            className="group -mt-7 flex flex-col items-center gap-1 pb-2 text-[11px] font-bold text-primary"
          >
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft ring-2 ring-background transition-transform active:scale-95">
              <Dumbbell className="h-7 w-7" strokeWidth={2.4} />
              {active && <span className="absolute right-1 top-1 h-3 w-3 animate-pulse rounded-full bg-highlight ring-2 ring-primary" />}
            </span>
            {active ? "Treinando" : "Treinar"}
          </Link>
        </li>
        {RIGHT.map((i) => (
          <Item key={i.to} {...i} />
        ))}
      </ul>
    </nav>
  );
}
