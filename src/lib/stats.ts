import type { LoggedSet, WorkoutRow } from "./types";

/** 1RM estimado (fórmula de Epley). Uma repetição = o próprio peso. */
export function epley1RM(weight: number, reps: number): number {
  if (!weight || !reps || reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/** Arredonda para o degrau de carga mais próximo (ex.: 2,5 kg). */
export function snap(value: number, step = 2.5): number {
  return Math.round(value / step) * step;
}

/**
 * Progressão linear: se todas as séries da última vez bateram as repetições-alvo,
 * sobe `increment`; senão repete a carga. Reps perdidas nunca aumentam a carga.
 */
export function suggestWeight(last: LoggedSet[] | undefined, targetReps: number, increment = 2.5) {
  const done = (last ?? []).filter((s) => s.done && s.weight > 0);
  if (!done.length) return { weight: 0, progressed: false };
  const top = Math.max(...done.map((s) => s.weight));
  const allHit = done.every((s) => s.reps >= targetReps);
  return allHit ? { weight: snap(top + increment), progressed: true } : { weight: top, progressed: false };
}

/** Anilhas por lado para uma carga total numa barra. */
export function perSide(total: number, bar: number): number {
  return Math.max(0, Math.round(((total - bar) / 2) * 100) / 100);
}

export function setVolume(sets: LoggedSet[]): number {
  return sets.reduce((acc, s) => (s.done ? acc + s.weight * s.reps : acc), 0);
}

/** Melhor 1RM estimado de um exercício em todo o histórico (exceto um treino, se informado). */
export function bestE1RM(workouts: WorkoutRow[], exerciseId: string, excludeId?: string): number {
  let best = 0;
  for (const w of workouts) {
    if (w.id === excludeId) continue;
    for (const ex of w.exercises ?? []) {
      if (ex.exerciseId !== exerciseId) continue;
      for (const s of ex.sets) if (s.done) best = Math.max(best, epley1RM(s.weight, s.reps));
    }
  }
  return best;
}

/** Segunda-feira 00:00 da semana de `d` (semana começa na segunda). */
export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

/**
 * Semanas seguidas com pelo menos um treino. A semana atual conta se já tem treino;
 * se ainda não tem, a sequência continua viva a partir da semana passada.
 */
export function weekStreak(dates: Date[], now = new Date()): number {
  const weeks = new Set(dates.map((d) => weekStart(d).getTime()));
  let cursor = weekStart(now);
  if (!weeks.has(cursor.getTime())) cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 7);
  let streak = 0;
  while (weeks.has(cursor.getTime())) {
    streak++;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 7);
  }
  return streak;
}

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export const fmtKg = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
