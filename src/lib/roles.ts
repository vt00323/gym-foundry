import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "professor" | "aluno";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const sb = supabase as any;

export const myRoleQuery = (uid: string) =>
  queryOptions({
    queryKey: ["my_role", uid],
    queryFn: async (): Promise<AppRole> => {
      const { data } = await sb.from("user_roles").select("role").eq("user_id", uid).maybeSingle();
      return (data?.role as AppRole) ?? "aluno";
    },
    staleTime: 60_000,
  });
