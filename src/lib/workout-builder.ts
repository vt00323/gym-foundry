import type { ActiveWorkout } from "./active-workout";
import { suggestWeight } from "./stats";
import type { LoggedExercise, LoggedSet, RoutineRow, WorkoutRow } from "./types";

/** Séries feitas da última vez neste exercício (histórico vem do mais novo para o mais velho). */
export function lastSetsFor(workouts: WorkoutRow[], exerciseId: string): { sets: LoggedSet[]; date: string } | null {
  for (const w of workouts) {
    const ex = w.exercises?.find((e) => e.exerciseId === exerciseId && e.sets.some((s) => s.done));
    if (ex) return { sets: ex.sets.filter((s) => s.done), date: w.started_at };
  }
  return null;
}

export function buildExercise(
  exerciseId: string,
  sets: number,
  reps: number,
  rest: number,
  history: WorkoutRow[],
): LoggedExercise {
  const last = lastSetsFor(history, exerciseId);
  const { weight } = suggestWeight(last?.sets, reps);
  return {
    id: crypto.randomUUID(),
    exerciseId,
    rest,
    targetReps: reps,
    sets: Array.from({ length: sets }, () => ({ id: crypto.randomUUID(), weight, reps, done: false })),
  };
}

/** Monta o treino do dia: cargas pré-preenchidas com a progressão a partir da última vez. */
export function buildWorkout(routine: RoutineRow | null, history: WorkoutRow[]): ActiveWorkout {
  return {
    routineId: routine?.id ?? null,
    name: routine?.name ?? "Treino livre",
    startedAt: new Date().toISOString(),
    exercises: (routine?.exercises ?? []).map((e) => buildExercise(e.exerciseId, e.sets, e.reps, e.rest, history)),
    restEndsAt: null,
    restTotal: 0,
  };
}
