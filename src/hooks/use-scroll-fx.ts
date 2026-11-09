import { useEffect, type RefObject } from "react";

/**
 * Efeitos de rolagem da landing, sem bibliotecas:
 * - `.reveal` ganha data-in="true" ao entrar na tela.
 * - `[data-progress]` recebe a variável CSS --p (0 → 1) enquanto atravessa a tela,
 *   usada para parallax, pinning e revelação de texto.
 * Com "reduzir movimento" ativo, tudo aparece de uma vez e --p fica fixo em 1.
 */
export function useScrollFx(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveals = Array.from(el.querySelectorAll<HTMLElement>(".reveal"));
    const tracked = Array.from(el.querySelectorAll<HTMLElement>("[data-progress]"));

    if (reduce) {
      reveals.forEach((r) => (r.dataset.in = "true"));
      tracked.forEach((t) => t.style.setProperty("--p", "1"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            (e.target as HTMLElement).dataset.in = "true";
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -12% 0px" },
    );
    reveals.forEach((r) => io.observe(r));

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      for (const t of tracked) {
        const r = t.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh - r.top) / (r.height + vh)));
        t.style.setProperty("--p", p.toFixed(4));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [root]);
}
