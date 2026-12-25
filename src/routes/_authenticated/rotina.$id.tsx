import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ExerciseBadge, ExercisePicker } from "@/components/gym/ExerciseBits";
import { MobileShell } from "@/components/gym/MobileShell";
import { PillButton } from "@/components/gym/PillButton";
import { Stepper } from "@/components/gym/Stepper";
import { EmptyState, ErrorState } from "@/components/gym/StateViews";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthUser } from "@/hooks/use-auth-user";
import { cap, exercisesQuery, label, TARGETS, toIndex } from "@/lib/exercises";
import { profileQuery, routinesQuery, useSaveRoutine } from "@/lib/queries";
import type { RoutineExercise } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/rotina/$id")({
  head: () => ({
    meta: [
      { title: "Editar rotina | GYM FOUNDRY" },
      { name: "description", content: "Escolha exercícios, séries, repetições e descanso da rotina." },
      { property: "og:title", content: "Editar rotina | GYM FOUNDRY" },
      { property: "og:description", content: "Escolha exercícios, séries, repetições e descanso da rotina." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RoutineEditor,
});

function RoutineEditor() {
  const { id } = Route.useParams();
  const user = useAuthUser();
  const navigate = useNavigate();
  const routines = useQuery(routinesQuery(user.id));
  const profile = useQuery(profileQuery(user.id));
  const ex = useQuery(exercisesQuery());
  const idx = toIndex(ex.data);
  const save = useSaveRoutine(user.id);
  const routine = routines.data?.find((r) => r.id === id);

  const [name, setName] = useState("");
  const [items, setItems] = useState<(RoutineExercise & { key: string })[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (routine && !loaded) {
      setName(routine.name);
      setItems(routine.exercises.map((e) => ({ ...e, key: crypto.randomUUID() })));
      setLoaded(true);
    }
  }, [routine, loaded]);

  const patch = (i: number, p: Partial<RoutineExercise>) => setItems((list) => list.map((e, j) => (j === i ? { ...e, ...p } : e)));
  const move = (i: number, d: -1 | 1) =>
    setItems((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const onSave = async () => {
    if (!name.trim()) return toast.error("Dê um nome à rotina");
    await save.mutateAsync({ id, name: name.trim(), exercises: items.map(({ key, ...r }) => r) });
    toast.success("Rotina salva!");
    navigate({ to: "/plano" });
  };

  if (routines.isError)
    return <MobileShell><ErrorState message="Não foi possível carregar a rotina." onRetry={() => routines.refetch()} /></MobileShell>;

  if (routines.isSuccess && !routine)
    return (
      <MobileShell>
        <EmptyState title="Rotina não encontrada" action={<PillButton size="md" onClick={() => navigate({ to: "/plano" })}>Voltar ao plano</PillButton>} />
      </MobileShell>
    );

  return (
    <MobileShell className="pb-32">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)] backdrop-blur">
        <button
          type="button"
          onClick={() => navigate({ to: "/plano" })}
          aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-card"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Nome da rotina"
          placeholder="Nome da rotina"
          maxLength={80}
          className="min-w-0 flex-1 bg-transparent text-xl font-extrabold outline-none placeholder:text-muted-foreground"
        />
      </header>

      <div className="mx-auto max-w-3xl space-y-3 px-4 pt-4">
        {!loaded ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)
        ) : items.length === 0 ? (
          <EmptyState title="Rotina vazia" message="Adicione os exercícios que você vai fazer." />
        ) : (
          items.map((it, i) => {
            const e = idx.get(it.exerciseId);
            return (
              <div key={it.key} className="rounded-2xl bg-card p-3">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex">
                  <ExerciseBadge exercise={e} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{e ? cap(e.n) : "Carregando…"}</p>
                    {e && <p className="text-xs text-muted-foreground">{label(TARGETS, e.tg)}</p>}
                  </div>
                  <div className="col-span-2 flex items-center justify-end sm:ml-auto">
                    <IconBtn label="Subir" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label="Descer" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                      <ArrowDown className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label="Remover" onClick={() => setItems((l) => l.filter((_, j) => j !== i))}>
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Labeled text="Séries">
                    <Stepper label="séries" value={it.sets} min={1} max={12} onChange={(v) => patch(i, { sets: v })} />
                  </Labeled>
                  <Labeled text="Reps">
                    <Stepper label="repetições" value={it.reps} min={1} max={100} onChange={(v) => patch(i, { reps: v })} />
                  </Labeled>
                  <Labeled text="Descanso">
                    <Stepper label="descanso" value={it.rest} step={15} min={0} max={900} suffix="s" onChange={(v) => patch(i, { rest: v })} />
                  </Labeled>
                </div>
              </div>
            );
          })
        )}
        <PillButton variant="outline" className="w-full border-dashed" onClick={() => setPickerOpen(true)}>
          <Plus className="h-4 w-4" /> Adicionar exercício
        </PillButton>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t border-border bg-background/95 px-4 pb-[calc(env(safe-area-inset-bottom)+14px)] pt-3 backdrop-blur min-[900px]:static min-[900px]:mx-auto min-[900px]:max-w-3xl min-[900px]:border-0 min-[900px]:bg-transparent min-[900px]:px-8 min-[900px]:pb-10 min-[900px]:pt-4 min-[900px]:backdrop-blur-none">
        <PillButton className="w-full" onClick={onSave} loading={save.isPending} disabled={!loaded}>
          Salvar rotina
        </PillButton>
      </div>

      <ExercisePicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPick={(ids) =>
          setItems((l) => [...l, ...ids.map((exerciseId) => ({ key: crypto.randomUUID(), exerciseId, sets: 3, reps: 10, rest: profile.data?.default_rest ?? 90 }))])
        }
      />
    </MobileShell>
  );
}

function IconBtn({ label: l, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={l}
      onClick={onClick}
      disabled={disabled}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Labeled({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}
