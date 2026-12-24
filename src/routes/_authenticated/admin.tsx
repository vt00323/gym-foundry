import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Dumbbell,
  GraduationCap,
  LayoutDashboard,
  Link2,
  Menu,
  Search,
  ShieldCheck,
  UserX,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUser } from "@/hooks/use-auth-user";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/gym/ThemeToggle";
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
type Section = "geral" | "contas" | "vinculos" | "alertas";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const DAY = 86400000;

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", professor: "Professor", aluno: "Aluno" };
const ROLE_STYLE: Record<Role, string> = {
  admin: "bg-primary text-primary-foreground",
  professor: "bg-highlight/20 text-highlight",
  aluno: "bg-secondary text-muted-foreground",
};
const NAV: { key: Section; label: string; icon: ReactNode }[] = [
  { key: "geral", label: "Visão geral", icon: <LayoutDashboard className="h-4 w-4" /> },
  { key: "contas", label: "Contas e papéis", icon: <ShieldCheck className="h-4 w-4" /> },
  { key: "vinculos", label: "Vínculos", icon: <Link2 className="h-4 w-4" /> },
  { key: "alertas", label: "Alertas", icon: <AlertTriangle className="h-4 w-4" /> },
];
const TITLES: Record<Section, string> = {
  geral: "Visão geral",
  contas: "Contas e papéis",
  vinculos: "Vínculos professor–aluno",
  alertas: "Alunos sem treinar",
};

const who = (a: Account) => a.name || a.email || a.id.slice(0, 8);
const initials = (a: Account) => who(a).trim().slice(0, 2).toUpperCase();

