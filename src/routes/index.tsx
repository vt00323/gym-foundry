import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/gym/Logo";
import { useScrollFx } from "@/hooks/use-scroll-fx";
import { cn } from "@/lib/utils";
import heroImg from "@/assets/landing-hero.jpg";
import chalkImg from "@/assets/landing-chalk.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GYM FOUNDRY — Seu treino, sua evolução" },
      { name: "description", content: "App de academia: planeje a semana, treine guiado com cronômetro de descanso e acompanhe seus recordes." },
      { property: "og:title", content: "GYM FOUNDRY — Seu treino, sua evolução" },
      { property: "og:description", content: "Planeje a semana, treine guiado com cronômetro de descanso e acompanhe seus recordes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const CHAPTERS = [
  { n: "01", kicker: "Plano semanal", title: "Uma semana desenhada antes do primeiro peso.", text: "Uma rotina por dia ou planos prontos: PPL, Superior/Inferior, Corpo inteiro e 5×5." },
  { n: "02", kicker: "Treino guiado", title: "Cada série começa onde a última parou.", text: "Cargas preenchidas da última vez, progressão automática e cálculo de anilhas." },
  { n: "03", kicker: "Descanso", title: "O relógio corre sozinho.", text: "O cronômetro de descanso começa a cada série concluída." },
  { n: "04", kicker: "Recordes", title: "Seu próximo recorde, detectado na hora.", text: "Detecta seus PRs durante o treino e estima o 1RM de cada exercício." },
];

const GIFS = [
  { name: "Levantamento terra com barra", src: "/__l5e/assets-v1/cba7f2c5-0aa8-4cb6-88dc-4958e54b97a1/f5c61b9cd7a8cb3784eeef39b9e2748e.gif" },
  { name: "Supino reto com halteres", src: "/__l5e/assets-v1/bb007db3-2dc2-487e-9a53-d8b4cfdf6769/774f127c279efe9e57bf53b18dd036b1.gif" },
  { name: "Rosca direta com barra", src: "/__l5e/assets-v1/7e58107f-8ca9-47cf-95c9-f1313ae751e7/daccbb268bfb32ad323e3597a8d3ec25.gif" },
];

const MUSCLES = ["Peitoral", "Dorsal", "Ombros", "Bíceps", "Tríceps", "Quadríceps", "Posterior", "Glúteos", "Panturrilha", "Abdômen"];

const MANIFESTO = "Treinar sem registrar é só cansaço. Registrar com método é evolução.".split(" ");

