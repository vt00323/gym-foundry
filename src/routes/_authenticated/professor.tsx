import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, ChevronRight, Dumbbell, Plus, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { ExerciseBadge, ExercisePicker, norm } from "@/components/gym/ExerciseBits";
import { MobileShell } from "@/components/gym/MobileShell";
import { PillButton } from "@/components/gym/PillButton";
import { useAuthUser } from "@/hooks/use-auth-user";
import { cap, exercisesQuery, toIndex } from "@/lib/exercises";
import { bodyWeightsQuery, planQuery, routinesQuery, useDeleteRoutine, useLoadStarter, useSaveRoutine, useSetPlanDay, workoutsQuery } from "@/lib/queries";
import { myRoleQuery, sb } from "@/lib/roles";
import { STARTER_PLANS, WEEKDAYS } from "@/lib/starter";
import type { RoutineExercise, RoutineRow } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/professor")({
  head: () => ({ meta: [{ title: "Área do Professor | GYM FOUNDRY" }, { name: "description", content: "Gerencie alunos, fichas, histórico e chamados." }] }),
  component: TeacherPage,
});

interface Student {
  id: string;
  name: string;
  last: string | null;
}

function daysSince(iso: string | null) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

function TeacherPage() {
  const user = useAuthUser();
  const navigate = useNavigate();
  const role = useQuery(myRoleQuery(user.id));
  const [tab, setTab] = useState<"alunos" | "chamados">("alunos");
  const [sel, setSel] = useState<Student | null>(null);
  const [q, setQ] = useState("");
  const allowed = role.data === "professor" || role.data === "admin";

  const students = useQuery({
    queryKey: ["teacher_students_list", user.id],
    enabled: allowed,
    queryFn: async (): Promise<Student[]> => {
      let query = sb.from("teacher_students").select("student_id");
      if (role.data !== "admin") query = query.eq("teacher_id", user.id);
      const { data: links } = await query;
      const ids = (links ?? []).map((l: { student_id: string }) => l.student_id);
      if (!ids.length) return [];
      const [{ data: profs }, { data: ws }] = await Promise.all([
        sb.from("profiles").select("id, display_name").in("id", ids),
        sb.from("workouts").select("user_id, started_at").in("user_id", ids).order("started_at", { ascending: false }).limit(3000),
      ]);
      const nameOf = new Map((profs ?? []).map((p: { id: string; display_name: string | null }) => [p.id, p.display_name]));
      const last = new Map<string, string>();
      for (const w of ws ?? []) if (!last.has(w.user_id)) last.set(w.user_id, w.started_at);
      return ids.map((id: string) => ({ id, name: (nameOf.get(id) as string | null) || "Aluno sem nome", last: last.get(id) ?? null }));
    },
  });

  const list = useMemo(() => (students.data ?? []).filter((s) => norm(s.name).includes(norm(q.trim()))), [students.data, q]);

  const header = (title: string, back: () => void) => (
    <header className="rounded-b-[32px] bg-gradient-header px-5 pb-6 pt-[calc(env(safe-area-inset-top)+18px)]">
      <button type="button" onClick={back} aria-label="Voltar" className="flex h-10 w-10 items-center justify-center rounded-xl bg-header-control text-header-foreground">
        <ArrowLeft className="h-5 w-5" />
      </button>
      <h1 className="mt-4 text-2xl font-extrabold text-header-foreground">{title}</h1>
    </header>
  );

  if (role.isLoading) return <MobileShell withNav>{header("Área do Professor", () => navigate({ to: "/inicio" }))}</MobileShell>;
  if (!allowed)
    return (
      <MobileShell withNav>
        {header("Área do Professor", () => navigate({ to: "/inicio" }))}
        <p className="p-5 text-center text-sm text-muted-foreground">Esta área é só para professores e administradores.</p>
      </MobileShell>
    );

  if (sel)
    return (
      <MobileShell withNav>
        {header(sel.name, () => setSel(null))}
        <StudentDetail student={sel} />
      </MobileShell>
    );

  return (
    <MobileShell withNav>
      {header("Área do Professor", () => navigate({ to: "/inicio" }))}
      <div className="space-y-4 px-5 pb-8 pt-5">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1">
          {(["alunos", "chamados"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={cn("rounded-xl py-2 text-sm font-bold capitalize", tab === t ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}>
              {t}
            </button>
          ))}
        </div>

        {tab === "alunos" ? (
          <>
            <div className="flex h-12 items-center gap-3 rounded-xl bg-input px-4 text-muted-foreground ring-1 ring-transparent focus-within:ring-primary">
              <Search className="h-4 w-4" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar aluno" aria-label="Buscar aluno" className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
            </div>
            {students.isLoading && <p className="text-center text-sm text-muted-foreground">Carregando…</p>}
            {!students.isLoading && !list.length && (
              <div className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground">
                <Users className="mx-auto mb-2 h-8 w-8" />
                {students.data?.length ? "Nenhum aluno encontrado." : "Você ainda não tem alunos. Peça ao administrador para vincular."}
              </div>
            )}
            <ul className="space-y-2">
              {list.map((s) => {
                const d = daysSince(s.last);
                const alert = d === null || d >= 7;
                return (
                  <li key={s.id}>
                    <button type="button" onClick={() => setSel(s)} className="flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-left">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft font-extrabold text-primary">{s.name.charAt(0).toUpperCase()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{s.name}</span>
                        <span className={cn("block text-xs font-medium", alert ? "text-destructive" : "text-success")}>
                          {d === null ? "Nunca treinou" : d === 0 ? "Treinou hoje" : `Último treino há ${d} ${d === 1 ? "dia" : "dias"}`}
                        </span>
                      </span>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <Inbox />
        )}
      </div>
    </MobileShell>
  );
}

function Inbox() {
  const qc = useQueryClient();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const reqs = useQuery({
    queryKey: ["staff_requests"],
    queryFn: async () => {
      const { data, error } = await sb.from("instructor_requests").select("*").order("created_at", { ascending: false }).limit(100);
      if (error) throw new Error(error.message);
      const ids = [...new Set((data ?? []).map((r: { student_id: string }) => r.student_id))];
      const { data: profs } = ids.length ? await sb.from("profiles").select("id, display_name").in("id", ids) : { data: [] };
      const nameOf = new Map((profs ?? []).map((p: { id: string; display_name: string | null }) => [p.id, p.display_name]));
      return (data ?? []).map((r: Record<string, string>) => ({ ...r, name: (nameOf.get(r.student_id) as string) || "Aluno" }));
    },
  });
  const upd = useMutation({
    mutationFn: async ({ id, reply, status }: { id: string; reply?: string; status: string }) => {
      const patch: Record<string, string> = { status, updated_at: new Date().toISOString() };
      if (reply !== undefined) patch.reply = reply;
      const { error } = await sb.from("instructor_requests").update(patch).eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["staff_requests"] });
      toast.success("Chamado atualizado");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (reqs.isLoading) return <p className="text-center text-sm text-muted-foreground">Carregando…</p>;
  if (!reqs.data?.length) return <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground">Nenhum chamado dos alunos.</p>;
  return (
    <ul className="space-y-3">
      {reqs.data.map((r: Record<string, string>) => (
        <li key={r.id} className="space-y-2 rounded-3xl bg-card p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold">{r.name}</span>
            <span className={cn("font-semibold", r.status === "concluido" ? "text-success" : "text-primary")}>{r.status === "concluido" ? "Concluído" : r.reply ? "Respondido" : "Aberto"} · {r.kind}</span>
          </div>
          <p className="text-sm">{r.message}</p>
          {r.status !== "concluido" && (
            <>
              <textarea value={replies[r.id] ?? r.reply ?? ""} onChange={(e) => setReplies((p) => ({ ...p, [r.id]: e.target.value }))} rows={2} placeholder="Responder ao aluno…" className="w-full rounded-xl bg-input p-3 text-sm outline-none ring-1 ring-transparent focus:ring-primary" />
              <div className="flex gap-2">
                <PillButton size="md" className="flex-1" disabled={!(replies[r.id] ?? "").trim()} onClick={() => upd.mutate({ id: r.id, reply: replies[r.id].trim(), status: "respondido" })}>Responder</PillButton>
                <PillButton size="md" variant="outline" className="flex-1" onClick={() => upd.mutate({ id: r.id, status: "concluido" })}>Concluir</PillButton>
              </div>
            </>
          )}
          {r.status === "concluido" && r.reply && <p className="rounded-xl bg-primary-soft p-3 text-sm text-primary-deep">{r.reply}</p>}
        </li>
      ))}
    </ul>
  );
}

function StudentDetail({ student }: { student: Student }) {
  const [tab, setTab] = useState<"ficha" | "semana" | "historico" | "peso">("ficha");
  const tabs = [["ficha", "Fichas"], ["semana", "Semana"], ["historico", "Histórico"], ["peso", "Peso"]] as const;
  return (
    <div className="space-y-4 px-5 pb-8 pt-5">
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-secondary p-1">
        {tabs.map(([id, l]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={cn("rounded-xl py-2 text-xs font-bold", tab === id ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}>
            {l}
          </button>
        ))}
      </div>
      {tab === "ficha" && <Routines uid={student.id} />}
      {tab === "semana" && <Week uid={student.id} />}
      {tab === "historico" && <History uid={student.id} />}
      {tab === "peso" && <Weight uid={student.id} />}
    </div>
  );
}

function Routines({ uid }: { uid: string }) {
  const routines = useQuery(routinesQuery(uid));
  const save = useSaveRoutine(uid);
  const load = useLoadStarter(uid);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const del = useDeleteRoutine();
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
    <div className="space-y-3">
      <PillButton className="w-full" onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Nova rotina</PillButton>
      <section className="space-y-2 rounded-3xl bg-card p-4">
        <h3 className="text-sm font-bold">Planos prontos</h3>
        <p className="text-xs text-muted-foreground">Aplique um plano completo na ficha deste aluno. Depois você pode editar cada rotina.</p>
        {STARTER_PLANS.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-background p-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{p.name}</span>
              <span className="block text-xs text-muted-foreground">{p.description}</span>
            </span>
            <PillButton size="md" variant="outline" disabled={load.isPending} onClick={() => confirm(`Aplicar "${p.name}" a este aluno? A semana atual dele será substituída.`) && load.mutate({ planId: p.id, rest: 90 })}>Aplicar</PillButton>
          </div>
        ))}
      </section>
      {routines.data?.length === 0 && <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground">Este aluno ainda não tem rotinas.</p>}
      {(routines.data ?? []).map((r) => (
        <div key={r.id} className="flex items-center gap-3 rounded-2xl bg-card p-4">
          <button type="button" onClick={() => setEditing(r.id)} className="min-w-0 flex-1 text-left">
            <span className="block truncate font-bold">{r.name}</span>
            <span className="text-xs text-muted-foreground">{r.exercises.length} exercícios</span>
          </button>
          <button type="button" aria-label="Excluir rotina" onClick={() => confirm(`Excluir "${r.name}"?`) && del.mutate(r.id)} className="text-muted-foreground"><Trash2 className="h-5 w-5" /></button>
        </div>
      ))}
    </div>
  );
}

function Editor({ routine, saving, onSave, onCancel }: { routine?: RoutineRow; saving: boolean; onSave: (n: string, e: RoutineExercise[]) => Promise<void>; onCancel: () => void }) {
  const catalog = useQuery(exercisesQuery());
  const idx = useMemo(() => toIndex(catalog.data), [catalog.data]);
  const [name, setName] = useState(routine?.name ?? "");
  const [ex, setEx] = useState<RoutineExercise[]>(routine?.exercises ?? []);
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
        <div key={`${e.exerciseId}-${i}`} className="space-y-3 rounded-2xl bg-card p-3">
          <div className="flex items-center gap-3">
            <ExerciseBadge exercise={idx.get(e.exerciseId)} />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{cap(idx.get(e.exerciseId)?.n ?? e.exerciseId)}</span>
            <button type="button" aria-label="Subir" onClick={() => move(i, -1)} className="text-muted-foreground"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" aria-label="Descer" onClick={() => move(i, 1)} className="text-muted-foreground"><ArrowDown className="h-4 w-4" /></button>
            <button type="button" aria-label="Remover" onClick={() => setEx((l) => l.filter((_, j) => j !== i))} className="text-destructive"><Trash2 className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-muted-foreground">
            {([["Séries", "sets", 1], ["Reps", "reps", 1], ["Descanso (s)", "rest", 0]] as const).map(([l, k, min]) => (
              <label key={k}>
                {l}
                <input type="number" inputMode="numeric" min={min} value={e[k]} onChange={(ev) => set(i, { [k]: num(ev.target.value, min) })} className="mt-1 h-10 w-full rounded-lg bg-input text-center text-sm text-foreground outline-none ring-1 ring-transparent focus:ring-primary" />
              </label>
            ))}
          </div>
        </div>
      ))}
      <PillButton variant="outline" className="w-full" onClick={() => setPick(true)}><Dumbbell className="h-4 w-4" /> Adicionar exercícios</PillButton>
      <div className="flex gap-2">
        <PillButton variant="outline" className="flex-1" onClick={onCancel}>Cancelar</PillButton>
        <PillButton className="flex-1" loading={saving} disabled={!name.trim() || !ex.length} onClick={() => onSave(name.trim(), ex)}>Salvar</PillButton>
      </div>
      <ExercisePicker open={pick} onOpenChange={setPick} onPick={(ids) => setEx((l) => [...l, ...ids.map((id) => ({ exerciseId: id, sets: 3, reps: 10, rest: 90 }))])} />
    </div>
  );
}

function Week({ uid }: { uid: string }) {
  const routines = useQuery(routinesQuery(uid));
  const plan = useQuery(planQuery(uid));
  const setDay = useSetPlanDay(uid);
  const byDay = new Map((plan.data ?? []).map((p) => [p.weekday, p.routine_id]));
  return (
    <ul className="space-y-2">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
        <li key={d} className="flex items-center gap-3 rounded-2xl bg-card p-3">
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

function History({ uid }: { uid: string }) {
  const ws = useQuery(workoutsQuery(uid));
  if (ws.isLoading) return <p className="text-center text-sm text-muted-foreground">Carregando…</p>;
  if (!ws.data?.length) return <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground">Nenhum treino registrado.</p>;
  return (
    <ul className="space-y-2">
      {ws.data.slice(0, 60).map((w) => (
        <li key={w.id} className="rounded-2xl bg-card p-4">
          <div className="flex justify-between gap-2">
            <span className="truncate font-semibold">{w.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{new Date(w.started_at).toLocaleDateString("pt-BR")}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{Math.round(w.duration_sec / 60)} min · {w.total_sets} séries · {Math.round(w.total_volume)} kg de volume</p>
        </li>
      ))}
    </ul>
  );
}

function Weight({ uid }: { uid: string }) {
  const bw = useQuery(bodyWeightsQuery(uid));
  const [, force] = useState(0);
  useEffect(() => force(1), []);
  const data = bw.data ?? [];
  if (bw.isLoading) return <p className="text-center text-sm text-muted-foreground">Carregando…</p>;
  if (!data.length) return <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground">Nenhum peso registrado.</p>;
  const delta = data[data.length - 1].weight - data[0].weight;
  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-card p-5 text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Peso atual</p>
        <p className="text-3xl font-extrabold">{data[data.length - 1].weight} kg</p>
        <p className={cn("text-sm font-semibold", delta === 0 ? "text-muted-foreground" : "text-primary")}>{delta > 0 ? "+" : ""}{delta.toFixed(1)} kg desde o início</p>
      </div>
      <ul className="space-y-1">
        {[...data].reverse().slice(0, 30).map((r) => (
          <li key={r.id} className="flex justify-between rounded-xl bg-card px-4 py-3 text-sm">
            <span className="text-muted-foreground">{new Date(r.measured_on + "T12:00:00").toLocaleDateString("pt-BR")}</span>
            <span className="font-bold">{r.weight} kg</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
