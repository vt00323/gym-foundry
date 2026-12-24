import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronRight, Moon, Plus, Sparkles, Trash2 } from "lucide-react";
import { BottomSheet } from "@/components/gym/BottomSheet";
import { MobileShell, PageHeader } from "@/components/gym/MobileShell";
import { PillButton } from "@/components/gym/PillButton";
import { EmptyState, ErrorState } from "@/components/gym/StateViews";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks/use-auth-user";
import {
  planQuery,
  profileQuery,
  routinesQuery,
  useDeleteRoutine,
  useLoadStarter,
  useSaveRoutine,
  useSetPlanDay,
} from "@/lib/queries";
import { STARTER_PLANS, WEEKDAYS, WEEK_ORDER } from "@/lib/starter";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/plano")({
  head: () => ({
    meta: [
      { title: "Plano semanal | GYM FOUNDRY" },
      { name: "description", content: "Monte sua semana de treinos e suas rotinas." },
      { property: "og:title", content: "Plano semanal | GYM FOUNDRY" },
      { property: "og:description", content: "Monte sua semana de treinos e suas rotinas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlanPage,
});

function PlanPage() {
  const user = useAuthUser();
  const navigate = useNavigate();
  const routines = useQuery(routinesQuery(user.id));
  const plan = useQuery(planQuery(user.id));
  const profile = useQuery(profileQuery(user.id));
  const setDay = useSetPlanDay(user.id);
  const loadStarter = useLoadStarter(user.id);
  const saveRoutine = useSaveRoutine(user.id);
  const delRoutine = useDeleteRoutine();
  const [dayOpen, setDayOpen] = useState<number | null>(null);
  const [startersOpen, setStartersOpen] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const byId = new Map((routines.data ?? []).map((r) => [r.id, r]));
  const byDay = new Map((plan.data ?? []).map((p) => [p.weekday, p.routine_id]));

  const newRoutine = async () => {
    const id = await saveRoutine.mutateAsync({ name: "Nova rotina", exercises: [], position: routines.data?.length ?? 0 });
    navigate({ to: "/rotina/$id", params: { id } });
  };

  if (routines.isError || plan.isError)
    return (
      <MobileShell withNav>
        <ErrorState message="Não foi possível carregar seu plano." onRetry={() => (routines.refetch(), plan.refetch())} />
      </MobileShell>
    );

  const loading = routines.isLoading || plan.isLoading;

  return (
    <MobileShell withNav>
      <PageHeader
        title="Plano"
        subtitle="Sua semana de treinos"
        right={
          <button
            type="button"
            onClick={() => setStartersOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-header-control px-3 text-xs font-bold text-header-foreground"
          >
            <Sparkles className="h-4 w-4 text-highlight" /> Planos prontos
          </button>
        }
      />

      <section className="px-5 pt-5 lg:px-0">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Semana</h2>
        <ul className="mt-3 space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {loading
            ? Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-15 rounded-2xl" />)
            : WEEK_ORDER.map((d) => {
                const r = byId.get(byDay.get(d) ?? "");
                return (
                  <li key={d}>
                    <button
                      type="button"
                      onClick={() => setDayOpen(d)}
                      className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left active:scale-[0.99]"
                    >
                      <span
                        className={cn(
                          "flex h-10 w-12 items-center justify-center rounded-xl text-xs font-extrabold",
                          r ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
                        )}
                      >
                        {WEEKDAYS[d].slice(0, 3).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-muted-foreground">{WEEKDAYS[d]}</span>
                        <span className={cn("block truncate text-sm font-semibold", !r && "text-muted-foreground")}>
                          {r ? r.name : "Descanso"}
                        </span>
                      </span>
                      {r ? (
                        <span className="text-xs text-muted-foreground">{r.exercises.length} exerc.</span>
                      ) : (
                        <Moon className="h-4 w-4 text-muted-foreground" />
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </li>
                );
              })}
        </ul>
      </section>

      <section className="px-5 pt-7 lg:px-0">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Rotinas</h2>
          <PillButton size="sm" variant="soft" onClick={newRoutine} loading={saveRoutine.isPending}>
            <Plus className="h-3.5 w-3.5" /> Nova
          </PillButton>
        </div>
        {!loading && !routines.data?.length ? (
          <EmptyState
            title="Nenhuma rotina ainda"
            message="Comece com um plano pronto ou crie a sua."
            action={
              <PillButton size="md" onClick={() => setStartersOpen(true)}>
                <Sparkles className="h-4 w-4" /> Ver planos prontos
              </PillButton>
            }
          />
        ) : (
          <ul className="mt-3 space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
            {(routines.data ?? []).map((r) => (
              <li key={r.id} className="flex items-center gap-2 rounded-2xl bg-card p-3">
                <Link to="/rotina/$id" params={{ id: r.id }} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{r.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {r.exercises.length} exercícios · {r.exercises.reduce((a, e) => a + e.sets, 0)} séries
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setToDelete(r.id)}
                  aria-label={`Excluir ${r.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-secondary"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <Link to="/rotina/$id" params={{ id: r.id }} aria-label={`Editar ${r.name}`}>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomSheet
        open={dayOpen !== null}
        onOpenChange={(o) => !o && setDayOpen(null)}
        title={dayOpen !== null ? WEEKDAYS[dayOpen] : ""}
        description="Escolha a rotina deste dia"
      >
        <ul className="space-y-2 px-5 pb-8">
          <li>
            <DayOption
              active={dayOpen !== null && !byDay.get(dayOpen)}
              label="Descanso"
              onClick={() => {
                setDay.mutate({ weekday: dayOpen!, routineId: null });
                setDayOpen(null);
              }}
            />
          </li>
          {(routines.data ?? []).map((r) => (
            <li key={r.id}>
              <DayOption
                active={dayOpen !== null && byDay.get(dayOpen) === r.id}
                label={r.name}
                sub={`${r.exercises.length} exercícios`}
                onClick={() => {
                  setDay.mutate({ weekday: dayOpen!, routineId: r.id });
                  setDayOpen(null);
                }}
              />
            </li>
          ))}
        </ul>
      </BottomSheet>

      <BottomSheet
        open={startersOpen}
        onOpenChange={setStartersOpen}
        title="Planos prontos"
        description="Carrega rotinas editáveis e ocupa os dias da semana."
      >
        <ul className="space-y-2 px-5 pb-8">
          {STARTER_PLANS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={loadStarter.isPending}
                onClick={async () => {
                  await loadStarter.mutateAsync({ planId: p.id, rest: profile.data?.default_rest ?? 90 });
                  setStartersOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background p-4 text-left active:scale-[0.99] disabled:opacity-60"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-sm font-extrabold text-primary">
                  {p.schedule.length}x
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{p.name}</span>
                  <span className="block text-xs text-muted-foreground">{p.description}</span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>

      <BottomSheet open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title="Excluir rotina?" description="Os treinos já feitos continuam no histórico.">
        <div className="grid grid-cols-2 gap-3 px-5 pb-8">
          <PillButton variant="outline" size="md" onClick={() => setToDelete(null)}>
            Cancelar
          </PillButton>
          <PillButton
            size="md"
            className="bg-destructive text-destructive-foreground"
            loading={delRoutine.isPending}
            onClick={async () => {
              await delRoutine.mutateAsync(toDelete!);
              setToDelete(null);
            }}
          >
            Excluir
          </PillButton>
        </div>
      </BottomSheet>
    </MobileShell>
  );
}

function DayOption({ active, label, sub, onClick }: { active: boolean; label: string; sub?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between rounded-2xl border p-4 text-left",
        active ? "border-primary bg-primary-soft" : "border-border bg-background",
      )}
    >
      <span>
        <span className="block font-semibold">{label}</span>
        {sub && <span className="block text-xs text-muted-foreground">{sub}</span>}
      </span>
      {active && <span className="h-3 w-3 rounded-full bg-primary" />}
    </button>
  );
}
