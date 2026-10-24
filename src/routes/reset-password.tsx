import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/gym/Logo";
import { PillButton } from "@/components/gym/PillButton";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha | OppsEvo Gym" },
      { name: "description", content: "Crie uma nova senha para sua conta OppsEvo Gym." },
      { property: "og:title", content: "Nova senha | OppsEvo Gym" },
      { property: "og:description", content: "Crie uma nova senha para sua conta OppsEvo Gym." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const save = async () => {
    if (password.length < 6) return toast.error("A senha precisa de pelo menos 6 caracteres.");
    if (password !== confirm) return toast.error("As senhas não coincidem.");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Senha atualizada!");
    navigate({ to: "/inicio", replace: true });
  };

  const input = "h-13 w-full rounded-xl bg-input px-4 text-sm text-foreground outline-none ring-1 ring-transparent focus:ring-primary";

  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-card px-6 py-12">
        <Logo className="h-9" />
        <div className="mt-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <KeyRound className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold">Criar nova senha</h1>
        {ready ? (
          <div className="mt-6 space-y-3">
            <input type="password" className={input} placeholder="Nova senha" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="Nova senha" />
            <input type="password" className={input} placeholder="Confirmar senha" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Confirmar senha" />
            <PillButton className="mt-2 w-full" loading={loading} onClick={save}>
              Salvar senha
            </PillButton>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Abra esta página pelo link enviado ao seu e-mail.</p>
        )}
      </div>
    </div>
  );
}
