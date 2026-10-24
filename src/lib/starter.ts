import type { RoutineExercise } from "./types";

type Spec = [name: string, list: [id: string, sets: number, reps: number][]];

export interface StarterPlan {
  id: string;
  name: string;
  description: string;
  routines: Spec[];
  /** [dia da semana (0 = domingo), índice da rotina] */
  schedule: [number, number][];
}

/** Planos iniciais (mesmos do openGym), carregados como rotinas comuns e editáveis. */
export const STARTER_PLANS: StarterPlan[] = [
  {
    id: "ppl",
    name: "Push / Pull / Legs",
    description: "3x por semana · empurrar, puxar e pernas",
    routines: [
      ["Push (Empurrar)", [["0025", 4, 8], ["0047", 3, 10], ["0426", 3, 10], ["0334", 3, 12], ["0241", 3, 12], ["0251", 3, 10]]],
      ["Pull (Puxar)", [["2330", 4, 10], ["0027", 4, 8], ["1323", 3, 10], ["0031", 3, 10], ["0313", 3, 12]]],
      ["Legs (Pernas)", [["0043", 4, 8], ["0085", 3, 10], ["0739", 3, 12], ["0585", 3, 12], ["0586", 3, 12], ["0605", 4, 15]]],
    ],
    schedule: [[1, 0], [3, 1], [5, 2]],
  },
  {
    id: "upper-lower",
    name: "Superior / Inferior",
    description: "4x por semana · alterna tronco e pernas",
    routines: [
      ["Superior A", [["0025", 3, 8], ["2330", 3, 10], ["0047", 2, 10], ["1323", 2, 10], ["0334", 2, 12], ["0241", 2, 12], ["0031", 2, 12]]],
      ["Inferior A", [["0043", 3, 8], ["0085", 3, 8], ["0739", 2, 10], ["0586", 2, 12], ["0605", 3, 15]]],
      ["Superior B", [["0047", 3, 8], ["0027", 3, 8], ["0426", 2, 10], ["2330", 2, 10], ["0334", 2, 12], ["0241", 2, 12], ["0313", 2, 12]]],
      ["Inferior B", [["0739", 3, 10], ["0085", 2, 10], ["0585", 2, 12], ["0586", 3, 12], ["0605", 3, 15]]],
    ],
    schedule: [[1, 0], [2, 1], [4, 2], [5, 3]],
  },
  {
    id: "full-body",
    name: "Corpo inteiro",
    description: "3x por semana · o corpo todo em cada treino",
    routines: [
      ["Corpo inteiro A", [["0043", 3, 8], ["0025", 3, 8], ["2330", 3, 10], ["0586", 3, 12], ["0334", 2, 12], ["0031", 2, 12]]],
      ["Corpo inteiro B", [["0085", 3, 8], ["0047", 3, 10], ["1323", 3, 10], ["0585", 3, 12], ["0334", 2, 12], ["0241", 2, 12]]],
      ["Corpo inteiro C", [["0739", 3, 10], ["0025", 2, 10], ["0027", 3, 10], ["0426", 2, 10], ["0586", 3, 12], ["0605", 3, 15]]],
    ],
    schedule: [[1, 0], [3, 1], [5, 2]],
  },
  {
    id: "5x5",
    name: "Força 5×5",
    description: "3x por semana · básicos pesados, 5 séries de 5",
    routines: [
      ["5×5 A", [["0043", 5, 5], ["0025", 5, 5], ["0027", 5, 5]]],
      ["5×5 B", [["0085", 5, 5], ["0426", 5, 5], ["2330", 5, 5]]],
      ["5×5 C", [["0739", 5, 5], ["0047", 5, 5], ["1323", 5, 5]]],
    ],
    schedule: [[1, 0], [3, 1], [5, 2]],
  },
];

export const toRoutineExercises = (list: Spec[1], rest: number): RoutineExercise[] =>
  list.map(([exerciseId, sets, reps]) => ({ exerciseId, sets, reps, rest }));

export const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const WEEKDAYS_SHORT = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
/** Ordem de exibição: semana começa na segunda. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
