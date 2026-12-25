import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Dumbbell, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ExerciseBadge, ExercisePicker } from "@/components/gym/ExerciseBits";
import { PillButton } from "@/components/gym/PillButton";
import { ManagementConfirm } from "@/components/gym/ManagementConfirm";
import { ManagementCard } from "@/components/gym/ManagementShell";
import { cap, exercisesQuery, toIndex } from "@/lib/exercises";
import { planQuery, routinesQuery, useDeleteRoutine, useLoadStarter, useSaveRoutine, useSetPlanDay } from "@/lib/queries";
import { STARTER_PLANS, WEEKDAYS } from "@/lib/starter";
import type { RoutineExercise, RoutineRow } from "@/lib/types";
export function StudentRoutines({ uid }: { uid: string }) {
  const routines = useQuery(routinesQuery(uid));
  const save = useSaveRoutine(uid);
  const load = useLoadStarter(uid);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const del = useDeleteRoutine();
  const [apply, setApply] = useState<string | null>(null);
  const [remove, setRemove] = useState<RoutineRow | null>(null);
  const chosen = STARTER_PLANS.find(p => p.id === apply);
  if (routines.isLoading) return <p role="status">Carregando fichas…</p>;
  if (routines.isError) return <p>Não foi possível carregar as fichas.</p>;
  if (editing)
    return (
      <Editor
        key={editing}
        routine={routines.data?.find((r) => r.id === editing)}
        saving={save.isPending}
        onCancel={() => setEditing(null)}
        onSave={async (name, exercises) => {
          const cur = routines.data?.find((r) => r.id === editing);
          await save.mutateAsync({ id: cur?.id, name, exercises, position: routines.data?.length ?? 0 });
          toast.success("Ficha salva!");
          setEditing(null);
        }}
      />
    );
  return (
    <div className="space-y-5">
      <PillButton className="w-full" onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Nova rotina</PillButton>
      <section className="space-y-2 rounded-xl border border-border bg-card p-5">
        <h3 className="text-sm font-bold">Planos prontos</h3>
        <p className="text-xs text-muted-foreground">Escolha uma base para organizar a semana. As fichas anteriores são preservadas.</p>
        {STARTER_PLANS.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-lg bg-background p-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{p.name}</span>
              <span className="block text-xs text-muted-foreground">{p.description}</span>
            </span>
            <PillButton size="md" variant="outline" disabled={load.isPending} onClick={() => setApply(p.id)}>Aplicar</PillButton>
          </div>
        ))}
      </section>
      {routines.data?.length === 0 && <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">Este aluno ainda não tem rotinas.</p>}
      {(routines.data ?? []).map((r) => (
        <div key={r.id} className="flex items-center gap-3 rounded-lg bg-card p-4">
          <button type="button" onClick={() => setEditing(r.id)} className="min-w-0 flex-1 text-left">
            <span className="block truncate font-bold">{r.name}</span>
            <span className="text-xs text-muted-foreground">{r.exercises.length} exercícios</span>
          </button>
          <button type="button" aria-label="Excluir rotina" onClick={() => setRemove(r)} className="text-muted-foreground"><Trash2 className="h-5 w-5" /></button>
        </div>
      ))}
      <ManagementConfirm open={!!apply} onClose={() => setApply(null)} title={`Aplicar ${chosen?.name ?? "plano"}?`} description="A programação semanal será substituída. Fichas antigas e treinos registrados serão mantidos; fichas idênticas serão reutilizadas." pending={load.isPending} onConfirm={() => { if(apply) load.mutate({planId:apply,rest:90}, {onSuccess:() => setApply(null)}); }} />
      <ManagementConfirm open={!!remove} onClose={() => setRemove(null)} title="Excluir ficha?" description={`A ficha ${remove?.name ?? ""} será removida da programação. Os treinos registrados continuam no histórico.`} pending={del.isPending} onConfirm={() => { if(remove) del.mutate(remove.id,{onSuccess:() => setRemove(null)}); }} />
    </div>
  );
}

