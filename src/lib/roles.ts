import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "professor" | "aluno";

export const sb = supabase;

export const myRoleQuery = (uid: string) =>
  queryOptions({
    queryKey: ["my_role", uid],
    queryFn: async (): Promise<AppRole> => {
      const { data, error } = await sb.from("user_roles").select("role").eq("user_id", uid).maybeSingle();
      if (error) throw error;
      return data?.role ?? "aluno";
    },
    staleTime: 60_000,
  });