function AdminPage() {
  const user = useAuthUser();
  const qc = useQueryClient();
  const [section, setSection] = useState<Section>("geral");
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | Role>("all");
  const [limit, setLimit] = useState(7);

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

  const loading = overview.isLoading;
  const accounts = overview.data?.accounts ?? [];
  const students = accounts.filter((a) => a.role === "aluno");
  const teachers = accounts.filter((a) => a.role === "professor");
  const admins = accounts.filter((a) => a.role === "admin");
  const now = Date.now();
  const daysSince = (a: Account) => (a.last_workout ? Math.floor((now - new Date(a.last_workout).getTime()) / DAY) : null);
  const stale = students
    .map((s) => ({ s, days: daysSince(s) }))
    .sort((a, b) => (b.days ?? 9999) - (a.days ?? 9999));
  const alerts = stale.filter((x) => x.days === null || x.days >= 7);
  const active = students.filter((s) => {
    const d = daysSince(s);
    return d !== null && d < 7;
  });
  const unassigned = students.filter((s) => !s.teacher_id);
  const alertsShown = stale.filter((x) => x.days === null || x.days >= limit);

  const term = q.trim().toLowerCase();
  const shown = accounts.filter(
    (a) =>
      (filter === "all" || a.role === filter) &&
      (!term || `${a.name ?? ""} ${a.email ?? ""}`.toLowerCase().includes(term)),
  );

  const go = (s: Section) => {
    setSection(s);
    setMenuOpen(false);
  };

  const counts: Partial<Record<Section, { n: number; warn: boolean }>> = {
    contas: { n: accounts.length, warn: false },
    vinculos: { n: unassigned.length, warn: true },
    alertas: { n: alerts.length, warn: true },
  };
  const userEmail = (user as { email?: string }).email ?? "admin";

  const nav = (
    <div className="flex h-full flex-col bg-card">
      <div className="bg-gradient-header px-4 pb-5 pt-[calc(env(safe-area-inset-top)+20px)]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-glow">
            <Dumbbell className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-base font-extrabold leading-tight tracking-tight text-header-foreground">GYM FOUNDRY</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">Gestão</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-header-control/70 p-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground">
            {userEmail.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold text-header-foreground">{userEmail}</span>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-header-foreground/60">
              <ShieldCheck className="h-3 w-3 text-primary" /> Administrador
            </span>
          </span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pt-5">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Gestão</p>
        <div className="space-y-1">
          {NAV.map((n) => {
            const on = section === n.key;
            const c = counts[n.key];
            return (
              <button
                key={n.key}
                type="button"
                onClick={() => go(n.key)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "group relative flex h-12 w-full items-center gap-3 rounded-xl px-2 text-sm font-semibold transition-all",
                  on ? "bg-primary-soft text-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <span className={cn("absolute left-0 top-2.5 h-7 w-1 rounded-r-full bg-primary transition-opacity", on ? "opacity-100" : "opacity-0")} />
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                    on ? "bg-primary text-primary-foreground shadow-soft" : "bg-secondary group-hover:bg-card",
                  )}
                >
                  {n.icon}
                </span>
                <span className="flex-1 text-left">{n.label}</span>
                {c && c.n > 0 && (
                  <span
                    className={cn(
                      "tabular min-w-6 rounded-full px-2 py-0.5 text-center text-[10px] font-bold",
                      c.warn ? "bg-destructive text-destructive-foreground" : "bg-secondary text-muted-foreground",
                    )}
                  >
                    {c.n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="space-y-1 border-t border-border p-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
        <Link to="/professor" className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground">
          <GraduationCap className="h-4 w-4" /> Área do Professor
        </Link>
        <Link to="/inicio" className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Voltar ao app
        </Link>
        <div className="flex items-center justify-between rounded-xl px-3 py-1 text-xs font-semibold text-muted-foreground">
          Tema
          <ThemeToggle />
        </div>
      </div>
    </div>
  );

  const roleSelect = (a: Account) => (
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
  );

  const teacherSelect = (a: Account) => (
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
  );

  const badge = (days: number | null) => {
    const bad = days === null || days >= 14;
    return (
      <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold", bad ? "bg-destructive/15 text-destructive" : "bg-highlight/20 text-highlight")}>
        {days === null ? "nunca treinou" : `${days} dias`}
      </span>
    );
  };

  const alertRow = (s: Account, days: number | null) => (
    <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-background p-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold">{initials(s)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{who(s)}</span>
        <span className="block truncate text-[11px] text-muted-foreground">
          {s.teacher_id ? `Prof. ${who(accounts.find((t) => t.id === s.teacher_id) ?? s)}` : "Sem professor"}
        </span>
      </span>
      {badge(days)}
    </li>
  );

  return (
    <div className="min-h-screen bg-background md:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border bg-card md:block">{nav}</aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription>Navegação do painel</SheetDescription>
          </SheetHeader>
          {nav}
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        <header className="bg-gradient-header px-4 pb-10 pt-[calc(env(safe-area-inset-top)+14px)] md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-header-control text-header-foreground md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-header-foreground/60">Painel do administrador</p>
              <h1 className="truncate text-2xl font-extrabold tracking-tight text-header-foreground">{TITLES[section]}</h1>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 pb-16 md:px-8">
          {overview.isError && <p className="mt-6 text-sm text-destructive">Não foi possível carregar os dados.</p>}

          {section === "geral" && (
            <>
              <section className="-mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat icon={<Users className="h-5 w-5" />} label="Alunos" value={students.length} loading={loading} />
                <Stat icon={<GraduationCap className="h-5 w-5" />} label="Professores" value={teachers.length} loading={loading} />
                <Stat icon={<Dumbbell className="h-5 w-5" />} label="Treinos na semana" value={overview.data?.week_workouts ?? 0} loading={loading} />
                <Stat icon={<AlertTriangle className="h-5 w-5" />} label="Sem treinar (7d+)" value={alerts.length} loading={loading} warn={alerts.length > 0} />
                <Stat icon={<Activity className="h-5 w-5" />} label="Alunos ativos na semana" value={active.length} loading={loading} />
                <Stat icon={<UserX className="h-5 w-5" />} label="Sem professor" value={unassigned.length} loading={loading} warn={unassigned.length > 0} />
                <Stat icon={<ShieldCheck className="h-5 w-5" />} label="Administradores" value={admins.length} loading={loading} />
                <Stat icon={<Users className="h-5 w-5" />} label="Contas no total" value={accounts.length} loading={loading} />
              </section>

              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <Card title="Mais tempo sem treinar" action={<button type="button" onClick={() => go("alertas")} className="text-xs font-bold text-primary">Ver todos</button>}>
                  {loading ? <Skeleton className="h-24 rounded-2xl" /> : alerts.length === 0 ? (
                    <p className="rounded-2xl bg-success-soft p-3 text-sm text-success">Todos os alunos estão em dia. 💪</p>
                  ) : (
                    <ul className="space-y-2">{alerts.slice(0, 5).map(({ s, days }) => alertRow(s, days))}</ul>
                  )}
                </Card>

                <Card title="Carga por professor" action={<button type="button" onClick={() => go("vinculos")} className="text-xs font-bold text-primary">Gerenciar</button>}>
                  {loading ? <Skeleton className="h-24 rounded-2xl" /> : teachers.length === 0 ? (
                    <p className="rounded-2xl bg-background p-3 text-sm text-muted-foreground">Nenhum professor ainda. Mude o papel de uma conta em “Contas e papéis”.</p>
                  ) : (
                    <ul className="space-y-2">
                      {teachers.map((t) => {
                        const n = students.filter((s) => s.teacher_id === t.id).length;
                        const pct = students.length ? Math.round((n / students.length) * 100) : 0;
                        return (
                          <li key={t.id} className="rounded-2xl bg-background p-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="truncate font-semibold">{who(t)}</span>
                              <span className="tabular text-xs font-bold text-muted-foreground">{n} {n === 1 ? "aluno" : "alunos"}</span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                              <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Card>
              </div>
            </>
          )}

          {section === "contas" && (
            <div className="-mt-6">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="flex h-11 flex-1 items-center gap-2 rounded-xl bg-card px-3 text-muted-foreground shadow-soft ring-1 ring-transparent focus-within:ring-primary">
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
                      className={cn("h-11 shrink-0 rounded-xl px-4 text-xs font-bold shadow-soft", filter === k ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{shown.length} {shown.length === 1 ? "conta" : "contas"}</p>
              <ul className="mt-2 space-y-2">
                {loading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}
                {!loading && shown.length === 0 && <li className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">Nenhuma conta encontrada.</li>}
                {shown.map((a) => (
                  <li key={a.id} className="grid gap-3 rounded-2xl bg-card p-3 shadow-soft sm:grid-cols-[1fr_160px] sm:items-center">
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
                    {roleSelect(a)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {section === "vinculos" && (
            <div className="-mt-6 space-y-4">
              <Card title={`Alunos sem professor (${unassigned.length})`}>
                {loading ? <Skeleton className="h-20 rounded-2xl" /> : unassigned.length === 0 ? (
                  <p className="rounded-2xl bg-success-soft p-3 text-sm text-success">Todos os alunos têm professor.</p>
                ) : teachers.length === 0 ? (
                  <p className="rounded-2xl bg-background p-3 text-sm text-muted-foreground">Cadastre um professor em “Contas e papéis” para poder vincular alunos.</p>
                ) : (
                  <ul className="space-y-2">
                    {unassigned.map((s) => (
                      <li key={s.id} className="grid gap-2 rounded-2xl bg-background p-3 sm:grid-cols-[1fr_200px] sm:items-center">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{who(s)}</span>
                          <span className="block truncate text-xs text-muted-foreground">{s.email}</span>
                        </span>
                        {teacherSelect(s)}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {teachers.map((t) => {
                const mine = students.filter((s) => s.teacher_id === t.id);
                return (
                  <Card key={t.id} title={`${who(t)} · ${mine.length} ${mine.length === 1 ? "aluno" : "alunos"}`}>
                    {mine.length === 0 ? (
                      <p className="rounded-2xl bg-background p-3 text-sm text-muted-foreground">Nenhum aluno vinculado.</p>
                    ) : (
                      <ul className="space-y-2">
                        {mine.map((s) => (
                          <li key={s.id} className="grid gap-2 rounded-2xl bg-background p-3 sm:grid-cols-[1fr_200px] sm:items-center">
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold">{who(s)}</span>
                              <span className="block text-xs text-muted-foreground">
                                {daysSince(s) === null ? "Nunca treinou" : `Último treino há ${daysSince(s)} dias`}
                              </span>
                            </span>
                            {teacherSelect(s)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                );
              })}
              {!loading && teachers.length === 0 && (
                <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground">Ainda não há professores cadastrados.</p>
              )}
            </div>
          )}

          {section === "alertas" && (
            <div className="-mt-6">
              <div className="flex gap-1.5">
                {[7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setLimit(d)}
                    className={cn("h-11 rounded-xl px-4 text-xs font-bold shadow-soft", limit === d ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}
                  >
                    {d}+ dias
                  </button>
                ))}
              </div>
              <div className="mt-3">
                <Card title={`${alertsShown.length} ${alertsShown.length === 1 ? "aluno" : "alunos"}`}>
                  {loading ? <Skeleton className="h-24 rounded-2xl" /> : alertsShown.length === 0 ? (
                    <p className="rounded-2xl bg-success-soft p-3 text-sm text-success">Ninguém está parado há {limit}+ dias. 💪</p>
                  ) : (
                    <ul className="space-y-2">{alertsShown.map(({ s, days }) => alertRow(s, days))}</ul>
                  )}
                </Card>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function Card({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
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