function Editor({ routine, saving, onSave, onCancel }: { routine?: RoutineRow; saving: boolean; onSave: (n: string, e: RoutineExercise[]) => Promise<void>; onCancel: () => void }) {
  const catalog = useQuery(exercisesQuery());
  const idx = useMemo(() => toIndex(catalog.data), [catalog.data]);
  const [name, setName] = useState(routine?.name ?? "");
  const [ex, setEx] = useState<(RoutineExercise & { key: string })[]>(() => (routine?.exercises ?? []).map(e => ({...e,key:crypto.randomUUID()})));
  const [pick, setPick] = useState(false);
  const set = (i: number, patch: Partial<RoutineExercise>) => setEx((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: number) =>
    setEx((l) => {
      const n = [...l];
      const j = i + d;
      if (j < 0 || j >= n.length) return l;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const num = (v: string, min: number) => Math.max(min, Math.floor(Number(v) || min));
  return (
    <div className="space-y-3">
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Nome da rotina (ex.: Treino A – Peito)" aria-label="Nome da rotina" className="h-12 w-full rounded-xl bg-input px-4 text-sm outline-none ring-1 ring-transparent focus:ring-primary" />
      {ex.map((e, i) => (
        <div key={e.key} className="space-y-3 rounded-lg border border-border bg-card p-4">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex">
            <ExerciseBadge exercise={idx.get(e.exerciseId)} />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{cap(idx.get(e.exerciseId)?.n ?? e.exerciseId)}</span>
            <div className="col-span-2 flex justify-end gap-2 sm:ml-auto">
            <button type="button" aria-label="Subir" onClick={() => move(i, -1)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" aria-label="Descer" onClick={() => move(i, 1)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground"><ArrowDown className="h-4 w-4" /></button>
            <button type="button" aria-label="Remover" onClick={() => setEx((l) => l.filter((_, j) => j !== i))} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-muted-foreground">
            {([["Séries", "sets", 1], ["Reps", "reps", 1], ["Descanso (s)", "rest", 0]] as const).map(([l, k, min]) => (
              <label key={k}>
                {l}
                <input type="number" inputMode="numeric" min={min} value={e[k]} onChange={(ev) => set(i, { [k]: num(ev.target.value, min) })} className="mt-1 h-10 w-full min-w-0 rounded-lg bg-input text-center text-sm text-foreground outline-none ring-1 ring-transparent focus:ring-primary" />
              </label>
            ))}
          </div>
        </div>
      ))}
      <PillButton variant="outline" className="w-full" onClick={() => setPick(true)}><Dumbbell className="h-4 w-4" /> Adicionar exercícios</PillButton>
      <div className="flex gap-2">
        <PillButton variant="outline" className="flex-1" onClick={onCancel}>Cancelar</PillButton>
        <PillButton className="flex-1" loading={saving} disabled={!name.trim() || !ex.length} onClick={() => onSave(name.trim(), ex.map(({key, ...exercise}) => exercise))}>Salvar</PillButton>
      </div>
      <ExercisePicker open={pick} onOpenChange={setPick} onPick={(ids) => setEx((l) => [...l, ...ids.map((id) => ({ key: crypto.randomUUID(), exerciseId: id, sets: 3, reps: 10, rest: 90 }))])} />
    </div>
  );
}

export function StudentWeek({ uid }: { uid: string }) {
  const routines = useQuery(routinesQuery(uid));
  const plan = useQuery(planQuery(uid));
  const setDay = useSetPlanDay(uid);
  const byDay = new Map((plan.data ?? []).map((p) => [p.weekday, p.routine_id]));
  return (
    <ul className="space-y-2">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
        <li key={d} className="flex items-center gap-3 rounded-lg bg-card p-3">
          <span className="w-20 text-sm font-bold">{WEEKDAYS[d]}</span>
          <select value={byDay.get(d) ?? ""} onChange={(e) => setDay.mutate({ weekday: d, routineId: e.target.value || null })} aria-label={`Rotina de ${WEEKDAYS[d]}`} className="h-10 min-w-0 flex-1 rounded-lg bg-input px-3 text-sm outline-none">
            <option value="">Descanso</option>
            {(routines.data ?? []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </li>
      ))}
    </ul>
  );
}

