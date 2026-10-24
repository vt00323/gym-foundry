import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Eye, EyeOff, Lock, Mail, MailCheck, User } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import "@lovable.dev/cloud-auth-js/styles.css";
import { BottomSheet } from "@/components/gym/BottomSheet";
import { Logo } from "@/components/gym/Logo";
import { Mascot } from "@/components/gym/Mascot";
import { PillButton } from "@/components/gym/PillButton";
import { ThemeToggle } from "@/components/gym/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s.redirect === "string" ? { redirect: s.redirect } : {},
  head: () => ({
    meta: [
      { title: "Entrar | OppsEvo Gym" },
      { name: "description", content: "Entre ou crie sua conta no OppsEvo Gym para salvar seus treinos." },
      { property: "og:title", content: "Entrar | OppsEvo Gym" },
      { property: "og:description", content: "Entre ou crie sua conta no OppsEvo Gym para salvar seus treinos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const emailSchema = z.string().trim().email("Informe um e-mail válido").max(255);
const passwordSchema = z.string().min(6, "A senha precisa de pelo menos 6 caracteres").max(72);
const NEXT_KEY = "oppsevo-next";

function safePath(p: string | undefined | null) {
  if (!p) return "/inicio";
  try {
    const u = new URL(p, window.location.origin);
    if (u.origin !== window.location.origin) return "/inicio";
    const path = u.pathname + u.search;
    return path.startsWith("/auth") || path === "/" ? "/inicio" : path;
  } catch {
    return "/inicio";
  }
}

function friendlyError(msg: string) {
  if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(msg)) return "Confirme seu e-mail antes de entrar.";
  if (/already registered/i.test(msg)) return "Este e-mail já tem uma conta. Faça login.";
  if (/rate limit/i.test(msg)) return "Muitas tentativas. Aguarde um pouco e tente de novo.";
  if (/pwned|leaked|compromised/i.test(msg)) return "Esta senha é insegura. Escolha outra.";
  return msg;
}

function AuthPage() {
  const router = useRouter();
  const { redirect } = Route.useSearch();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    const goNext = () => {
      const stored = sessionStorage.getItem(NEXT_KEY);
      sessionStorage.removeItem(NEXT_KEY);
      router.history.push(safePath(redirect ?? stored));
    };
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) goNext();
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) goNext();
    });
    return () => data.subscription.unsubscribe();
  }, [redirect, router]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const em = emailSchema.safeParse(email);
    const pw = passwordSchema.safeParse(password);
    if (!em.success) errs.email = em.error.issues[0].message;
    if (!pw.success) errs.password = pw.error.issues[0].message;
    if (mode === "signup" && name.trim().length < 2) errs.name = "Informe seu nome";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email: em.data!, password });
      setLoading(false);
      if (error) return toast.error(friendlyError(error.message));
      toast.success("Bora treinar!");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: em.data!,
        password,
        options: { emailRedirectTo: window.location.origin + "/auth", data: { full_name: name.trim() } },
      });
      setLoading(false);
      if (error) return toast.error(friendlyError(error.message));
      if (!data.session) setSentTo(em.data!);
    }
  };

  const social = async (provider: "google" | "lovable") => {
    if (redirect) sessionStorage.setItem(NEXT_KEY, redirect);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/auth" });
    if (result.error) toast.error("Não foi possível entrar. Tente novamente.");
  };

  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto min-h-screen w-full max-w-md bg-card">
        <header className="relative overflow-hidden rounded-b-[32px] bg-gradient-header px-6 pb-6 pt-[calc(env(safe-area-inset-top)+20px)]">
          <div className="flex items-center justify-between">
            <Logo theme="dark" className="h-9" />
            <ThemeToggle />
          </div>
          <Mascot priority glow alt="" className="mx-auto mt-3 w-24 animate-float" />
          <p className="mt-2 text-center text-sm font-medium text-brand-white/80">Seu treino, sua evolução</p>
        </header>

        {sentTo ? (
          <div className="animate-page-in px-6 py-12 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary-soft text-primary-deep">
              <MailCheck className="h-9 w-9" />
            </div>
            <h1 className="mt-5 text-2xl font-bold">Confirme seu e-mail</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Enviamos um link para <strong className="text-foreground">{sentTo}</strong>. Abra-o para ativar sua conta.
            </p>
            <PillButton
              variant="outline"
              className="mt-8 w-full"
              onClick={() => {
                setSentTo(null);
                setMode("login");
              }}
            >
              Voltar para o login
            </PillButton>
          </div>
        ) : (
          <div className="animate-page-in px-6 pb-10 pt-7">
            <h1 className="text-2xl font-bold text-foreground">{mode === "login" ? "Bem-vindo de volta" : "Crie sua conta"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "login" ? "Entre para continuar seus treinos." : "Leva menos de um minuto."}
            </p>

            <form onSubmit={submit} className="mt-6 space-y-3" noValidate>
              {mode === "signup" && (
                <Field icon={<User className="h-4 w-4" />} error={errors.name}>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome"
                    autoComplete="name"
                    className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                    aria-label="Nome"
                  />
                </Field>
              )}
              <Field icon={<Mail className="h-4 w-4" />} error={errors.email}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-mail"
                  autoComplete="email"
                  inputMode="email"
                  className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  aria-label="E-mail"
                />
              </Field>
              <Field icon={<Lock className="h-4 w-4" />} error={errors.password}>
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Senha"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  aria-label="Senha"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Ocultar senha" : "Mostrar senha"}
                  className="text-muted-foreground"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </Field>

              {mode === "login" && (
                <div className="flex justify-end pt-1">
                  <button type="button" onClick={() => setForgotOpen(true)} className="text-xs font-semibold text-primary-deep">
                    Esqueci a senha
                  </button>
                </div>
              )}

              <PillButton type="submit" loading={loading} className="mt-2 w-full">
                {mode === "login" ? "Entrar" : "Criar conta"}
              </PillButton>
            </form>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> ou continue com <span className="h-px flex-1 bg-border" />
            </div>

            <div className="grid gap-3">
              <PillButton variant="outline" size="md" onClick={() => social("google")}>
                <GoogleIcon /> Continuar com Google
              </PillButton>
              <button type="button" className="lovable-auth-button" onClick={() => social("lovable")}>
                Continue with Lovable
              </button>
            </div>

            <p className="mt-8 text-center text-sm text-muted-foreground">
              {mode === "login" ? "Ainda não tem conta?" : "Já tem conta?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "login" ? "signup" : "login");
                  setErrors({});
                }}
                className="font-bold text-primary-deep"
              >
                {mode === "login" ? "Cadastre-se" : "Entrar"}
              </button>
            </p>
          </div>
        )}
      </div>
      <ForgotPasswordSheet open={forgotOpen} onOpenChange={setForgotOpen} initialEmail={email} />
    </div>
  );
}

