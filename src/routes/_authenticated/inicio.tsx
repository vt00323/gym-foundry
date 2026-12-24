import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { CalendarDays, ChevronRight, Flame, MessageCircle, Moon, Play, ShieldCheck, Sparkles, User, Users, Zap } from "lucide-react";
import { Logo } from "@/components/gym/Logo";
import { Mascot } from "@/components/gym/Mascot";
import { MobileShell } from "@/components/gym/MobileShell";
import { ThemeToggle } from "@/components/gym/ThemeToggle";
import { WeightCard } from "@/components/gym/WeightCard";
import { ErrorState } from "@/components/gym/StateViews";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks/use-auth-user";
import { setActive, useActiveWorkout } from "@/lib/active-workout";
import { bodyWeightsQuery, planQuery, profileQuery, routinesQuery, useLogWeight, workoutsQuery } from "@/lib/queries";
import { WEEKDAYS, WEEKDAYS_SHORT } from "@/lib/starter";
import { dayKey, weekStart, weekStreak } from "@/lib/stats";
import { buildWorkout } from "@/lib/workout-builder";
import { myRoleQuery } from "@/lib/roles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => ({
    meta: [
      { title: "Início | GYM FOUNDRY" },
      { name: "description", content: "Seu treino de hoje, sua semana, seu peso e sua sequência." },
      { property: "og:title", content: "Início | GYM FOUNDRY" },
      { property: "og:description", content: "Seu treino de hoje, sua semana, seu peso e sua sequência." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const user = useAuthUser();
  const navigate = useNavigate();
  const active = useActiveWorkout();
  const profile = useQuery(profileQuery(user.id));
  const routines = useQuery(routinesQuery(user.id));
  const plan = useQuery(planQuery(user.id));
  const workouts = useQuery(workoutsQuery(user.id));
  const weights = useQuery(bodyWeightsQuery(user.id));
  const logWeight = useLogWeight(user.id);
  const role = useQuery(myRoleQuery(user.id)).data;

  const now = new Date();
  const todayIdx = now.getDay();
  const monday = weekStart(now);
  const week = Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  const trainedDays = useMemo(() => new Set((workouts.data ?? []).map((w) => dayKey(new Date(w.started_at)))), [workouts.data]);
  const byDay = new Map((plan.data ?? []).map((p) => [p.weekday, p.routine_id]));
  const routineById = new Map((routines.data ?? []).map((r) => [r.id, r]));
  const todayRoutine = routineById.get(byDay.get(todayIdx) ?? "");
  const doneToday = trainedDays.has(dayKey(now));

  const next = (() => {
    for (let i = 1; i <= 7; i++) {
      const d = (todayIdx + i) % 7;
      const r = routineById.get(byDay.get(d) ?? "");
      if (r) return { day: d, routine: r, inDays: i };
    }
    return null;
  })();

  const streak = weekStreak((workouts.data ?? []).map((w) => new Date(w.started_at)), now);
  const thisWeek = (workouts.data ?? []).filter((w) => new Date(w.started_at) >= monday).length;
  const planned = plan.data?.length ?? 0;
  const firstName = (profile.data?.display_name ?? "").split(" ")[0];

  const startToday = () => {
    if (!todayRoutine || !workouts.data) return;
    setActive(buildWorkout(todayRoutine, workouts.data));
    navigate({ to: "/treino" });
  };

  if (workouts.isError || routines.isError)
    return (
      <MobileShell withNav>
        <ErrorState message="Não foi possível carregar seus dados." onRetry={() => (workouts.refetch(), routines.refetch())} />
      </MobileShell>
    );

  return (
    <MobileShell withNav>
      <header className="rounded-b-[32px] bg-gradient-header px-5 pb-6 pt-[calc(env(safe-area-inset-top)+18px)] min-[900px]:rounded-3xl min-[900px]:px-8 min-[900px]:pt-7 min-[900px]:pb-8">
        <div className="flex items-center justify-between min-[900px]:hidden">
          <Logo className="h-8" />
          <div className="flex gap-2">
            <ThemeToggle />
            <Link to="/perfil" aria-label="Perfil" className="flex h-10 w-10 items-center justify-center rounded-xl bg-header-control text-header-foreground">
              <User className="h-5 w-5" />
            </Link>
          </div>
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-header-foreground min-[900px]:mt-0 min-[900px]:text-3xl">{firstName ? `Olá, ${firstName}!` : "Olá!"}</h1>
        <p className="text-sm capitalize text-header-foreground/70">
          {now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
        </p>

        <ul className="mt-5 grid max-w-sm grid-cols-7 gap-1 min-[900px]:mt-6">
          {week.map((d) => {
            const isToday = dayKey(d) === dayKey(now);
            const trained = trainedDays.has(dayKey(d));
            const plannedDay = byDay.has(d.getDay());
            return (
              <li key={d.toISOString()} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-bold text-header-foreground/50">{WEEKDAYS_SHORT[d.getDay()]}</span>
                <span
                  className={cn(
                    "tabular flex h-10 w-10 items-center justify-center rounded-full text-base font-bold",
                    isToday ? "bg-primary text-primary-foreground shadow-glow" : "text-header-foreground",
                  )}
                >
                  {d.getDate()}
                </span>
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    trained ? "bg-success" : plannedDay ? "bg-brand-white/30" : "bg-transparent",
                  )}
                />
              </li>
            );
          })}
        </ul>
      </header>

      <div className="space-y-4 px-5 pt-5 min-[900px]:px-0 min-[900px]:pt-6">
        <div className="min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:items-start min-[900px]:gap-5">
          <div className="space-y-4">
        {active ? (
          <Link to="/treino" className="flex items-center gap-3 rounded-3xl bg-primary p-4 text-primary-foreground shadow-glow">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/20">
              <Play className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold uppercase tracking-wider opacity-80">Em andamento</span>
              <span className="block truncate text-lg font-extrabold">{active.name}</span>
            </span>
            <ChevronRight className="h-5 w-5" />
          </Link>
        ) : routines.isLoading || plan.isLoading ? (
          <Skeleton className="h-24 rounded-3xl" />
        ) : !routines.data?.length ? (
          <Link to="/plano" className="flex items-center gap-4 overflow-hidden rounded-3xl bg-card p-4">
            <Mascot glow alt="" className="w-16 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">Monte seu plano</span>
              <span className="block text-sm text-muted-foreground">Escolha um plano pronto (PPL, 5×5…) ou crie suas rotinas.</span>
            </span>
            <Sparkles className="h-5 w-5 shrink-0 text-primary" />
          </Link>
        ) : todayRoutine ? (
          <section className="flex items-center gap-3 rounded-3xl bg-card p-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Zap className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Hoje {doneToday && "· feito"}
              </span>
              <span className="block truncate text-lg font-extrabold">{todayRoutine.name}</span>
            </span>
            <button
              type="button"
              onClick={startToday}
              disabled={!workouts.data}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground active:scale-95 disabled:opacity-50"
            >
              {!workouts.data ? "Carregando…" : doneToday ? "De novo" : "Começar"}
            </button>
          </section>
        ) : (
          <section className="flex items-center gap-3 rounded-3xl bg-card p-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
              <Moon className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Hoje · descanso</span>
              <span className="block text-sm font-semibold">
                {next
                  ? `Próximo: ${next.routine.name} ${next.inDays === 1 ? "amanhã" : `na ${WEEKDAYS[next.day].toLowerCase()}`}`
                  : "Recupere bem!"}
              </span>
            </span>
          </section>
        )}

          </div>
          <div className="mt-4 space-y-4 min-[900px]:mt-0">
        <Link to="/plano" className="flex items-center gap-3 rounded-3xl bg-card p-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <CalendarDays className="h-6 w-6" />
          </span>
          <span className="flex-1">
            <span className="block font-bold">Plano da semana</span>
            <span className="block text-xs text-muted-foreground">{planned} dias de treino</span>
          </span>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>

        {weights.isLoading ? (
          <Skeleton className="h-56 rounded-3xl" />
        ) : (
          <WeightCard
            data={weights.data ?? []}
            goal={profile.data?.goal_weight ? Number(profile.data.goal_weight) : null}
            saving={logWeight.isPending}
            onLog={(weight, date) => logWeight.mutateAsync({ weight, date })}
          />
        )}

        <Link to="/instrutor" className="flex items-center gap-3 rounded-3xl bg-card p-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <MessageCircle className="h-6 w-6" />
          </span>
          <span className="flex-1">
            <span className="block font-bold">Falar com o instrutor</span>
            <span className="block text-xs text-muted-foreground">Dúvidas, ajuste de ficha ou dor</span>
          </span>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>

        {(role === "professor" || role === "admin") && (
          <div className="flex flex-wrap gap-2">
            <Link to="/professor" className="flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-2 text-xs font-semibold text-secondary-foreground">
              <Users className="h-3.5 w-3.5" /> Área do Professor
            </Link>
            {role === "admin" && (
              <Link to="/admin" className="flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-2 text-xs font-semibold text-secondary-foreground">
                <ShieldCheck className="h-3.5 w-3.5" /> Painel Admin
              </Link>
            )}
          </div>
        )}

        <Link to="/progresso" className="flex items-center gap-4 rounded-3xl bg-card p-5">
          <Flame className={cn("h-9 w-9", streak > 0 ? "text-primary" : "text-muted-foreground")} />
          <span className="flex-1">
            <span className="block text-xl font-extrabold leading-snug">
              {streak} {streak === 1 ? "semana" : "semanas"} seguidas
            </span>
            <span className="block text-sm text-muted-foreground">
              {thisWeek}
              {planned ? ` / ${planned}` : ""} nesta semana · {workouts.data?.length ?? 0} treinos no total
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>
          </div>
        </div>
      </div>
    </MobileShell>
  );
}
