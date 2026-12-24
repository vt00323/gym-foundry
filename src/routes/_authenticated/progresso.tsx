import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ChevronRight, Clock, Dumbbell, Trash2, Trophy } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BottomSheet } from "@/components/gym/BottomSheet";
import { ExerciseBadge } from "@/components/gym/ExerciseBits";
import { MobileShell, PageHeader } from "@/components/gym/MobileShell";
import { PillButton } from "@/components/gym/PillButton";
import { EmptyState, ErrorState } from "@/components/gym/StateViews";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks/use-auth-user";
import { BODY_PARTS, cap, exercisesQuery, label, toIndex } from "@/lib/exercises";
import { useDeleteWorkout, workoutsQuery } from "@/lib/queries";
import { dayKey, epley1RM, fmtKg, formatDuration, weekStart } from "@/lib/stats";
import type { WorkoutRow } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/progresso")({
  head: () => ({
    meta: [
      { title: "Progresso | GYM FOUNDRY" },
      { name: "description", content: "Recordes, 1RM estimado, volume por músculo e histórico de treinos." },
      { property: "og:title", content: "Progresso | GYM FOUNDRY" },
      { property: "og:description", content: "Recordes, 1RM estimado, volume por músculo e histórico de treinos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProgressPage,
});

type Tab = "resumo" | "recordes" | "historico";

function ProgressPage() {
  const user = useAuthUser();
  const workouts = useQuery(workoutsQuery(user.id));
  const ex = useQuery(exercisesQuery());
  const idx = useMemo(() => toIndex(ex.data), [ex.data]);
  const [tab, setTab] = useState<Tab>("resumo");
  const list = workouts.data ?? [];

  return (
    <MobileShell withNav>
      <PageHeader title="Progresso" subtitle={`${list.length} treinos registrados`}>
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-header-control p-1">
          {(
            [
              ["resumo", "Resumo"],
              ["recordes", "Recordes"],
              ["historico", "Histórico"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={cn(
                "h-9 rounded-lg text-sm font-bold transition-colors",
                tab === k ? "bg-primary text-primary-foreground" : "text-header-foreground/70",
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="px-5 pt-5 lg:px-0">
        {workouts.isError ? (
          <ErrorState message={workouts.error.message} onRetry={() => workouts.refetch()} />
        ) : workouts.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-40 rounded-3xl" />
            <Skeleton className="h-40 rounded-3xl" />
          </div>
        ) : !list.length ? (
          <EmptyState title="Nenhum treino ainda" message="Conclua seu primeiro treino para ver sua evolução aqui." />
        ) : tab === "resumo" ? (
          <Summary list={list} idx={idx} />
        ) : tab === "recordes" ? (
          <Records list={list} idx={idx} />
        ) : (
          <History list={list} idx={idx} />
        )}
      </div>
    </MobileShell>
  );
}

function Summary({ list, idx }: { list: WorkoutRow[]; idx: ReturnType<typeof toIndex> }) {
  const totalVolume = list.reduce((a, w) => a + w.total_volume, 0);
  const totalTime = list.reduce((a, w) => a + w.duration_sec, 0);
  const days = new Set(list.map((w) => dayKey(new Date(w.started_at))));

  // Mapa de atividade: últimas 20 semanas (colunas), segunda a domingo (linhas).
  const weeks = 20;
  const start = weekStart(new Date());
  start.setDate(start.getDate() - (weeks - 1) * 7);
  const today = dayKey(new Date());

  // Séries por parte do corpo nos últimos 30 dias.
  const since = Date.now() - 30 * 86400000;
  const perPart = new Map<string, number>();
  for (const w of list) {
    if (new Date(w.started_at).getTime() < since) continue;
    for (const e of w.exercises) {
      const bp = idx.get(e.exerciseId)?.bp ?? "outros";
      perPart.set(bp, (perPart.get(bp) ?? 0) + e.sets.filter((s) => s.done).length);
    }
  }
  const parts = [...perPart.entries()].sort((a, b) => b[1] - a[1]);
  const maxPart = Math.max(1, ...parts.map((p) => p[1]));

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
      <div className="grid grid-cols-3 gap-2 lg:col-span-2">
        <Stat label="Treinos" value={String(list.length)} />
        <Stat label="Volume" value={`${fmtKg(Math.round(totalVolume / 100) / 10)} t`} />
        <Stat label="Tempo" value={`${Math.round(totalTime / 3600)} h`} />
      </div>

      <section className="rounded-3xl bg-card p-5">
        <h2 className="text-sm font-semibold text-muted-foreground">Atividade · 20 semanas</h2>
        <div className="no-scrollbar mt-3 overflow-x-auto">
          <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
            {Array.from({ length: weeks * 7 }, (_, i) => {
              const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
              const k = dayKey(d);
              const future = k > today;
              return (
                <span
                  key={k}
                  title={d.toLocaleDateString("pt-BR")}
                  className={cn("h-3.5 w-3.5 rounded-[4px]", future ? "bg-transparent" : days.has(k) ? "bg-primary" : "bg-secondary")}
                />
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-card p-5">
        <h2 className="text-sm font-semibold text-muted-foreground">Séries por músculo · 30 dias</h2>
        {parts.length ? (
          <ul className="mt-3 space-y-2.5">
            {parts.map(([bp, n]) => (
              <li key={bp} className="grid grid-cols-[90px_1fr_32px] items-center gap-2 text-sm">
                <span className="truncate font-semibold">{label(BODY_PARTS, bp)}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-secondary">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${(n / maxPart) * 100}%` }} />
                </span>
                <span className="tabular text-right text-xs text-muted-foreground">{n}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nenhum treino nos últimos 30 dias.</p>
        )}
      </section>
    </div>
  );
}

function Stat({ label: l, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card p-3 text-center">
      <p className="tabular text-xl font-extrabold">{value}</p>
      <p className="text-[11px] font-semibold text-muted-foreground">{l}</p>
    </div>
  );
}

interface RecordInfo {
  exerciseId: string;
  best: number;
  bestSet: { weight: number; reps: number };
  points: { d: string; e: number }[];
}

function Records({ list, idx }: { list: WorkoutRow[]; idx: ReturnType<typeof toIndex> }) {
  const [open, setOpen] = useState<RecordInfo | null>(null);
  const records = useMemo(() => {
    const map = new Map<string, RecordInfo>();
    for (const w of [...list].reverse()) {
      for (const e of w.exercises) {
        const top = Math.max(0, ...e.sets.filter((s) => s.done).map((s) => epley1RM(s.weight, s.reps)));
        if (!top) continue;
        const r = map.get(e.exerciseId) ?? { exerciseId: e.exerciseId, best: 0, bestSet: { weight: 0, reps: 0 }, points: [] };
        r.points.push({ d: w.started_at, e: top });
        for (const s of e.sets)
          if (s.done && epley1RM(s.weight, s.reps) > r.best) {
            r.best = epley1RM(s.weight, s.reps);
            r.bestSet = { weight: s.weight, reps: s.reps };
          }
        map.set(e.exerciseId, r);
      }
    }
    return [...map.values()].sort((a, b) => b.best - a.best);
  }, [list]);

  if (!records.length) return <EmptyState title="Sem recordes ainda" message="Registre séries com carga para ver seu 1RM estimado." />;

  return (
    <>
      <ul className="space-y-2 lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0 lg:items-start">
        {records.map((r) => {
          const e = idx.get(r.exerciseId);
          return (
            <li key={r.exerciseId}>
              <button type="button" onClick={() => setOpen(r)} className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left">
                <ExerciseBadge exercise={e} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{e ? cap(e.n) : r.exerciseId}</span>
                  <span className="block text-xs text-muted-foreground">
                    Melhor série {fmtKg(r.bestSet.weight)} kg × {r.bestSet.reps}
                  </span>
                </span>
                <span className="text-right">
                  <span className="tabular block font-extrabold text-primary">{fmtKg(r.best)}</span>
                  <span className="block text-[10px] font-semibold text-muted-foreground">1RM est.</span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </li>
          );
        })}
      </ul>
      <BottomSheet
        open={!!open}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open ? cap(idx.get(open.exerciseId)?.n ?? "") : ""}
        description="1RM estimado por treino (Epley)"
      >
        {open && (
          <div className="px-3 pb-10">
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={open.points} margin={{ top: 10, right: 16, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="d"
                    tickFormatter={(d: string) => new Date(d).toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} axisLine={false} tickLine={false} domain={["dataMin - 5", "dataMax + 5"]} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }}
                    labelFormatter={(d: string) => new Date(d).toLocaleDateString("pt-BR")}
                    formatter={(v: number) => [`${fmtKg(v)} kg`, "1RM est."]}
                  />
                  <Line type="monotone" dataKey="e" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3, fill: "var(--primary)" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 flex items-center justify-center gap-2 text-sm font-semibold">
              <Trophy className="h-4 w-4 text-highlight" /> Recorde: {fmtKg(open.best)} kg
            </p>
          </div>
        )}
      </BottomSheet>
    </>
  );
}

function History({ list, idx }: { list: WorkoutRow[]; idx: ReturnType<typeof toIndex> }) {
  const del = useDeleteWorkout();
  const [open, setOpen] = useState<WorkoutRow | null>(null);
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0 lg:items-start">
        {list.map((w) => (
          <li key={w.id}>
            <button type="button" onClick={() => setOpen(w)} className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 text-left">
              <span className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-primary-soft text-primary">
                <span className="text-base font-extrabold leading-none">{new Date(w.started_at).getDate()}</span>
                <span className="text-[10px] font-bold uppercase">{new Date(w.started_at).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{w.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {w.exercises.length} exerc. · {w.total_sets} séries · {fmtKg(w.total_volume)} kg
                </span>
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
      <BottomSheet
        open={!!open}
        onOpenChange={(o) => {
          if (!o) {
            setOpen(null);
            setConfirm(false);
          }
        }}
        title={open?.name ?? ""}
        description={open ? new Date(open.started_at).toLocaleString("pt-BR", { dateStyle: "full", timeStyle: "short" }) : ""}
        footer={
          open &&
          (confirm ? (
            <div className="grid grid-cols-2 gap-3">
              <PillButton variant="outline" size="md" onClick={() => setConfirm(false)}>
                Cancelar
              </PillButton>
              <PillButton
                size="md"
                className="bg-destructive text-destructive-foreground"
                loading={del.isPending}
                onClick={async () => {
                  await del.mutateAsync(open.id);
                  setOpen(null);
                  setConfirm(false);
                }}
              >
                Excluir
              </PillButton>
            </div>
          ) : (
            <PillButton variant="outline" size="md" className="w-full" onClick={() => setConfirm(true)}>
              <Trash2 className="h-4 w-4" /> Excluir treino
            </PillButton>
          ))
        }
      >
        {open && (
          <div className="space-y-3 px-5 pb-6">
            <div className="flex gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> {formatDuration(open.duration_sec)}
              </span>
              <span className="flex items-center gap-1.5">
                <Dumbbell className="h-4 w-4" /> {fmtKg(open.total_volume)} kg
              </span>
            </div>
            {open.exercises.map((e, i) => (
              <div key={i} className="rounded-2xl bg-background p-3">
                <p className="text-sm font-bold">{cap(idx.get(e.exerciseId)?.n ?? e.exerciseId)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {e.sets.map((s) => `${s.weight ? `${fmtKg(s.weight)}×` : ""}${s.reps}${s.pr ? " 🏆" : ""}`).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        )}
      </BottomSheet>
    </>
  );
}
