import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Dumbbell, Minus, Plus, Timer, Trash2, TrendingUp, Trophy, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/gym/BottomSheet";
import { ExerciseBadge, ExercisePicker } from "@/components/gym/ExerciseBits";
import { MobileShell, PageHeader } from "@/components/gym/MobileShell";
import { PillButton } from "@/components/gym/PillButton";
import { ErrorState } from "@/components/gym/StateViews";
import { Stepper } from "@/components/gym/Stepper";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useNow } from "@/hooks/use-now";
import { setActive, updateActive, useActiveWorkout, type ActiveWorkout } from "@/lib/active-workout";
import { BAR_WEIGHT, EQUIPMENT, TARGETS, cap, exercisesQuery, isBodyweight, label, toIndex } from "@/lib/exercises";
import { planQuery, profileQuery, routinesQuery, useSaveWorkout, workoutsQuery } from "@/lib/queries";
import { WEEKDAYS } from "@/lib/starter";
import { bestE1RM, epley1RM, fmtKg, formatDuration, perSide, setVolume, suggestWeight } from "@/lib/stats";
import type { LoggedExercise, WorkoutRow } from "@/lib/types";
import { buildExercise, buildWorkout, lastSetsFor } from "@/lib/workout-builder";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/treino")({
  head: () => ({
    meta: [
      { title: "Treino | GYM FOUNDRY" },
      { name: "description", content: "Treino guiado com cargas da última vez, descanso cronometrado e recordes." },
      { property: "og:title", content: "Treino | GYM FOUNDRY" },
      { property: "og:description", content: "Treino guiado com cargas da última vez, descanso cronometrado e recordes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TrainPage,
});

function TrainPage() {
  const active = useActiveWorkout();
  return active ? <ActiveView workout={active} /> : <StartView />;
}

function StartView() {
  const user = useAuthUser();
  const routines = useQuery(routinesQuery(user.id));
  const plan = useQuery(planQuery(user.id));
  const workouts = useQuery(workoutsQuery(user.id));
  const today = new Date().getDay();
  const todayRoutine = routines.data?.find((r) => r.id === plan.data?.find((p) => p.weekday === today)?.routine_id);
  const ready = routines.isSuccess && workouts.isSuccess;

  if (routines.isError || workouts.isError || plan.isError)
    return <MobileShell withNav><ErrorState message="Não foi possível carregar seus treinos." onRetry={() => { routines.refetch(); workouts.refetch(); plan.refetch(); }} /></MobileShell>;

  const start = (id: string | null) => {
    if (!ready) return;
    const r = id ? routines.data!.find((x) => x.id === id) ?? null : null;
    setActive(buildWorkout(r, workouts.data!));
  };

  return (
    <MobileShell withNav>
      <PageHeader title="Treinar" subtitle={WEEKDAYS[today]}>
        {todayRoutine ? (
          <button
            type="button"
            onClick={() => start(todayRoutine.id)}
            disabled={!ready}
            className="mt-5 flex w-full items-center gap-3 rounded-2xl bg-primary p-4 text-left text-primary-foreground shadow-glow active:scale-[0.99]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-foreground/20">
              <Zap className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold uppercase tracking-wider opacity-80">Treino de hoje</span>
              <span className="block truncate text-lg font-extrabold">{todayRoutine.name}</span>
            </span>
            <span className="rounded-lg bg-primary-foreground/20 px-3 py-1.5 text-sm font-bold">Começar</span>
          </button>
        ) : (
          <p className="mt-4 rounded-2xl bg-header-control p-4 text-sm text-header-foreground/80">
            Hoje é dia de descanso no seu plano. Quer treinar mesmo assim? Escolha abaixo.
          </p>
        )}
      </PageHeader>

      <section className="px-5 pt-6 min-[900px]:px-0">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Suas rotinas</h2>
        <ul className="mt-3 space-y-2 min-[1200px]:grid min-[1200px]:grid-cols-2 min-[900px]:gap-3 min-[900px]:space-y-0">
          {!routines.isSuccess
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)
            : routines.data.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => start(r.id)}
                    disabled={!ready}
                    className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left active:scale-[0.99]"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Dumbbell className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{r.name}</span>
                      <span className="block text-xs text-muted-foreground">{r.exercises.length} exercícios</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
        </ul>
        {routines.isSuccess && !routines.data.length && (
          <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">
            Você ainda não tem rotinas.{" "}
            <Link to="/plano" className="font-bold text-primary">
              Monte seu plano
            </Link>
          </p>
        )}
        <PillButton variant="outline" className="mt-4 w-full" onClick={() => start(null)} disabled={!ready}>
          <Plus className="h-4 w-4" /> Treino livre
        </PillButton>
      </section>
    </MobileShell>
  );
}

function ActiveView({ workout }: { workout: ActiveWorkout }) {
  const user = useAuthUser();
  const navigate = useNavigate();
  const now = useNow(1000);
  const ex = useQuery(exercisesQuery());
  const idx = useMemo(() => toIndex(ex.data), [ex.data]);
  const history = useQuery(workoutsQuery(user.id));
  const profile = useQuery(profileQuery(user.id));
  const saveWorkout = useSaveWorkout(user.id);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const hist = history.data ?? [];

  const elapsed = Math.max(0, Math.floor((now - new Date(workout.startedAt).getTime()) / 1000));
  const allSets = workout.exercises.flatMap((e) => e.sets);
  const doneSets = allSets.filter((s) => s.done).length;
  const volume = workout.exercises.reduce((a, e) => a + setVolume(e.sets), 0);
  const restLeft = workout.restEndsAt ? Math.ceil((workout.restEndsAt - now) / 1000) : 0;

  // Fim do descanso: vibra e avisa uma vez.
  const notified = useRef<number | null>(null);
  useEffect(() => {
    if (workout.restEndsAt && restLeft <= 0 && notified.current !== workout.restEndsAt) {
      notified.current = workout.restEndsAt;
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {
        /* sem vibração */
      }
      toast("Descanso encerrado — próxima série!", { icon: <Timer className="h-4 w-4 text-primary" /> });
      updateActive((w) => ({ ...w, restEndsAt: null }));
    }
  }, [restLeft, workout.restEndsAt]);

  const patchEx = (i: number, fn: (e: LoggedExercise) => LoggedExercise) =>
    updateActive((w) => ({ ...w, exercises: w.exercises.map((e, j) => (j === i ? fn(e) : e)) }));

  const toggleSet = (i: number, s: number) => {
    const exItem = workout.exercises[i];
    const set = exItem.sets[s];
    const nowDone = !set.done;
    let pr = false;
    if (nowDone && set.weight > 0) {
      const best = bestE1RM(hist, exItem.exerciseId);
      const sessionBest = Math.max(0, ...exItem.sets.filter((x, k) => k !== s && x.done).map((x) => epley1RM(x.weight, x.reps)));
      const e1 = epley1RM(set.weight, set.reps);
      if (best > 0 && e1 > best && e1 > sessionBest) {
        pr = true;
        toast.success(`Novo recorde! ${fmtKg(set.weight)} kg × ${set.reps} (1RM est. ${fmtKg(e1)} kg)`, {
          icon: <Trophy className="h-4 w-4 text-highlight" />,
        });
      }
    }
    updateActive((w) => ({
      ...w,
      exercises: w.exercises.map((e, j) =>
        j === i ? { ...e, sets: e.sets.map((x, k) => (k === s ? { ...x, done: nowDone, pr: nowDone && pr } : x)) } : e,
      ),
      restEndsAt: nowDone && exItem.rest > 0 ? Date.now() + exItem.rest * 1000 : w.restEndsAt,
      restTotal: nowDone && exItem.rest > 0 ? exItem.rest : w.restTotal,
    }));
  };

  const finish = async () => {
    const exercises = workout.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
      .filter((e) => e.sets.length);
    if (!exercises.length) {
      toast.error("Conclua pelo menos uma série para salvar.");
      return;
    }
    const row: Omit<WorkoutRow, "id" | "user_id"> = {
      routine_id: workout.routineId,
      name: workout.name,
      started_at: workout.startedAt,
      duration_sec: elapsed,
      exercises,
      total_volume: Math.round(volume * 10) / 10,
      total_sets: exercises.reduce((a, e) => a + e.sets.length, 0),
      notes: null,
    };
    await saveWorkout.mutateAsync(row);
    setActive(null);
    toast.success("Treino salvo! Mandou bem.");
    navigate({ to: "/inicio" });
  };

  return (
    <MobileShell className="pb-36">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] backdrop-blur">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDiscardOpen(true)}
            aria-label="Descartar treino"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-card"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-lg font-extrabold">{workout.name}</p>
            <p className="tabular text-xs text-muted-foreground">
              {formatDuration(elapsed)} · {doneSets}/{allSets.length} séries · {fmtKg(volume)} kg
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFinishOpen(true)}
            aria-label="Concluir treino"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow"
          >
            <Check className="h-5 w-5" strokeWidth={3} />
          </button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${allSets.length ? (doneSets / allSets.length) * 100 : 0}%` }} />
        </div>
      </header>

      <div className="space-y-4 px-4 pt-4 min-[1200px]:grid min-[1200px]:grid-cols-2 min-[900px]:items-start min-[900px]:gap-4 min-[900px]:space-y-0 min-[900px]:px-0">
        {workout.exercises.map((item, i) => (
          <ExerciseCard
            key={item.id ?? `${item.exerciseId}-${i}`}
            index={i}
            total={workout.exercises.length}
            item={item}
            idx={idx}
            history={hist}
            onToggle={(s) => toggleSet(i, s)}
            onPatchSet={(s, p) => patchEx(i, (e) => ({ ...e, sets: e.sets.map((x, k) => (k === s ? { ...x, ...p } : x)) }))}
            onAddSet={() =>
              patchEx(i, (e) => {
                const last = e.sets[e.sets.length - 1];
                return { ...e, sets: [...e.sets, { id: crypto.randomUUID(), weight: last?.weight ?? 0, reps: last?.reps ?? e.targetReps, done: false }] };
              })
            }
            onRemoveSet={() => patchEx(i, (e) => ({ ...e, sets: e.sets.slice(0, -1) }))}
            onRemove={() => updateActive((w) => ({ ...w, exercises: w.exercises.filter((_, j) => j !== i) }))}
          />
        ))}
        <PillButton variant="outline" className="w-full border-dashed min-[1200px]:col-span-2" onClick={() => setPickerOpen(true)}>
          <Plus className="h-4 w-4" /> Adicionar exercício
        </PillButton>
      </div>

      {restLeft > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] min-[900px]:sticky min-[900px]:bottom-6 min-[900px]:mx-0 min-[900px]:max-w-none min-[900px]:px-0 min-[900px]:pb-0">
          <div className="animate-fade-up overflow-hidden rounded-2xl bg-header shadow-float">
            <div className="h-1 bg-primary transition-all" style={{ width: `${(restLeft / Math.max(1, workout.restTotal)) * 100}%` }} />
            <div className="flex items-center gap-2 p-3 sm:gap-3">
              <Timer className="h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-white/60">Descanso</p>
                <p className="tabular text-2xl font-extrabold text-brand-white">{formatDuration(restLeft)}</p>
              </div>
              <button
                type="button"
                onClick={() => updateActive((w) => ({ ...w, restEndsAt: (w.restEndsAt ?? Date.now()) - 15000 }))}
                className="h-10 rounded-xl bg-brand-white/10 px-3 text-sm font-bold text-brand-white"
              >
                −15
              </button>
              <button
                type="button"
                onClick={() => updateActive((w) => ({ ...w, restEndsAt: (w.restEndsAt ?? Date.now()) + 15000, restTotal: w.restTotal + 15 }))}
                className="h-10 rounded-xl bg-brand-white/10 px-3 text-sm font-bold text-brand-white"
              >
                +15
              </button>
              <button
                type="button"
                onClick={() => updateActive((w) => ({ ...w, restEndsAt: null }))}
                className="h-10 rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground"
              >
                Pular
              </button>
            </div>
          </div>
        </div>
      )}

      <ExercisePicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPick={(ids) =>
          updateActive((w) => ({
            ...w,
            exercises: [...w.exercises, ...ids.map((id) => buildExercise(id, 3, 10, profile.data?.default_rest ?? 90, hist))],
          }))
        }
      />

      <BottomSheet open={finishOpen} onOpenChange={setFinishOpen} title="Concluir treino?" description={`${doneSets} séries · ${fmtKg(volume)} kg levantados · ${formatDuration(elapsed)}`}>
        <div className="grid grid-cols-2 gap-3 px-5 pb-8">
          <PillButton variant="outline" size="md" onClick={() => setFinishOpen(false)}>
            Continuar
          </PillButton>
          <PillButton size="md" loading={saveWorkout.isPending} onClick={finish}>
            Salvar treino
          </PillButton>
        </div>
      </BottomSheet>

      <BottomSheet open={discardOpen} onOpenChange={setDiscardOpen} title="Descartar treino?" description="As séries deste treino não serão salvas.">
        <div className="grid grid-cols-2 gap-3 px-5 pb-8">
          <PillButton variant="outline" size="md" onClick={() => setDiscardOpen(false)}>
            Voltar
          </PillButton>
          <PillButton
            size="md"
            className="bg-destructive text-destructive-foreground"
            onClick={() => {
              setActive(null);
              setDiscardOpen(false);
              navigate({ to: "/inicio" });
            }}
          >
            Descartar
          </PillButton>
        </div>
      </BottomSheet>
    </MobileShell>
  );
}

function ExerciseCard({
  index,
  total,
  item,
  idx,
  history,
  onToggle,
  onPatchSet,
  onAddSet,
  onRemoveSet,
  onRemove,
}: {
  index: number;
  total: number;
  item: LoggedExercise;
  idx: ReturnType<typeof toIndex>;
  history: WorkoutRow[];
  onToggle: (s: number) => void;
  onPatchSet: (s: number, p: { weight?: number; reps?: number }) => void;
  onAddSet: () => void;
  onRemoveSet: () => void;
  onRemove: () => void;
}) {
  const e = idx.get(item.exerciseId);
  const bw = isBodyweight(e);
  const last = lastSetsFor(history, item.exerciseId);
  const best = bestE1RM(history, item.exerciseId);
  const sug = suggestWeight(last?.sets, item.targetReps);
  const bar = e ? BAR_WEIGHT[e.eq] : undefined;
  const current = item.sets.find((s) => !s.done) ?? item.sets[item.sets.length - 1];
  const allDone = item.sets.length > 0 && item.sets.every((s) => s.done);

  return (
    <section className={cn("rounded-3xl bg-card p-4 transition-opacity", allDone && "opacity-70")}>
      <p className="text-xs font-semibold text-muted-foreground">
        Exercício {index + 1} / {total}
      </p>
      <div className="mt-2 flex items-start gap-3">
        <ExerciseBadge exercise={e} />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold leading-tight">{e ? cap(e.n) : "Carregando…"}</h2>
          {e && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Tag>{label(TARGETS, e.tg)}</Tag>
              <Tag>{label(EQUIPMENT, e.eq)}</Tag>
              {best > 0 && <Tag>Melhor 1RM: {fmtKg(best)} kg</Tag>}
            </div>
          )}
        </div>
        <button type="button" onClick={onRemove} aria-label="Remover exercício" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 space-y-1 text-xs">
        {last ? (
          <p className="text-muted-foreground">
            Última vez ({new Date(last.date).toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}):{" "}
            {last.sets.map((s) => (bw ? `${s.reps}` : `${fmtKg(s.weight)}×${s.reps}`)).join(", ")}
          </p>
        ) : (
          <p className="text-muted-foreground">Primeira vez neste exercício.</p>
        )}
        {bar && current && current.weight > bar && (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <Dumbbell className="h-3.5 w-3.5" /> Barra {bar} kg · {fmtKg(perSide(current.weight, bar))} kg por lado
          </p>
        )}
        {last && !bw && (
          <p className={cn("flex items-start gap-1.5 font-semibold", sug.progressed ? "text-success" : "text-highlight")}>
            <TrendingUp className="mt-px h-3.5 w-3.5 shrink-0" />
            {sug.progressed
              ? `Progressão linear · bateu todas as reps — +2,5 kg (${fmtKg(sug.weight)} kg)`
              : `Repita ${fmtKg(sug.weight)} kg até bater ${item.targetReps} reps em todas as séries`}
          </p>
        )}
      </div>

      <div className="mt-4 rounded-2xl bg-background/60 p-2">
        <div className={cn("grid items-center gap-1 px-1 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", bw ? "grid-cols-[20px_minmax(0,1fr)_36px]" : "grid-cols-[20px_minmax(0,1fr)_minmax(0,1fr)_36px]")}>
          <span className="text-center">#</span>
          {!bw && <span className="text-center">Peso (kg)</span>}
          <span className="text-center">Reps</span>
          <span />
        </div>
        <ul className="space-y-1.5">
          {item.sets.map((s, k) => (
            <li
              key={s.id ?? k}
              className={cn(
                "grid items-center gap-1 rounded-xl p-1 transition-colors",
                bw ? "grid-cols-[20px_minmax(0,1fr)_36px]" : "grid-cols-[20px_minmax(0,1fr)_minmax(0,1fr)_36px]",
                s.done && "bg-primary-soft",
              )}
            >
              <span className={cn("flex h-6 w-5 items-center justify-center rounded-full text-xs font-bold", s.pr ? "bg-highlight text-brand-black" : "bg-secondary")}>
                {s.pr ? <Trophy className="h-3.5 w-3.5" /> : k + 1}
              </span>
              {!bw && <Stepper label={`peso da série ${k + 1}`} value={s.weight} step={2.5} max={1000} decimals onChange={(v) => onPatchSet(k, { weight: v })} />}
              <Stepper label={`repetições da série ${k + 1}`} value={s.reps} min={0} max={200} onChange={(v) => onPatchSet(k, { reps: v })} />
              <button
                type="button"
                onClick={() => onToggle(k)}
                aria-label={s.done ? `Desmarcar série ${k + 1}` : `Concluir série ${k + 1}`}
                aria-pressed={s.done}
                className={cn(
                  "flex h-11 w-9 items-center justify-center rounded-xl border-2 transition-all active:scale-90",
                  s.done ? "animate-pop border-primary bg-primary text-primary-foreground" : "border-border text-transparent",
                )}
              >
                <Check className="h-5 w-5" strokeWidth={3} />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onAddSet} className="flex h-9 flex-1 items-center justify-center gap-1 rounded-xl text-xs font-bold text-primary hover:bg-primary-soft">
            <Plus className="h-3.5 w-3.5" /> Série
          </button>
          {item.sets.length > 1 && (
            <button type="button" onClick={onRemoveSet} className="flex h-9 flex-1 items-center justify-center gap-1 rounded-xl text-xs font-bold text-muted-foreground hover:bg-secondary">
              <Minus className="h-3.5 w-3.5" /> Remover última
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">Descanso: {item.rest}s</p>
    </section>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-lg bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">{children}</span>;
}
