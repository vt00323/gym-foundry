import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { MobileShell, PageHeader } from "@/components/gym/MobileShell";
import { ExerciseDetailSheet, ExerciseRow, FilterChips, SearchBox, useExerciseFilter } from "@/components/gym/ExerciseBits";
import { EmptyState, ErrorState } from "@/components/gym/StateViews";
import { Skeleton } from "@/components/ui/skeleton";
import { PillButton } from "@/components/gym/PillButton";
import { exercisesQuery, type Exercise } from "@/lib/exercises";

export const Route = createFileRoute("/_authenticated/exercicios")({
  head: () => ({
    meta: [
      { title: "Exercícios | GYM FOUNDRY" },
      { name: "description", content: "Mais de 1.300 exercícios com instruções em português, por músculo e equipamento." },
      { property: "og:title", content: "Exercícios | GYM FOUNDRY" },
      { property: "og:description", content: "Mais de 1.300 exercícios com instruções em português." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExercisesPage,
});

function ExercisesPage() {
  const ex = useQuery(exercisesQuery());
  const f = useExerciseFilter(ex.data);
  const [limit, setLimit] = useState(40);
  const [open, setOpen] = useState<Exercise | null>(null);

  return (
    <MobileShell withNav>
      <PageHeader title="Exercícios" subtitle={ex.data ? `${ex.data.length.toLocaleString("pt-BR")} no catálogo` : "Carregando…"}>
        <div className="mt-4">
          <SearchBox
            value={f.q}
            onChange={(v) => {
              f.setQ(v);
              setLimit(40);
            }}
          />
        </div>
      </PageHeader>
      <div className="space-y-4 px-5 pt-4 lg:px-0">
        <FilterChips bp={f.bp} setBp={f.setBp} eq={f.eq} setEq={f.setEq} />
        {ex.isError ? (
          <ErrorState message={ex.error.message} onRetry={() => ex.refetch()} />
        ) : ex.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-17 rounded-2xl" />
            ))}
          </div>
        ) : f.results.length === 0 ? (
          <EmptyState title="Nenhum exercício" message="Tente outra busca ou filtro." />
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{f.results.length} resultados</p>
            <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-2 lg:space-y-0">
              {f.results.slice(0, limit).map((e) => (
                <li key={e.id}>
                  <ExerciseRow exercise={e} onClick={() => setOpen(e)} right={<ChevronRight className="h-4 w-4 text-muted-foreground" />} />
                </li>
              ))}
            </ul>
            {f.results.length > limit && (
              <PillButton variant="outline" size="md" className="w-full" onClick={() => setLimit((l) => l + 60)}>
                Mostrar mais
              </PillButton>
            )}
          </>
        )}
      </div>
      <ExerciseDetailSheet exercise={open} onOpenChange={(o) => !o && setOpen(null)} />
    </MobileShell>
  );
}
