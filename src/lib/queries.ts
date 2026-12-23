import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type {
  BodyWeightRow,
  LoggedExercise,
  PlanDayRow,
  ProfileRow,
  RoutineExercise,
  RoutineRow,
  WorkoutRow,
} from "./types";
import { STARTER_PLANS, toRoutineExercises } from "./starter";

const fail = (e: { message: string } | null) => {
  if (e) throw new Error(e.message);
};

export const profileQuery = (uid: string) =>
  queryOptions({
    queryKey: ["profile", uid],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
      fail(error);
      return data as ProfileRow | null;
    },
  });

export const routinesQuery = (uid: string) =>
  queryOptions({
    queryKey: ["routines", uid],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("routines")
        .select("*")
        .eq("user_id", uid)
        .order("position")
        .order("created_at");
      fail(error);
      return (data ?? []) as unknown as RoutineRow[];
    },
  });

export const planQuery = (uid: string) =>
  queryOptions({
    queryKey: ["plan", uid],
    queryFn: async () => {
      const { data, error } = await supabase.from("plan_days").select("*").eq("user_id", uid);
      fail(error);
      return (data ?? []) as PlanDayRow[];
    },
  });

export const workoutsQuery = (uid: string) =>
  queryOptions({
    queryKey: ["workouts", uid],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("workouts")
        .select("*")
        .eq("user_id", uid)
        .order("started_at", { ascending: false })
        .limit(1000);
      fail(error);
      return (data ?? []).map((w) => ({
        ...w,
        total_volume: Number(w.total_volume),
        exercises: (w.exercises ?? []) as unknown as LoggedExercise[],
      })) as WorkoutRow[];
    },
  });

export const bodyWeightsQuery = (uid: string) =>
  queryOptions({
    queryKey: ["body_weights", uid],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("body_weights")
        .select("id, measured_on, weight")
        .eq("user_id", uid)
        .order("measured_on");
      fail(error);
      return (data ?? []).map((r) => ({ ...r, weight: Number(r.weight) })) as BodyWeightRow[];
    },
  });

function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: string[]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export function useSaveProfile(uid: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (patch: Partial<Omit<ProfileRow, "id">>) => {
      const { error } = await supabase.from("profiles").upsert({ id: uid, ...patch });
      fail(error);
    },
    onSuccess: () => inv("profile"),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useLogWeight(uid: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async ({ weight, date }: { weight: number; date: string }) => {
      const { error } = await supabase
        .from("body_weights")
        .upsert({ user_id: uid, weight, measured_on: date }, { onConflict: "user_id,measured_on" });
      fail(error);
    },
    onSuccess: () => {
      inv("body_weights");
      toast.success("Peso registrado!");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useSaveRoutine(uid: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (r: { id?: string; name: string; exercises: RoutineExercise[]; position?: number }) => {
      if (r.id) {
        const { error } = await supabase
          .from("routines")
          .update({ name: r.name, exercises: r.exercises as unknown as Json[] })
          .eq("id", r.id);
        fail(error);
        return r.id;
      }
      const { data, error } = await supabase
        .from("routines")
        .insert({ user_id: uid, name: r.name, exercises: r.exercises as unknown as Json[], position: r.position ?? 0 })
        .select("id")
        .single();
      fail(error);
      return data!.id;
    },
    onSuccess: () => inv("routines"),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteRoutine() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("routines").delete().eq("id", id);
      fail(error);
    },
    onSuccess: () => {
      inv("routines", "plan");
      toast.success("Rotina excluída");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useSetPlanDay(uid: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async ({ weekday, routineId }: { weekday: number; routineId: string | null }) => {
      if (!routineId) {
        const { error } = await supabase.from("plan_days").delete().eq("user_id", uid).eq("weekday", weekday);
        fail(error);
        return;
      }
      const { error } = await supabase
        .from("plan_days")
        .upsert({ user_id: uid, weekday, routine_id: routineId }, { onConflict: "user_id,weekday" });
      fail(error);
    },
    onSuccess: () => inv("plan"),
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Carrega um plano pronto: cria as rotinas e ocupa os dias da semana dele. */
export function useLoadStarter(uid: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async ({ planId, rest }: { planId: string; rest: number }) => {
      const plan = STARTER_PLANS.find((p) => p.id === planId);
      if (!plan) throw new Error("Plano não encontrado");
      const { data, error } = await supabase
        .from("routines")
        .insert(
          plan.routines.map(([name, list], i) => ({
            user_id: uid,
            name,
            position: i,
            exercises: toRoutineExercises(list, rest) as unknown as Json[],
          })),
        )
        .select("id, position");
      fail(error);
      const byPos = new Map((data ?? []).map((r) => [r.position, r.id]));
      const { error: delErr } = await supabase.from("plan_days").delete().eq("user_id", uid);
      fail(delErr);
      const { error: e2 } = await supabase.from("plan_days").insert(
        plan.schedule.map(([weekday, idx]) => ({ user_id: uid, weekday, routine_id: byPos.get(idx)! })),
      );
      fail(e2);
      return plan.name;
    },
    onSuccess: (name) => {
      inv("routines", "plan");
      toast.success(`Plano "${name}" carregado!`);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useSaveWorkout(uid: string) {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (w: Omit<WorkoutRow, "id" | "user_id">) => {
      const { error } = await supabase.from("workouts").insert({
        user_id: uid,
        routine_id: w.routine_id,
        name: w.name,
        started_at: w.started_at,
        duration_sec: w.duration_sec,
        exercises: w.exercises as unknown as Json[],
        total_volume: w.total_volume,
        total_sets: w.total_sets,
        notes: w.notes,
      });
      fail(error);
    },
    onSuccess: () => inv("workouts"),
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDeleteWorkout() {
  const inv = useInvalidate();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("workouts").delete().eq("id", id);
      fail(error);
    },
    onSuccess: () => {
      inv("workouts");
      toast.success("Treino excluído");
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