function Landing() {
  const root = useRef<HTMLDivElement>(null);
  useScrollFx(root);

  return (
    <div ref={root} className="bg-brand-black font-sans text-brand-white selection:bg-primary selection:text-primary-foreground">
      {/* Navegação */}
      <nav className="fixed inset-x-0 top-0 z-50 mix-blend-difference">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+16px)] md:px-10">
          <Logo theme="dark" className="h-7 md:h-8" />
          <Link to="/inicio" className="group font-mono text-[11px] uppercase tracking-[0.2em] text-brand-white">
            Entrar <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
          </Link>
        </div>
      </nav>

      {/* 1 — Abertura */}
      <header data-progress className="relative isolate min-h-[100svh] overflow-hidden grain">
        <img
          src={heroImg}
          alt="Atleta preparando um levantamento terra com barra carregada"
          width={1280}
          height={1600}
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[65%_center] will-change-transform md:object-[center_30%]"
          style={{ transform: "translate3d(0, calc(var(--p, 0) * 18vh), 0) scale(1.08)" }}
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-black via-brand-black/40 to-brand-black/10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-black/80 via-transparent to-transparent" />

        <div className="mx-auto flex min-h-[100svh] max-w-[1440px] flex-col justify-end px-5 pb-10 md:px-10 md:pb-16">
          <p className="mb-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.25em] text-brand-white/70">
            <span className="h-px w-10 bg-primary" /> Diário de treino · pt-BR
          </p>
          <h1 className="font-display text-[clamp(4.2rem,12.8vw,11rem)] font-black uppercase leading-[0.82] tracking-[-0.01em]">
            <span className="line-mask block whitespace-nowrap"><span>Treine.</span></span>
            <span className="line-mask block whitespace-nowrap md:pl-[8vw]"><span style={{ animationDelay: "120ms" }}>Registre.</span></span>
            <span className="line-mask block whitespace-nowrap"><span className="text-primary" style={{ animationDelay: "240ms" }}>Evolua.</span></span>
          </h1>
          <div className="reveal mt-8 grid gap-6 md:mt-12 md:grid-cols-[1fr_auto] md:items-end" style={{ ["--d" as string]: "500ms" }}>
            <p className="max-w-sm text-base leading-relaxed text-brand-white/75 md:text-lg">
              Seu treino de academia organizado, do plano ao recorde.
            </p>
            <div className="flex items-center gap-5">
              <Link
                to="/auth"
                className="group inline-flex h-14 items-center gap-3 bg-primary pl-7 pr-5 font-display text-xl font-extrabold uppercase tracking-wide text-primary-foreground transition-[gap,background-color] duration-300 hover:gap-5 hover:bg-primary-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                Começar agora <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:rotate-45" />
              </Link>
              <Link to="/inicio" className="text-sm font-semibold text-brand-white/80 underline-offset-4 hover:text-brand-white hover:underline">
                Já tenho conta
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* 2 — Manifesto com revelação palavra a palavra */}
      <section data-progress className="relative mx-auto max-w-[1440px] px-5 py-[22vh] md:px-10">
        <p className="mb-10 font-mono text-[11px] uppercase tracking-[0.25em] text-primary">Manifesto</p>
        <p className="font-display text-[clamp(2.6rem,7.5vw,7rem)] font-extrabold uppercase leading-[0.95]">
          {MANIFESTO.map((w, i) => (
            <span
              key={`${w}-${i}`}
              className="inline-block pr-[0.25em] transition-opacity duration-150"
              style={{ opacity: `clamp(0.12, calc((var(--p, 1) - 0.18) * ${MANIFESTO.length * 3.2} - ${i}), 1)` }}
            >
              {w}
            </span>
          ))}
        </p>
      </section>

      {/* 3 — Capítulos fixos durante a rolagem */}
      <Chapters />

      {/* 4 — Faixa de músculos */}
      <section aria-label="Grupos musculares" className="overflow-hidden border-y border-brand-white/10 py-6">
        <div className="marquee-track flex w-max gap-10 whitespace-nowrap font-display text-5xl font-extrabold uppercase md:text-7xl">
          {[...MUSCLES, ...MUSCLES].map((m, i) => (
            <span key={`${m}-${i}`} className={cn("flex items-center gap-10", i % 3 === 1 ? "text-primary" : "text-brand-white/90")}>
              {m} <span aria-hidden className="h-3 w-3 rotate-45 bg-brand-white/25" />
            </span>
          ))}
        </div>
      </section>

      {/* 5 — Catálogo: composição assimétrica com animações reais */}
      <section className="mx-auto grid max-w-[1440px] gap-10 px-5 py-24 md:grid-cols-12 md:gap-6 md:px-10 md:py-36">
        <div className="md:col-span-5 md:pt-24">
          <p className="reveal font-mono text-[11px] uppercase tracking-[0.25em] text-primary">Catálogo</p>
          <h2 className="reveal mt-5 font-display text-[clamp(3.5rem,9vw,8.5rem)] font-black uppercase leading-[0.85]" style={{ ["--d" as string]: "80ms" }}>
            +1.300
            <br />
            <span className="text-brand-white/40">exercícios</span>
          </h2>
          <p className="reveal mt-6 max-w-sm leading-relaxed text-brand-white/70" style={{ ["--d" as string]: "160ms" }}>
            Catálogo em português, filtrado por músculo e equipamento — com a execução animada para não errar o movimento.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-3 md:col-span-7 md:grid-cols-6 md:gap-4">
          {GIFS.map((g, i) => (
            <li
              key={g.name}
              className={cn(
                "reveal group",
                i === 0 && "col-span-2 md:col-span-4",
                i === 1 && "md:col-span-2 md:mt-40",
                i === 2 && "md:col-span-3 md:col-start-2 md:-mt-20",
              )}
              style={{ ["--d" as string]: `${i * 120}ms` }}
            >
              <figure className="overflow-hidden bg-brand-white">
                <img
                  src={g.src}
                  alt={`Animação: ${g.name}`}
                  loading="lazy"
                  className="aspect-square w-full object-contain mix-blend-multiply transition-transform duration-700 ease-out group-hover:scale-105"
                />
              </figure>
              <figcaption className="mt-3 flex items-baseline justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.15em] text-brand-white/60">
                <span>{g.name}</span>
                <span className="text-primary">0{i + 1}</span>
              </figcaption>
            </li>
          ))}
        </ul>
      </section>

      {/* 6 — Imagem imersiva + peso corporal */}
      <section data-progress className="relative isolate overflow-hidden">
        <img
          src={chalkImg}
          alt="Mãos com magnésio segurando uma barra"
          width={1600}
          height={912}
          loading="lazy"
          className="h-[70vh] w-full object-cover will-change-transform md:h-[90vh]"
          style={{ transform: "scale(calc(1.25 - var(--p, 0) * 0.2))" }}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-brand-black via-brand-black/20 to-brand-black/60" />
        <div className="absolute inset-x-0 bottom-0 mx-auto grid max-w-[1440px] gap-6 px-5 pb-12 md:grid-cols-12 md:px-10 md:pb-20">
          <h2 className="reveal font-display text-[clamp(2.8rem,7vw,6.5rem)] font-black uppercase leading-[0.88] md:col-span-7">
            O corpo muda.
            <br />
            <span className="text-primary">O gráfico prova.</span>
          </h2>
          <p className="reveal self-end leading-relaxed text-brand-white/75 md:col-span-4 md:col-start-9" style={{ ["--d" as string]: "120ms" }}>
            Registre seu peso corporal e acompanhe o gráfico com a linha da sua meta, semana após semana.
          </p>
        </div>
      </section>

      {/* 7 — Fechamento */}
      <section className="mx-auto max-w-[1440px] px-5 pb-12 pt-28 md:px-10 md:pt-40">
        <p className="reveal font-mono text-[11px] uppercase tracking-[0.25em] text-brand-white/50">Próxima série</p>
        <Link
          to="/auth"
          className="reveal group mt-4 flex items-end justify-between gap-6 border-b border-brand-white/15 pb-8 transition-colors hover:border-primary"
        >
          <span className="font-display text-[clamp(3.5rem,13vw,12rem)] font-black uppercase leading-[0.85] transition-colors duration-500 group-hover:text-primary">
            Comece hoje
          </span>
          <ArrowUpRight className="mb-3 h-12 w-12 shrink-0 transition-transform duration-500 group-hover:-translate-y-2 group-hover:translate-x-2 md:h-24 md:w-24" />
        </Link>
        <footer className="mt-10 flex flex-col justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-brand-white/40 md:flex-row">
          <span>GYM FOUNDRY</span>
          <span>Inspirado no openGym · catálogo de exercícios ExerciseDB/openGym</span>
        </footer>
      </section>
    </div>
  );
}

