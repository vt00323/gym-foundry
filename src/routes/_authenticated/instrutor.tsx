import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, MessageCircle, Send, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { MobileShell } from "@/components/gym/MobileShell";
import { PillButton } from "@/components/gym/PillButton";
import { useAuthUser } from "@/hooks/use-auth-user";
import { sb } from "@/lib/roles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/instrutor")({
  head: () => ({ meta: [{ title: "Falar com o instrutor | GYM FOUNDRY" }, { name: "description", content: "Envie dúvidas e pedidos de ajuste de ficha para o seu instrutor." }] }),
  component: InstructorPage,
});

const KINDS = [
  { id: "duvida", label: "Dúvida" },
  { id: "ajuste", label: "Ajustar ficha" },
  { id: "dor", label: "Dor / lesão" },
  { id: "outro", label: "Outro" },
];

interface Req {
  id: string;
  kind: string;
  message: string;
  reply: string | null;
  status: string;
  created_at: string;
}

function InstructorPage() {
  const user = useAuthUser();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [kind, setKind] = useState("duvida");
  const [msg, setMsg] = useState("");

  const teacher = useQuery({
    queryKey: ["my_teacher", user.id],
    queryFn: async () => {
      const { data: link } = await sb.from("teacher_students").select("teacher_id").eq("student_id", user.id).maybeSingle();
      if (!link) return null;
      const { data: p } = await sb.from("profiles").select("display_name").eq("id", link.teacher_id).maybeSingle();
      return { id: link.teacher_id as string, name: (p?.display_name as string | null) ?? "Seu instrutor" };
    },
  });

  const reqs = useQuery({
    queryKey: ["my_requests", user.id],
    queryFn: async () => {
      const { data, error } = await sb.from("instructor_requests").select("*").eq("student_id", user.id).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as Req[];
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      const { error } = await sb.from("instructor_requests").insert({
        student_id: user.id,
        teacher_id: teacher.data?.id ?? null,
        kind,
        message: msg.trim(),
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setMsg("");
      qc.invalidateQueries({ queryKey: ["my_requests"] });
      toast.success("Chamado enviado ao instrutor!");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <MobileShell withNav>
      <header className="rounded-b-[32px] bg-gradient-header px-5 pb-6 pt-[calc(env(safe-area-inset-top)+18px)]">
        <button type="button" onClick={() => navigate({ to: "/inicio" })} aria-label="Voltar" className="flex h-10 w-10 items-center justify-center rounded-xl bg-header-control text-header-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="mt-4 text-2xl font-extrabold text-header-foreground">Falar com o instrutor</h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-header-foreground/70">
          <UserCheck className="h-4 w-4" />
          {teacher.isLoading ? "Carregando…" : teacher.data ? `Instrutor: ${teacher.data.name}` : "Você ainda não tem instrutor vinculado"}
        </p>
      </header>

      <div className="space-y-4 px-5 pb-8 pt-5 lg:mx-auto lg:max-w-3xl lg:px-0">
        <section className="space-y-3 rounded-3xl bg-card p-5">
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button key={k.id} type="button" onClick={() => setKind(k.id)} className={cn("rounded-full px-3.5 py-1.5 text-xs font-semibold", kind === k.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
                {k.label}
              </button>
            ))}
          </div>
          <textarea
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            maxLength={1000}
            rows={4}
            placeholder="Escreva sua mensagem para o instrutor…"
            className="w-full rounded-xl bg-input p-4 text-sm text-foreground outline-none ring-1 ring-transparent placeholder:text-muted-foreground focus:ring-primary"
          />
          <PillButton className="w-full" disabled={!msg.trim()} loading={send.isPending} onClick={() => send.mutate()}>
            <Send className="h-4 w-4" /> Enviar chamado
          </PillButton>
        </section>

        <h2 className="px-1 text-sm font-bold">Meus chamados</h2>
        {reqs.data?.length === 0 && <p className="rounded-3xl bg-card p-5 text-center text-sm text-muted-foreground">Nenhum chamado ainda.</p>}
        <ul className="space-y-3">
          {(reqs.data ?? []).map((r) => (
            <li key={r.id} className="rounded-3xl bg-card p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-muted-foreground">{KINDS.find((k) => k.id === r.kind)?.label ?? r.kind}</span>
                <span className={cn("flex items-center gap-1 font-semibold", r.status === "concluido" ? "text-success" : "text-primary")}>
                  {r.status === "concluido" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                  {r.status === "concluido" ? "Concluído" : r.reply ? "Respondido" : "Aguardando"}
                </span>
              </div>
              <p className="mt-2 text-sm">{r.message}</p>
              {r.reply && (
                <div className="mt-3 rounded-2xl bg-primary-soft p-3 text-sm text-primary-deep">
                  <span className="mb-1 flex items-center gap-1 text-xs font-bold"><MessageCircle className="h-3.5 w-3.5" /> Resposta do instrutor</span>
                  {r.reply}
                </div>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">{new Date(r.created_at).toLocaleString("pt-BR")}</p>
            </li>
          ))}
        </ul>
      </div>
    </MobileShell>
  );
}
