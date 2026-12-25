import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, MessageSquare, Search, Users } from "lucide-react";
import { ManagementEmpty, ManagementGate, ManagementShell } from "@/components/gym/ManagementShell";
import { ErrorState } from "@/components/gym/StateViews";
import { StaffInbox } from "@/components/gym/StaffInbox";
import { StudentRoutines, StudentWeek } from "@/components/gym/StudentRoutines";
import { useAuthUser } from "@/hooks/use-auth-user";
import { bodyWeightsQuery, workoutsQuery } from "@/lib/queries";
import { myRoleQuery } from "@/lib/roles";
import { teacherStudentsQuery, type Student } from "@/lib/gym-management";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/professor")({
  validateSearch: (s: Record<string, unknown>): { student?: string; section?: string } => ({
    student: typeof s["student"] === "string" ? s["student"] : undefined,
    section: typeof s["section"] === "string" ? s["section"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Área do Professor | GYM FOUNDRY" },
      { name: "description", content: "Gerencie alunos, fichas, histórico e chamados." },
      { property: "og:title", content: "Área do Professor | GYM FOUNDRY" },
      { property: "og:description", content: "Gerencie alunos, fichas, histórico e chamados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TeacherPage,
});

function daysSince(iso: string | null) {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

function TeacherPage() {
  const user = useAuthUser();
  const navigate = Route.useNavigate();
  const role = useQuery(myRoleQuery(user.id));
  const search = Route.useSearch();
  const isAdmin = role.data === "admin";
  const allowed = role.data === "professor" || isAdmin;

  const studentsQuery = useQuery({
    ...teacherStudentsQuery(user.id, isAdmin),
    enabled: allowed,
  });

  const [tab, setTab] = useState<"alunos" | "chamados">(
    search.section === "chamados" ? "chamados" : "alunos",
  );
  const [q, setQ] = useState("");

  useEffect(() => {
    if (search.section === "chamados") setTab("chamados");
    else if (search.section === "alunos") setTab("alunos");
  }, [search.section]);

  const list = useMemo(
    () => (studentsQuery.data ?? []).filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase())),
    [studentsQuery.data, q],
  );

  const selected = useMemo(
    () => (studentsQuery.data ?? []).find((s) => s.id === search.student) ?? null,
    [studentsQuery.data, search.student],
  );

  const openStudent = (id: string) =>
    navigate({ search: { ...search, section: "alunos", student: id } });
  const closeStudent = () => navigate({ search: { ...search, student: undefined } });
  const selectTab = (id: string) => {
    setTab(id as "alunos" | "chamados");
    navigate({ search: { ...search, student: undefined, section: id } });
  };

  if (role.isLoading) return <ManagementGate loading title="Carregando seu espaço…" />;
  if (role.isError)
    return (
      <ManagementGate
        title="Não foi possível verificar seu acesso"
        description="Tente novamente em instantes."
        action={<button type="button" onClick={() => role.refetch()} className="text-sm font-semibold text-primary">Tentar novamente</button>}
      />
    );
  if (!allowed)
    return (
      <ManagementGate
        title="Acesso restrito"
        description="Esta área é só para professores e administradores."
        action={<a href="/inicio" className="text-sm font-semibold text-primary">Voltar ao início</a>}
      />
    );

  const items = [
    { id: "alunos", label: "Alunos", icon: <Users className="h-4 w-4" />, count: studentsQuery.data?.length },
    { id: "chamados", label: "Chamados", icon: <MessageSquare className="h-4 w-4" /> },
  ];

  return (
    <ManagementShell
      area="Professor"
      title={selected ? selected.name : tab === "alunos" ? "Alunos" : "Chamados"}
      subtitle={
        selected
          ? "Acompanhamento individual do aluno."
          : tab === "alunos"
            ? "Selecione um aluno para acompanhar fichas, semana, histórico e peso."
            : "Dúvidas e pedidos dos alunos."
      }
      items={items}
      current={tab}
      onSelect={selectTab}
      admin={isAdmin}
    >
      {studentsQuery.isLoading ? (
        <p role="status" className="py-8 text-sm text-muted-foreground">Carregando alunos…</p>
      ) : studentsQuery.isError ? (
        <ManagementEmpty title="Não foi possível carregar os alunos" description="Atualize a página para tentar novamente." />
      ) : selected ? (
        <StudentDetail student={selected} onBack={closeStudent} />
      ) : tab === "alunos" ? (
        <div className="space-y-4">
          <div className="flex h-12 items-center gap-3 rounded-lg border border-border bg-card px-4 text-muted-foreground">
            <Search className="h-4 w-4" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar aluno"
              aria-label="Buscar aluno"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
          {!list.length && (
            <ManagementEmpty
              title="Nenhum aluno encontrado"
              description={
                studentsQuery.data?.length
                  ? "Tente outro nome."
                  : "Ainda não há alunos vinculados."
              }
            />
          )}
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {list.map((s) => {
              const d = daysSince(s.last);
              const alert = d === null || d >= 7;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => openStudent(s.id)}
                    className="flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-secondary"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold">
                      {s.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{s.name}</span>
                      <span className={cn("block text-xs font-medium", alert ? "text-destructive" : "text-success")}>
                        {d === null
                          ? "Nunca treinou"
                          : d === 0
                            ? "Treinou hoje"
                            : `Último treino há ${d} ${d === 1 ? "dia" : "dias"}`}
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <StaffInbox />
      )}
    </ManagementShell>
  );
}

function StudentDetail({ student, onBack }: { student: Student; onBack: () => void }) {
  const [tab, setTab] = useState<"ficha" | "semana" | "historico" | "peso">("ficha");
  const tabs = [["ficha", "Fichas"], ["semana", "Semana"], ["historico", "Histórico"], ["peso", "Peso"]] as const;
  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        ← Voltar à lista de alunos
      </button>
      <div className="flex gap-1 rounded-lg border border-border bg-card p-1">
        {tabs.map(([id, l]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "flex-1 rounded-md px-2 py-2 text-xs font-bold",
              tab === id ? "bg-primary text-primary-foreground" : "text-muted-foreground",
            )}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === "ficha" && <StudentRoutines uid={student.id} />}
      {tab === "semana" && <StudentWeek uid={student.id} />}
      {tab === "historico" && <History uid={student.id} />}
      {tab === "peso" && <Weight uid={student.id} />}
    </div>
  );
}

function History({ uid }: { uid: string }) {
  const ws = useQuery(workoutsQuery(uid));
  if (ws.isLoading) return <p className="py-4 text-sm text-muted-foreground">Carregando…</p>;
  if (ws.isError) return <ErrorState message="Não foi possível carregar o histórico." onRetry={() => ws.refetch()} />;
  if (!ws.data?.length) return <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">Nenhum treino registrado.</p>;
  return (
    <ul className="space-y-2">
      {ws.data.slice(0, 60).map((w) => (
        <li key={w.id} className="rounded-xl bg-card p-4">
          <div className="flex justify-between gap-2">
            <span className="truncate font-semibold">{w.name}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{new Date(w.started_at).toLocaleDateString("pt-BR")}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{Math.round(w.duration_sec / 60)} min · {w.total_sets} séries · {Math.round(w.total_volume)} kg de volume</p>
        </li>
      ))}
    </ul>
  );
}

function Weight({ uid }: { uid: string }) {
  const bw = useQuery(bodyWeightsQuery(uid));
  const data = bw.data ?? [];
  if (bw.isLoading) return <p className="py-4 text-sm text-muted-foreground">Carregando…</p>;
  if (bw.isError) return <ErrorState message="Não foi possível carregar os pesos." onRetry={() => bw.refetch()} />;
  if (!data.length) return <p className="rounded-xl bg-card p-6 text-center text-sm text-muted-foreground">Nenhum peso registrado.</p>;
  const delta = data[data.length - 1].weight - data[0].weight;
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-card p-5 text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Peso atual</p>
        <p className="text-3xl font-extrabold">{data[data.length - 1].weight} kg</p>
        <p className={cn("text-sm font-semibold", delta === 0 ? "text-muted-foreground" : "text-primary")}>{delta > 0 ? "+" : ""}{delta.toFixed(1)} kg desde o início</p>
      </div>
      <ul className="space-y-1">
        {[...data].reverse().slice(0, 30).map((r) => (
          <li key={r.id} className="flex justify-between rounded-xl bg-card px-4 py-3 text-sm">
            <span className="text-muted-foreground">{new Date(r.measured_on + "T12:00:00").toLocaleDateString("pt-BR")}</span>
            <span className="font-bold">{r.weight} kg</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
