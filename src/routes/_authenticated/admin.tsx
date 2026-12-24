import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/use-auth-user";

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

function AdminPage() {
  const user = useAuthUser();
  const qc = useQueryClient();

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

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-[calc(env(safe-area-inset-top)+16px)] md:px-8">
      <header className="flex items-center gap-3">
        <Link to="/inicio" aria-label="Voltar" className="flex h-10 w-10 items-center justify-center rounded-xl bg-card">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-extrabold">Painel da academia</h1>
      </header>

      {overview.isError && <p className="mt-6 text-sm text-destructive">Não foi possível carregar os dados.</p>}

      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Alunos" value={students.length} />
        <Stat label="Professores" value={teachers.length} />
        <Stat label="Treinos na semana" value={overview.data?.week_workouts ?? 0} />
        <Stat label="Alertas" value={alerts.length} />
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Sem treinar há 7+ dias</h2>
        {alerts.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Todos os alunos estão em dia.</p>
        ) : (
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {alerts.map(({ s, days }) => (
              <li key={s.id} className="flex items-center justify-between rounded-2xl bg-card p-3 text-sm">
                <span className="min-w-0 truncate font-semibold">{who(s)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{days === null ? "nunca treinou" : `${days} dias`}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Contas e vínculos</h2>
        <ul className="mt-3 space-y-2">
          {accounts.map((a) => (
            <li key={a.id} className="grid gap-3 rounded-2xl bg-card p-3 md:grid-cols-[1fr_160px_220px] md:items-center">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{who(a)}</p>
                <p className="truncate text-xs text-muted-foreground">{a.email}</p>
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
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-card p-4">
      <p className="text-3xl font-extrabold text-primary">{value}</p>
      <p className="mt-1 text-xs font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}
