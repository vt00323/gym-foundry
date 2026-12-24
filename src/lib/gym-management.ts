import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { AppRole } from "@/lib/roles";
export interface Account { id: string; email: string | null; name: string | null; role: AppRole; teacher_id: string | null; last_workout: string | null }
export interface Overview { week_workouts: number; accounts: Account[] }
export interface Student { id: string; name: string; last: string | null }
export type StaffRequest = Tables<"instructor_requests"> & { name: string };
export const personName = (a: Account) => a.name || a.email || "Conta sem nome";
export const daysSince = (iso: string | null) => iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null;
export const adminOverviewQuery = (uid: string) => queryOptions({ queryKey: ["admin-overview", uid], queryFn: async (): Promise<Overview> => {
 const {data,error} = await supabase.rpc("admin_overview"); if(error) throw error;
 return data as unknown as Overview;
}});
export const staffRequestsQuery = (uid: string) => queryOptions({ queryKey: ["staff_requests", uid], queryFn: async (): Promise<StaffRequest[]> => {
 const {data,error} = await supabase.from("instructor_requests").select("*").order("created_at",{ascending:false}).order("id").limit(100); if(error) throw error;
 const ids = [...new Set((data ?? []).map(r => r.student_id))];
 const profiles = ids.length ? await supabase.from("profiles").select("id,display_name").in("id",ids) : {data:[],error:null}; if(profiles.error) throw profiles.error;
 const names = new Map(profiles.data?.map(p => [p.id,p.display_name]));
 return (data ?? []).map(r => ({...r,name:names.get(r.student_id) || "Aluno sem nome"}));
}});
export const teacherStudentsQuery = (uid: string, admin: boolean) => queryOptions({queryKey:["teacher_students_list",uid,admin],queryFn:async(): Promise<Student[]> => {
 let query = supabase.from("teacher_students").select("student_id").order("student_id"); if(!admin) query=query.eq("teacher_id",uid);
 const {data:links,error} = await query; if(error) throw error;
 return Promise.all((links ?? []).map(async link => {
  const [profile,last] = await Promise.all([supabase.from("profiles").select("display_name").eq("id",link.student_id).maybeSingle(),supabase.from("workouts").select("started_at").eq("user_id",link.student_id).order("started_at",{ascending:false}).limit(1).maybeSingle()]);
  if(profile.error) throw profile.error; if(last.error) throw last.error;
  return {id:link.student_id,name:profile.data?.display_name || "Aluno sem nome",last:last.data?.started_at ?? null};
 }));
}});