/** Seção alta com conteúdo fixo: a rolagem troca o capítulo ativo. */
function Chapters() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(0.999, Math.max(0, -r.top / span)) : 0;
      setActive(Math.floor(p * CHAPTERS.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section ref={ref} aria-label="Como funciona" className="relative h-[340vh] bg-header">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1440px] gap-8 px-5 md:grid-cols-12 md:px-10">
          {/* Número gigante */}
          <div className="relative h-[28vh] md:col-span-5 md:h-[60vh]">
            {CHAPTERS.map((c, i) => (
              <span
                key={c.n}
                aria-hidden
                className={cn(
                  "absolute inset-0 flex items-end font-display text-[clamp(10rem,32vw,26rem)] font-black leading-[0.75] text-primary transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:items-center",
                  i === active ? "translate-y-0 opacity-100" : i < active ? "-translate-y-16 opacity-0" : "translate-y-16 opacity-0",
                )}
              >
                {c.n}
              </span>
            ))}
          </div>
          {/* Texto */}
          <div className="relative min-h-[40vh] md:col-span-6 md:col-start-7 md:min-h-[60vh]">
            {CHAPTERS.map((c, i) => (
              <article
                key={c.n}
                aria-hidden={i !== active}
                className={cn(
                  "absolute inset-0 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  i === active ? "translate-y-0 opacity-100" : i < active ? "-translate-y-10 opacity-0" : "translate-y-10 opacity-0",
                )}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-brand-white/50">{c.kicker}</p>
                <h3 className="mt-4 font-display text-[clamp(2.4rem,5.5vw,5rem)] font-extrabold uppercase leading-[0.92] text-brand-white">{c.title}</h3>
                <p className="mt-6 max-w-md text-base leading-relaxed text-brand-white/70 md:text-lg">{c.text}</p>
              </article>
            ))}
          </div>
        </div>
        {/* Progresso */}
        <div className="mx-auto mt-6 flex w-full max-w-[1440px] gap-2 px-5 md:px-10">
          {CHAPTERS.map((c, i) => (
            <span key={c.n} className="h-px flex-1 bg-brand-white/15">
              <span className={cn("block h-full bg-primary transition-[width] duration-700", i <= active ? "w-full" : "w-0")} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
