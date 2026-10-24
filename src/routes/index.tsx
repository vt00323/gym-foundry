import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, CalendarDays, Dumbbell, Timer, Trophy, Weight } from "lucide-react";
import { Logo } from "@/components/gym/Logo";
import { Mascot } from "@/components/gym/Mascot";
import { ThemeToggle } from "@/components/gym/ThemeToggle";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OppsEvo Gym — Seu treino, sua evolução" },
      { name: "description", content: "App de academia: planeje a semana, treine guiado com cronômetro de descanso e acompanhe seus recordes." },
      { property: "og:title", content: "OppsEvo Gym — Seu treino, sua evolução" },
      { property: "og:description", content: "Planeje a semana, treine guiado com cronômetro de descanso e acompanhe seus recordes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: CalendarDays, title: "Plano semanal", text: "Uma rotina por dia ou planos prontos: PPL, Superior/Inferior, Corpo inteiro e 5×5." },
  { icon: Dumbbell, title: "Treino guiado", text: "Cargas preenchidas da última vez, progressão automática e cálculo de anilhas." },
  { icon: Timer, title: "Descanso cronometrado", text: "O cronômetro começa sozinho a cada série concluída." },
  { icon: Trophy, title: "Recordes", text: "Detecta seus PRs na hora e estima o 1RM de cada exercício." },
  { icon: Weight, title: "Peso corporal", text: "Gráfico do seu peso com linha de meta." },
  { icon: BarChart3, title: "+1.300 exercícios", text: "Catálogo em português, filtrado por músculo e equipamento." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto min-h-screen w-full max-w-md bg-background">
        <header className="relative overflow-hidden rounded-b-[36px] bg-gradient-header px-6 pb-10 pt-[calc(env(safe-area-inset-top)+20px)]">
          <div className="flex items-center justify-between">
            <Logo theme="dark" className="h-9" />
            <ThemeToggle />
          </div>
          <div className="mt-6 grid grid-cols-[1fr_auto] items-end gap-2">
            <div className="animate-fade-up pb-6">
              <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-brand-white">
                Treine.<br />Registre.<br /><span className="text-primary">Evolua.</span>
              </h1>
              <p className="mt-3 text-sm text-brand-white/70">Seu treino de academia organizado, do plano ao recorde.</p>
            </div>
            <Mascot priority glow alt="" className="w-32 animate-float" />
          </div>
          <div className="mt-2 grid gap-3">
            <Link
              to="/auth"
              className="flex h-13 items-center justify-center rounded-xl bg-primary text-[15px] font-bold text-primary-foreground shadow-glow active:scale-[0.98]"
            >
              Começar agora
            </Link>
            <Link to="/inicio" className="text-center text-sm font-semibold text-brand-white/80">
              Já tenho conta
            </Link>
          </div>
        </header>

        <section className="px-5 py-8">
          <h2 className="text-lg font-bold">Tudo que você precisa na academia</h2>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="animate-fade-up rounded-2xl bg-card p-4" style={{ animationDelay: `${i * 60}ms` }}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-bold">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center text-[11px] text-muted-foreground">
            Inspirado no openGym · catálogo de exercícios ExerciseDB/openGym
          </p>
        </section>
      </div>
    </div>
  );
}