function Field({ icon, error, children }: { icon: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div>
      <div
        className={cn(
          "flex h-13 items-center gap-3 rounded-xl bg-input px-4 text-muted-foreground ring-1 ring-transparent transition focus-within:bg-card focus-within:ring-primary",
          error && "ring-destructive",
        )}
      >
        {icon}
        {children}
      </div>
      {error && <p className="mt-1 pl-4 text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

function ForgotPasswordSheet({ open, onOpenChange, initialEmail }: { open: boolean; onOpenChange: (o: boolean) => void; initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (open) {
      setEmail(initialEmail);
      setSent(false);
    }
  }, [open, initialEmail]);

  const send = async () => {
    const r = emailSchema.safeParse(email);
    if (!r.success) return toast.error(r.error.issues[0].message);
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(r.data, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return toast.error(friendlyError(error.message));
    setSent(true);
  };

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Esqueci a senha" description="Enviaremos um link para você criar uma nova senha.">
      <div className="space-y-4 px-5 pb-8 pt-2">
        {sent ? (
          <p className="rounded-2xl bg-primary-soft p-4 text-sm text-primary-deep">
            Pronto! Se existir uma conta com esse e-mail, você receberá o link em instantes.
          </p>
        ) : (
          <>
            <Field icon={<Mail className="h-4 w-4" />}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="E-mail"
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                aria-label="E-mail para recuperação"
              />
            </Field>
            <PillButton className="w-full" loading={loading} onClick={send}>
              Enviar link
            </PillButton>
          </>
        )}
      </div>
    </BottomSheet>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z" />
    </svg>
  );
}
