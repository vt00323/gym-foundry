import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AlertTriangle, ArrowLeft, Dumbbell, GraduationCap, Search, Users } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/use-auth-user";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Painel Admin | GYM FOUNDRY" },
      { name: "description", content: "Gestão da academia: contas, papéis e vínculos." },
    ],
  }),
  component: AdminPage,
});

type Role = "admin" | "professor" | "aluno";
type Account = {
  id: string;
  email: string | null;
  name: string | null;
  role: Role;
  teacher_id: string | null;
  last_workout: string | null;
};
type Overview = { week_workouts: number; accounts: Account[] };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const DAY = 86400000;

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", professor: "Professor", aluno: "Aluno" };
const ROLE_STYLE: Record<Role, string> = {
  admin: "bg-primary text-primary-foreground",
  professor: "bg-highlight/20 text-highlight",
  aluno: "bg-secondary text-muted-foreground",
};

function AdminPage() {
  const user = useAuthUser();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | Role>("all");

  const isAdmin = useQuery({
    queryKey: ["my-role", user.id],
    queryFn: async () => {
      const { data } = await db.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
      return data?.role === "admin";
    },
  });

  const overview = useQuery({
    queryKey: ["admin-overview"],
    enabled: isAdmin.data === true,
    queryFn: async () => {
      const { data, error } = await db.rpc("admin_overview");
      if (error) throw new Error(error.message);
      return data as Overview;
    },
  });

  const setRole = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: Role }) => {
      const { error } = await db.from("user_roles").upsert({ user_id: id, role });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success("Papel atualizado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setTeacher = useMutation({
    mutationFn: async ({ id, teacher }: { id: string; teacher: string }) => {
      const { error } = teacher
        ? await db.from("teacher_students").upsert({ student_id: id, teacher_id: teacher })
        : await db.from("teacher_students").delete().eq("student_id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success("Vínculo atualizado");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isAdmin.isLoading) return <p className="p-8 text-sm text-muted-foreground">Carregando…</p>;
  if (!isAdmin.data)
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-xl font-extrabold">Acesso restrito</h1>
        <p className="mt-2 text-sm text-muted-foreground">Esta área é só para administradores.</p>
        <Link to="/inicio" className="mt-4 inline-block text-sm font-semibold text-primary">Voltar ao início</Link>
      </div>
    );

  const accounts = overview.data?.accounts ?? [];
  const students = accounts.filter((a) => a.role === "aluno");
  const teachers = accounts.filter((a) => a.role === "professor");
  const now = Date.now();
  const alerts = students
    .map((s) => ({ s, days: s.last_workout ? Math.floor((now - new Date(s.last_workout).getTime()) / DAY) : null }))
    .filter((x) => x.days === null || x.days >= 7)
    .sort((a, b) => (b.days ?? 9999) - (a.days ?? 9999));
  const who = (a: Account) => a.name || a.email || a.id.slice(0, 8);
  const initials = (a: Account) => who(a).trim().slice(0, 2).toUpperCase();

  const term = q.trim().toLowerCase();
  const shown = accounts.filter(
    (a) =>
      (filter === "all" || a.role === filter) &&
      (!term || `${a.name ?? ""} ${a.email ?? ""}`.toLowerCase().includes(term)),
  );
  const loading = overview.isLoading;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-gradient-header px-4 pb-8 pt-[calc(env(safe-area-inset-top)+16px)] md:px-8">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3">
          <Link to="/inicio" aria-label="Voltar" className="flex h-10 w-10 items-center justify-center rounded-xl bg-header-control text-header-foreground">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-header-foreground">Painel da academia</h1>
            <p className="text-sm text-header-foreground/70">Visão geral, contas e vínculos</p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 md:px-8">
        {overview.isError && <p className="mt-6 text-sm text-destructive">Não foi possível carregar os dados.</p>}

        <section className="-mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={<Users className="h-5 w-5" />} label="Alunos" value={students.length} loading={loading} />
          <Stat icon={<GraduationCap className="h-5 w-5" />} label="Professores" value={teachers.length} loading={loading} />
          <Stat icon={<Dumbbell className="h-5 w-5" />} label="Treinos na semana" value={overview.data?.week_workouts ?? 0} loading={loading} />
          <Stat icon={<AlertTriangle className="h-5 w-5" />} label="Alertas" value={alerts.length} loading={loading} warn={alerts.length > 0} />
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[340px_1fr] lg:items-start">
          <section className="rounded-3xl bg-card p-4 shadow-soft">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Sem treinar há 7+ dias</h2>
            {alerts.length === 0 ? (
              <p className="mt-3 rounded-2xl bg-success-soft p-3 text-sm text-success">Todos os alunos estão em dia. 💪</p>
            ) : (
              <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
                {alerts.map(({ s, days }) => {
                  const bad = days === null || days >= 14;
                  return (
                    <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-background p-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold">{initials(s)}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{who(s)}</span>
                      <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold", bad ? "bg-destructive/15 text-destructive" : "bg-highlight/20 text-highlight")}>
                        {days === null ? "nunca treinou" : `${days} dias`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Contas e vínculos</h2>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <label className="flex h-11 flex-1 items-center gap-2 rounded-xl bg-input px-3 text-muted-foreground ring-1 ring-transparent focus-within:ring-primary">
                <Search className="h-4 w-4" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar por nome ou e-mail"
                  aria-label="Buscar contas"
                  className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
              </label>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {([["all", "Todos"], ["aluno", "Alunos"], ["professor", "Professores"], ["admin", "Admins"]] as const).map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilter(k)}
                    className={cn("h-11 shrink-0 rounded-xl px-4 text-xs font-bold", filter === k ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <ul className="mt-3 space-y-2">
              {loading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
              {!loading && shown.length === 0 && <li className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">Nenhuma conta encontrada.</li>}
              {shown.map((a) => (
                <li key={a.id} className="grid gap-3 rounded-2xl bg-card p-3 md:grid-cols-[1fr_150px_200px] md:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-extrabold text-primary">{initials(a)}</span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-bold">
                        <span className="truncate">{who(a)}</span>
                        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold", ROLE_STYLE[a.role])}>{ROLE_LABEL[a.role]}</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{a.email}</p>
                    </div>
                  </div>
                  <select
                    aria-label={`Papel de ${who(a)}`}
                    value={a.role}
                    disabled={a.id === user.id || setRole.isPending}
                    onChange={(e) => setRole.mutate({ id: a.id, role: e.target.value as Role })}
                    className="h-10 rounded-xl bg-input px-3 text-sm disabled:opacity-50"
                  >
                    <option value="aluno">Aluno</option>
                    <option value="professor">Professor</option>
                    <option value="admin">Admin</option>
                  </select>
                  {a.role === "aluno" ? (
                    <select
                      aria-label={`Professor de ${who(a)}`}
                      value={a.teacher_id ?? ""}
                      onChange={(e) => setTeacher.mutate({ id: a.id, teacher: e.target.value })}
                      className="h-10 rounded-xl bg-input px-3 text-sm"
                    >
                      <option value="">Sem professor</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>{who(t)}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}

function Stat({ icon, label, value, loading, warn }: { icon: ReactNode; label: string; value: number; loading?: boolean; warn?: boolean }) {
  return (
    <div className="rounded-3xl bg-card p-4 shadow-soft">
      <span className={cn("flex h-10 w-10 items-center justify-center rounded-2xl", warn ? "bg-destructive/15 text-destructive" : "bg-primary-soft text-primary")}>{icon}</span>
      {loading ? <Skeleton className="mt-3 h-9 w-16" /> : <p className="tabular mt-3 text-3xl font-extrabold">{value}</p>}
      <p className="mt-0.5 text-xs font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}
