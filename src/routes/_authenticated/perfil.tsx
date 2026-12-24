import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, LogOut, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Mascot } from "@/components/gym/Mascot";
import { MobileShell } from "@/components/gym/MobileShell";
import { PillButton } from "@/components/gym/PillButton";
import { Stepper } from "@/components/gym/Stepper";
import { Switch } from "@/components/ui/switch";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useTheme } from "@/hooks/use-theme";
import { supabase } from "@/integrations/supabase/client";
import { setActive } from "@/lib/active-workout";
import { profileQuery, useSaveProfile } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => ({
    meta: [
      { title: "Perfil | GYM FOUNDRY" },
      { name: "description", content: "Seu nome, meta de peso, descanso padrão e tema." },
      { property: "og:title", content: "Perfil | GYM FOUNDRY" },
      { property: "og:description", content: "Seu nome, meta de peso, descanso padrão e tema." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const user = useAuthUser();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const profile = useQuery(profileQuery(user.id));
  const save = useSaveProfile(user.id);
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState(0);
  const [rest, setRest] = useState(90);

  useEffect(() => {
    if (profile.data) {
      setName(profile.data.display_name ?? "");
      setGoal(profile.data.goal_weight ? Number(profile.data.goal_weight) : 0);
      setRest(profile.data.default_rest ?? 90);
    }
  }, [profile.data]);

  const onSave = async () => {
    await save.mutateAsync({ display_name: name.trim() || null, goal_weight: goal > 0 ? goal : null, default_rest: rest });
    toast.success("Perfil salvo!");
  };

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    setActive(null);
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <MobileShell withNav>
      <header className="rounded-b-[32px] bg-gradient-header px-5 pb-6 pt-[calc(env(safe-area-inset-top)+18px)]">
        <button
          type="button"
          onClick={() => navigate({ to: "/inicio" })}
          aria-label="Voltar"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-header-control text-header-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="mt-2 flex items-end gap-4">
          <Mascot glow alt="" className="w-16" />
          <div className="min-w-0 pb-2">
            <h1 className="truncate text-2xl font-extrabold text-header-foreground">{profile.data?.display_name || "Atleta"}</h1>
            <p className="truncate text-sm text-header-foreground/70">{user.email}</p>
          </div>
        </div>
      </header>

      <div className="space-y-4 px-5 pt-5 lg:mx-auto lg:max-w-2xl lg:px-0">
        <section className="space-y-4 rounded-3xl bg-card p-5">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Nome</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              className="mt-1.5 h-12 w-full rounded-xl bg-input px-4 text-sm text-foreground outline-none ring-1 ring-transparent focus:ring-primary"
            />
          </label>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Meta de peso (kg)</span>
            <Stepper label="meta de peso" value={goal} step={0.5} max={400} decimals suffix="kg" onChange={setGoal} className="mt-1.5" />
            <p className="mt-1 text-[11px] text-muted-foreground">Deixe em 0 para não mostrar a linha de meta.</p>
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Descanso padrão</span>
            <Stepper label="descanso padrão" value={rest} step={15} max={900} suffix="s" onChange={setRest} className="mt-1.5" />
          </div>
          <PillButton className="w-full" onClick={onSave} loading={save.isPending}>
            Salvar
          </PillButton>
        </section>

        <section className="flex items-center gap-3 rounded-3xl bg-card p-5">
          {theme === "dark" ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-primary" />}
          <span className="flex-1 font-semibold">Tema escuro</span>
          <Switch checked={theme === "dark"} onCheckedChange={(v) => setTheme(v ? "dark" : "light")} aria-label="Tema escuro" />
        </section>

        <PillButton variant="outline" className="w-full" onClick={signOut}>
          <LogOut className="h-4 w-4" /> Sair da conta
        </PillButton>

        <p className="pb-4 text-center text-[11px] leading-relaxed text-muted-foreground">
          Inspirado no openGym (AGPL-3.0). Catálogo de exercícios do ExerciseDB (MIT) com traduções do openGym.
        </p>
      </div>
    </MobileShell>
  );
}
