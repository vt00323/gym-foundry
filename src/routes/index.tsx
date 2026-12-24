import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Check, ChevronRight, Dumbbell, Flame, Timer, Trophy } from "lucide-react";
import { Logo } from "@/components/gym/Logo";
import { useScrollFx } from "@/hooks/use-scroll-fx";
import { cn } from "@/lib/utils";
import heroImg from "@/assets/landing-hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GYM FOUNDRY — Treino com método" },
      { name: "description", content: "Planeje sua semana, registre cada série com cargas anteriores e acompanhe sua evolução no GYM FOUNDRY." },
      { property: "og:title", content: "GYM FOUNDRY — Treino com método" },
      { property: "og:description", content: "Plano semanal, treino guiado, descanso cronometrado e progresso em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const MUSCLES = ["Peitoral", "Dorsal", "Ombros", "Bíceps", "Tríceps", "Quadríceps", "Posterior", "Glúteos", "Panturrilha", "Abdômen"];
const EXERCISE_IDS = ["0032", "0025", "0031"];

function ExercisePreview({ id, name }: { id: string; name: string }) {
  const { data: src } = useQuery({
    queryKey: ["landing-exercise-media", id],
    queryFn: async () => {
      const response = await fetch("/exercise-media.json");
      if (!response.ok) return null;
      const media = await response.json() as Record<string, string>;
      return media[id] ?? null;
    },
    staleTime: Infinity,
  });

  return src ? (
    <img src={src} alt={`Demonstração do exercício ${name}`} loading="lazy" className="aspect-square w-full bg-white object-contain" />
  ) : (
    <div className="flex aspect-square items-center justify-center bg-background text-muted-foreground"><Dumbbell className="h-7 w-7" /></div>
  );
}

const STEPS = [
  { number: "01", title: "Planeje a semana", description: "Distribua rotinas pelos dias ou comece com um plano pronto." },
  { number: "02", title: "Registre cada série", description: "Consulte a última carga, marque repetições e mantenha o foco no treino." },
  { number: "03", title: "Acompanhe a evolução", description: "Revise histórico, volume e recordes estimados ao longo do tempo." },
];
const WEEK = [
  { day: "SEG", date: "21", routine: "Peito + tríceps" },
  { day: "TER", date: "22", routine: "Costas + bíceps" },
  { day: "QUA", date: "23", routine: "Descanso" },
  { day: "QUI", date: "24", routine: "5×5 C" },
  { day: "SEX", date: "25", routine: "Pernas" },
];
const DEMO_SETS = [
  { number: "01", previous: "40 kg × 10", current: "42,5 kg × 10", done: true },
  { number: "02", previous: "40 kg × 10", current: "42,5 kg × 9", done: true },
  { number: "03", previous: "40 kg × 9", current: "42,5 kg × 8", done: false },
];

function TrainingConsole() {
  const [completed, setCompleted] = useState(DEMO_SETS.map((set) => set.done));
  const [view, setView] = useState<"treino" | "plano" | "progresso">("treino");

  return (
    <section aria-label="Demonstração do produto" className="relative mx-auto w-full max-w-[1440px] px-5 pb-20 md:px-10 md:pb-28">
      <div className="grid gap-6 min-[1320px]:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] min-[1320px]:items-stretch">
        <div className="relative overflow-hidden rounded-3xl border border-brand-white/10 bg-card p-5 sm:p-7 lg:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-white/10 pb-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-white/50">Sessão demonstrativa</p>
              <h2 className="mt-1 font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">Treino A · Peito</h2>
            </div>
            <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-primary">Demonstração</span>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary"><Dumbbell className="h-5 w-5" /></span>
              <div>
                <h3 className="font-bold">Supino reto com halteres</h3>
                <p className="text-xs text-muted-foreground">Peitoral · Halteres · 3 séries</p>
              </div>
            </div>
            <span className="font-mono text-xs text-brand-white/60">ÚLTIMA VEZ · 40 KG</span>
          </div>

          <div className="mt-5 overflow-hidden rounded-xl border border-brand-white/10">
            <div className="grid grid-cols-[52px_1fr_1fr_48px] items-center gap-2 bg-background/60 px-3 py-2 font-mono text-[9px] uppercase tracking-wider text-brand-white/45 sm:grid-cols-[60px_1fr_1fr_52px]">
              <span>Série</span><span>Anterior</span><span>Hoje</span><span className="text-center">Feita</span>
            </div>
            {DEMO_SETS.map((set, index) => (
              <button
                key={set.number}
                type="button"
                aria-pressed={completed[index]}
                onClick={() => setCompleted((current) => current.map((value, i) => i === index ? !value : value))}
                className={cn("grid w-full grid-cols-[52px_1fr_1fr_48px] items-center gap-2 border-t border-brand-white/10 px-3 py-3 text-left transition-colors hover:bg-brand-white/5 sm:grid-cols-[60px_1fr_1fr_52px]", completed[index] && "bg-primary/5")}
              >
                <span className="font-mono text-xs text-brand-white/55">{set.number}</span>
                <span className="text-xs text-brand-white/50 sm:text-sm">{set.previous}</span>
                <span className="text-xs font-bold tabular-nums sm:text-sm">{set.current}</span>
                <span className={cn("mx-auto flex h-7 w-7 items-center justify-center rounded-lg border", completed[index] ? "border-primary bg-primary text-primary-foreground" : "border-brand-white/20 text-transparent")}><Check className="h-4 w-4" /></span>
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-xl bg-background/60 p-3">
              <Timer className="h-5 w-5 shrink-0 text-primary" />
              <div><p className="font-mono text-[9px] uppercase tracking-wider text-brand-white/45">Descanso</p><p className="font-display text-2xl font-bold tabular-nums">01:30</p></div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-background/60 p-3">
              <Trophy className="h-5 w-5 shrink-0 text-highlight" />
              <div><p className="font-mono text-[9px] uppercase tracking-wider text-brand-white/45">Progressão</p><p className="text-sm font-bold">Última carga ao lado</p></div>
            </div>
          </div>
          <p className="mt-4 text-[10px] text-brand-white/40">Dados demonstrativos · toque nas séries para marcar conclusão</p>
        </div>

        <div className="flex flex-col rounded-3xl border border-brand-white/10 bg-card p-5 sm:p-7 lg:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand-white/50">Seu método</p>
              <h2 className="mt-1 font-display text-3xl font-extrabold uppercase leading-none sm:text-4xl">Do plano ao PR.</h2>
            </div>
            <Flame className="h-6 w-6 shrink-0 text-primary" />
          </div>
          <div className="mt-6 flex gap-1 border-b border-brand-white/10" role="tablist" aria-label="Prévia do produto">
            {([["treino", "Treino"], ["plano", "Plano"], ["progresso", "Progresso"]] as const).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => setView(key)} className={cn("border-b-2 px-3 py-2.5 text-xs font-bold transition-colors", view === key ? "border-primary text-primary" : "border-transparent text-brand-white/50 hover:text-brand-white")}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex-1 pt-5">
            {view === "treino" && <div className="space-y-4"><p className="text-sm leading-relaxed text-brand-white/70">A carga que você usou aparece antes da próxima série. Registre repetições, marque a série e deixe o descanso correr.</p><div className="flex items-center gap-3 rounded-xl bg-background/60 p-4"><span className="font-display text-4xl font-extrabold text-primary">42,5</span><span className="text-sm text-brand-white/55">kg · carga de hoje</span><span className="ml-auto rounded-lg bg-success/15 px-2 py-1 font-mono text-[10px] text-success">+2,5 KG</span></div></div>}
            {view === "plano" && <div className="space-y-2">{WEEK.map((item) => <div key={item.day} className="flex items-center gap-3 rounded-xl bg-background/50 px-3 py-2.5"><span className="w-9 font-mono text-[10px] text-brand-white/45">{item.day}</span><span className="w-7 font-mono text-xs tabular-nums text-brand-white/60">{item.date}</span><span className="flex-1 text-sm font-semibold">{item.routine}</span></div>)}</div>}
            {view === "progresso" && <div className="space-y-4"><p className="text-sm leading-relaxed text-brand-white/70">Histórico de sessões, volume e recordes estimados com base no que você registra.</p><div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-background/60 p-4"><p className="font-mono text-[9px] uppercase tracking-wider text-brand-white/45">Sessões</p><p className="mt-1 font-display text-4xl font-extrabold">18</p><p className="text-[10px] text-brand-white/45">demonstração</p></div><div className="rounded-xl bg-background/60 p-4"><p className="font-mono text-[9px] uppercase tracking-wider text-brand-white/45">Recorde</p><p className="mt-1 font-display text-4xl font-extrabold text-primary">+5 kg</p><p className="text-[10px] text-brand-white/45">demonstração</p></div></div></div>}
          </div>
          <Link to="/auth" className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-bold text-primary-foreground transition-colors hover:bg-primary-deep">Criar minha conta <ArrowUpRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}

function Landing() {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root);
  const [muscleShift, setMuscleShift] = useState(false);

  return (
    <div ref={root} className="bg-brand-black font-sans text-brand-white selection:bg-primary selection:text-primary-foreground">
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-brand-white/10 bg-brand-black/85 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:h-20 md:px-10">
          <Logo theme="dark" className="h-7 md:h-8" />
          <div className="flex items-center gap-5">
            <Link to="/inicio" className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-white/60 transition-colors hover:text-brand-white">Entrar</Link>
            <Link to="/auth" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-deep sm:px-5">Criar conta <ArrowUpRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </nav>

      <header className="relative isolate overflow-hidden pb-14 pt-28 sm:pb-16 sm:pt-32 lg:pb-20">
        <div className="absolute inset-0 -z-20 bg-background" />
        <img src={heroImg} alt="Atleta se preparando para um levantamento com barra" width={1280} height={1600} fetchPriority="high" className="absolute inset-y-16 right-0 -z-10 h-[calc(100%-4rem)] w-full object-cover object-[65%_center] opacity-50 sm:inset-y-20 sm:h-[calc(100%-5rem)] sm:w-[78%] sm:opacity-65 lg:w-[64%] lg:object-[center_35%]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-black via-brand-black/75 to-transparent" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-brand-black to-transparent" />
        <div className="mx-auto flex min-h-[calc(100svh-5rem)] max-w-[1440px] flex-col justify-end gap-10 px-5 pb-10 md:min-h-[calc(100svh-6rem)] md:px-10 md:pb-12 min-[1320px]:grid min-[1320px]:min-h-[calc(100svh-7rem)] min-[1320px]:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] min-[1320px]:items-center min-[1320px]:gap-12 min-[1320px]:pb-0">
          <div className="w-full max-w-3xl pb-0 min-[1320px]:pb-0">
            <p className="mb-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-brand-white/65 sm:text-xs"><span className="h-px w-8 bg-primary" /> Treino com método · GYM FOUNDRY</p>
            <h1 className="font-display text-[clamp(3.5rem,10vw,8.8rem)] font-black uppercase leading-[0.84] tracking-[-0.015em]">
              <span className="block whitespace-nowrap">Treine.</span>
              <span className="block whitespace-nowrap sm:pl-[5vw]">Registre.</span>
              <span className="block whitespace-nowrap text-primary">Evolua.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-brand-white/75 sm:mt-8 sm:text-lg">Planeje sua semana, veja a carga anterior em cada série e acompanhe o que você realmente registrou.</p>
            <div className="mt-7 flex flex-wrap items-center gap-4 sm:mt-9">
              <Link to="/auth" className="group inline-flex min-h-14 items-center gap-3 rounded-xl bg-primary px-6 font-display text-lg font-extrabold uppercase tracking-wide text-primary-foreground transition-colors hover:bg-primary-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-7">Criar conta <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" /></Link>
              <Link to="/inicio" className="text-sm font-semibold text-brand-white/75 underline-offset-4 hover:text-brand-white hover:underline">Já tenho conta</Link>
            </div>
            <a href="#console" className="mt-8 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-brand-white/50 transition-colors hover:text-primary"><ArrowDown className="h-4 w-4" /> Veja como funciona</a>
          </div>
          <div id="console" className="w-full pb-1 min-[1320px]:pb-0"><TrainingConsole /></div>
        </div>
      </header>

      <section className="border-y border-brand-white/10 bg-header/70">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-9 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] md:items-center md:px-10 md:py-12">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Uma rotina. Um registro. Um histórico.</p><h2 className="mt-3 max-w-lg font-display text-3xl font-extrabold uppercase leading-[0.95] sm:text-4xl">Treinar sem registrar é só cansaço.</h2></div>
          <p className="max-w-2xl text-base leading-relaxed text-brand-white/65 md:justify-self-end md:text-lg">O GYM FOUNDRY conecta o plano da semana ao que acontece entre as séries: cargas anteriores, descanso cronometrado e recordes estimados com base nos seus registros.</p>
        </div>
      </section>

      <section aria-label="Grupos musculares do catálogo" className="overflow-hidden border-b border-brand-white/10 py-5 sm:py-6">
        <div className={cn("flex w-max gap-8 whitespace-nowrap font-display text-3xl font-extrabold uppercase sm:gap-10 sm:text-5xl", muscleShift && "[animation-play-state:paused]")}>
          {[...MUSCLES, ...MUSCLES].map((muscle, index) => <span key={`${muscle}-${index}`} className="flex items-center gap-8 sm:gap-10"><span className={index % 3 === 1 ? "text-primary" : "text-brand-white/85"}>{muscle}</span><span aria-hidden className="h-2 w-2 rotate-45 bg-brand-white/25" /></span>)}
        </div>
        <button type="button" aria-label={muscleShift ? "Retomar faixa de músculos" : "Pausar faixa de músculos"} onClick={() => setMuscleShift((paused) => !paused)} className="sr-only">{muscleShift ? "Retomar movimento" : "Pausar movimento"}</button>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28">
        <div className="mb-10 grid gap-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-end md:gap-10">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Como o método funciona</p><h2 className="mt-3 font-display text-4xl font-extrabold uppercase leading-[0.9] sm:text-5xl">Do primeiro plano à próxima série.</h2></div>
          <p className="max-w-xl text-sm leading-relaxed text-brand-white/60 md:justify-self-end md:text-base">A sequência acompanha um treino de verdade. Sem atalhos de marketing e sem afirmar resultados que dependem de você.</p>
        </div>
        <div className="grid gap-px overflow-hidden rounded-3xl border border-brand-white/10 bg-brand-white/10 md:grid-cols-3">
          {STEPS.map((step) => <article key={step.number} className="bg-card p-6 sm:p-8"><div className="flex items-center justify-between"><span className="font-mono text-xs text-primary">{step.number}</span><span className="h-px flex-1 bg-brand-white/10 ml-4" /></div><h3 className="mt-8 font-display text-2xl font-bold uppercase sm:text-3xl">{step.title}</h3><p className="mt-3 max-w-sm text-sm leading-relaxed text-brand-white/60">{step.description}</p></article>)}
        </div>
      </section>

      <section className="border-y border-brand-white/10 bg-header/50">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-16 md:grid-cols-12 md:items-center md:px-10 md:py-20">
          <div className="md:col-span-6"><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Catálogo de exercícios</p><h2 className="mt-3 font-display text-[clamp(3rem,7vw,6rem)] font-black uppercase leading-[0.84]">Mais de <span className="text-primary">1.300</span><br />movimentos.</h2><p className="mt-5 max-w-md text-sm leading-relaxed text-brand-white/60 sm:text-base">Exercícios em português, organizados por músculo e equipamento. As animações vêm do catálogo local do app.</p><Link to="/auth" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-brand-white transition-colors hover:text-primary">Explorar depois de criar conta <ChevronRight className="h-4 w-4" /></Link></div>
          <div className="grid grid-cols-2 gap-3 md:col-span-6 md:grid-cols-3 md:gap-4">
            {[["0032", "Levantamento terra"], ["0025", "Supino com halteres"], ["0031", "Rosca direta"]].map(([id, name]) => <figure key={id} className="overflow-hidden rounded-2xl border border-brand-white/10 bg-card"><ExercisePreview id={id} name={name} /><figcaption className="px-3 py-3 text-xs font-semibold text-brand-white/70">{name}</figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7"><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Progresso registrado</p><h2 className="mt-3 font-display text-4xl font-extrabold uppercase leading-[0.9] sm:text-5xl">O histórico mostra o caminho.</h2><p className="mt-5 max-w-xl text-sm leading-relaxed text-brand-white/60 sm:text-base">Revise sessões, séries, volume e recordes estimados. O progresso exibido vem do que você registrar no app.</p></div>
          <div className="rounded-3xl border border-brand-white/10 bg-card p-5 sm:p-7 md:col-span-5"><div className="flex items-center justify-between border-b border-brand-white/10 pb-4"><div><p className="font-mono text-[10px] uppercase tracking-wider text-brand-white/45">Histórico de treino</p><p className="mt-1 font-display text-2xl font-bold uppercase">Últimas sessões</p></div><Trophy className="h-5 w-5 text-primary" /></div><div className="mt-4 space-y-3">{[["Treino A · Peito", "48 min · 16 séries"], ["Treino B · Costas", "52 min · 18 séries"], ["Treino C · Pernas", "61 min · 20 séries"]].map(([name, detail], index) => <div key={name} className="flex items-center gap-3 border-b border-brand-white/5 pb-3 last:border-0 last:pb-0"><span className="font-mono text-[10px] text-primary">0{index + 1}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{name}</span><span className="block text-xs text-brand-white/45">{detail} · demonstração</span></span><ChevronRight className="h-4 w-4 text-brand-white/30" /></div>)}</div></div>
        </div>
      </section>

      <section className="border-t border-brand-white/10 bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-12 sm:py-16 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:px-10 md:py-20">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-65">Sua próxima sessão começa no plano</p><h2 className="mt-3 max-w-3xl font-display text-4xl font-black uppercase leading-[0.9] sm:text-6xl">Treine com método. Registre cada série.</h2></div>
          <Link to="/auth" className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-brand-black px-6 font-display text-lg font-extrabold uppercase text-brand-white transition-colors hover:bg-brand-black/80">Criar conta <ArrowUpRight className="h-5 w-5" /></Link>
        </div>
      </section>

      <footer className="bg-brand-black px-5 py-8 md:px-10"><div className="mx-auto flex max-w-[1440px] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><Logo theme="dark" className="h-7" /><p className="font-mono text-[10px] uppercase tracking-[0.12em] text-brand-white/40">Inspirado no openGym · catálogo ExerciseDB/openGym</p><Link to="/inicio" className="text-xs font-semibold text-brand-white/60 transition-colors hover:text-primary">Entrar</Link></div></footer>
    </div>
  );
}
