/** Exercício planejado dentro de uma rotina. */
export interface RoutineExercise {
  exerciseId: string;
  sets: number;
  reps: number;
  /** descanso em segundos */
  rest: number;
}

export interface LoggedSet {
  id?: string;
  weight: number;
  reps: number;
  done: boolean;
  pr?: boolean;
}

export interface LoggedExercise {
  id?: string;
  exerciseId: string;
  rest: number;
  targetReps: number;
  sets: LoggedSet[];
}

export interface WorkoutRow {
  id: string;
  user_id: string;
  routine_id: string | null;
  name: string;
  started_at: string;
  duration_sec: number;
  exercises: LoggedExercise[];
  total_volume: number;
  total_sets: number;
  notes: string | null;
}

export interface RoutineRow {
  id: string;
  user_id: string;
  name: string;
  exercises: RoutineExercise[];
  position: number;
}

export interface PlanDayRow {
  user_id: string;
  weekday: number;
  routine_id: string;
}

export interface BodyWeightRow {
  id: string;
  measured_on: string;
  weight: number;
}

export interface ProfileRow {
  id: string;
  display_name: string | null;
  goal_weight: number | null;
  unit: string;
  default_rest: number;
}
