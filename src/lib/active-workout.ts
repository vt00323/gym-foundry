import { useSyncExternalStore } from "react";
import type { LoggedExercise } from "./types";

/** Treino em andamento: fica no aparelho até ser concluído (funciona sem internet). */
export interface ActiveWorkout {
  routineId: string | null;
  name: string;
  startedAt: string;
  exercises: LoggedExercise[];
  restEndsAt: number | null;
  restTotal: number;
}

const KEY = "oppsevo-active-workout";
const listeners = new Set<() => void>();
let cache: ActiveWorkout | null | undefined;

function read(): ActiveWorkout | null {
  if (cache !== undefined) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as ActiveWorkout) : null;
    if (cache) cache = {
      ...cache,
      exercises: cache.exercises.map((e) => ({
        ...e, id: e.id ?? crypto.randomUUID(),
        sets: e.sets.map((s) => ({ ...s, id: s.id ?? crypto.randomUUID() })),
      })),
    };
  } catch {
    cache = null;
  }
  return cache;
}

export function setActive(next: ActiveWorkout | null) {
  cache = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage indisponível */
  }
  listeners.forEach((l) => l());
}

export function updateActive(fn: (w: ActiveWorkout) => ActiveWorkout) {
  const cur = read();
  if (cur) setActive(fn(cur));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useActiveWorkout() {
  return useSyncExternalStore(subscribe, read, () => null);
}
