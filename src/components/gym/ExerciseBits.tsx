import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Plus, Search, X } from "lucide-react";
import { BottomSheet } from "./BottomSheet";
import { PillButton } from "./PillButton";
import { BODY_PARTS, EQUIPMENT, TARGETS, cap, exerciseMediaQuery, exercisesQuery, label, type Exercise } from "@/lib/exercises";
import { cn } from "@/lib/utils";

const BP_SHORT: Record<string, string> = {
  chest: "PE",
  back: "CO",
  shoulders: "OM",
  "upper arms": "BR",
  "lower arms": "AN",
  "upper legs": "PN",
  "lower legs": "PA",
  waist: "AB",
  cardio: "CA",
  neck: "PC",
};

/** Ícone do exercício: sigla da parte do corpo num quadrado laranja. */
export function useExerciseGif(id?: string) {
  const { data } = useQuery(exerciseMediaQuery());
  return id ? data?.[id] : undefined;
}

export function ExerciseBadge({ exercise, className }: { exercise?: Exercise; className?: string }) {
  const gif = useExerciseGif(exercise?.id);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (gif && gif !== failedUrl)
    return (
      <img
        src={gif}
        alt=""
        loading="lazy"
        onError={() => setFailedUrl(gif)}
        className={cn("h-11 w-11 shrink-0 rounded-xl bg-media-surface object-contain ring-1 ring-border", className)}
      />
    );
  return (
    <span
      className={cn(
        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-xs font-extrabold tracking-wide text-primary",
        className,
      )}
      aria-hidden
    >
      {exercise ? BP_SHORT[exercise.bp] ?? "EX" : "…"}
    </span>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
        active ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Busca simples por nome sem acentos. */
export const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function useExerciseFilter(list: Exercise[] | undefined) {
  const [q, setQ] = useState("");
  const [bp, setBp] = useState<string | null>(null);
  const [eq, setEq] = useState<string | null>(null);
  const results = useMemo(() => {
    const nq = norm(q.trim());
    return (list ?? []).filter(
      (e) =>
        (!bp || e.bp === bp) &&
        (!eq || e.eq === eq) &&
        (!nq || norm(e.n).includes(nq) || norm(label(TARGETS, e.tg)).includes(nq)),
    );
  }, [list, q, bp, eq]);
  return { q, setQ, bp, setBp, eq, setEq, results };
}

export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex h-12 items-center gap-3 rounded-xl bg-input px-4 text-muted-foreground ring-1 ring-transparent focus-within:ring-primary">
      <Search className="h-4 w-4" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Buscar exercício ou músculo"
        className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        aria-label="Buscar exercício"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Limpar busca">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function FilterChips({
  bp,
  setBp,
  eq,
  setEq,
}: {
  bp: string | null;
  setBp: (v: string | null) => void;
  eq: string | null;
  setEq: (v: string | null) => void;
}) {
  const topEq = ["barbell", "dumbbell", "cable", "leverage machine", "body weight", "smith machine", "kettlebell", "band"];
  return (
    <div className="space-y-2">
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        <Chip active={!bp} onClick={() => setBp(null)}>
          Todos
        </Chip>
        {Object.entries(BODY_PARTS).map(([k, v]) => (
          <Chip key={k} active={bp === k} onClick={() => setBp(bp === k ? null : k)}>
            {v}
          </Chip>
        ))}
      </div>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {topEq.map((k) => (
          <Chip key={k} active={eq === k} onClick={() => setEq(eq === k ? null : k)}>
            {EQUIPMENT[k]}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export function ExerciseRow({ exercise, right, onClick }: { exercise: Exercise; right?: React.ReactNode; onClick?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-3">
      <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <ExerciseBadge exercise={exercise} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{cap(exercise.n)}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {label(TARGETS, exercise.tg)} · {label(EQUIPMENT, exercise.eq)}
          </span>
        </span>
      </button>
      {right}
    </div>
  );
}

/** Folha para escolher um ou mais exercícios do catálogo. */
export function ExercisePicker({
  open,
  onOpenChange,
  onPick,
  title = "Adicionar exercício",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (ids: string[]) => void;
  title?: string;
}) {
  const { data } = useQuery(exercisesQuery());
  const f = useExerciseFilter(data);
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => {
        if (!o) setPicked([]);
        onOpenChange(o);
      }}
      title={title}
      footer={
        <PillButton
          className="w-full"
          disabled={!picked.length}
          onClick={() => {
            onPick(picked);
            setPicked([]);
            onOpenChange(false);
          }}
        >
          <Plus className="h-4 w-4" /> Adicionar {picked.length ? `(${picked.length})` : ""}
        </PillButton>
      }
    >
      <div className="space-y-3 px-5 pb-4">
        <SearchBox value={f.q} onChange={f.setQ} />
        <FilterChips bp={f.bp} setBp={f.setBp} eq={f.eq} setEq={f.setEq} />
        <p className="text-xs text-muted-foreground">{f.results.length} exercícios</p>
        <ul className="space-y-2">
          {f.results.slice(0, 80).map((e) => {
            const on = picked.includes(e.id);
            return (
              <li key={e.id}>
                <ExerciseRow
                  exercise={e}
                  onClick={() => toggle(e.id)}
                  right={
                    <button
                      type="button"
                      onClick={() => toggle(e.id)}
                      aria-label={on ? "Remover da seleção" : "Selecionar"}
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors",
                        on ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent",
                      )}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  }
                />
              </li>
            );
          })}
        </ul>
        {f.results.length > 80 && <p className="text-center text-xs text-muted-foreground">Refine a busca para ver mais</p>}
      </div>
    </BottomSheet>
  );
}

export function ExerciseDetailSheet({ exercise, onOpenChange }: { exercise: Exercise | null; onOpenChange: (o: boolean) => void }) {
  const gif = useExerciseGif(exercise?.id);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <BottomSheet open={!!exercise} onOpenChange={onOpenChange} title={exercise ? cap(exercise.n) : ""}>
      {exercise && (
        <div className="space-y-5 px-5 pb-10">
          {gif && gif !== failedUrl && (
            <img src={gif} onError={() => setFailedUrl(gif)} alt={`Demonstração: ${exercise.n}`} className="mx-auto aspect-square w-full max-w-xs rounded-2xl bg-media-surface object-contain" />
          )}
          <div className="flex flex-wrap gap-2">
            {[label(BODY_PARTS, exercise.bp), label(TARGETS, exercise.tg), label(EQUIPMENT, exercise.eq)].map((t) => (
              <span key={t} className="rounded-lg bg-secondary px-3 py-1 text-xs font-semibold">
                {t}
              </span>
            ))}
          </div>
          {exercise.sm.length > 0 && (
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">Secundários:</strong> {exercise.sm.map((s) => label(TARGETS, s)).join(", ")}
            </p>
          )}
          <div>
            <h3 className="text-sm font-bold">Como fazer</h3>
            <ol className="mt-3 space-y-3">
              {exercise.i.map((step, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
