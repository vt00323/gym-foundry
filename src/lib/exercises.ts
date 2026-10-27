import { queryOptions } from "@tanstack/react-query";

/** Uma entrada do catálogo (ExerciseDB/openGym, nomes e passos em pt-BR). */
export interface Exercise {
  id: string;
  /** nome */
  n: string;
  /** parte do corpo */
  bp: string;
  /** equipamento */
  eq: string;
  /** músculo-alvo */
  tg: string;
  /** músculos secundários */
  sm: string[];
  /** categoria */
  c: string;
  /** instruções */
  i: string[];
}

export const exercisesQuery = () =>
  queryOptions({
    queryKey: ["exercises"],
    queryFn: async (): Promise<Exercise[]> => {
      const res = await fetch("/exercises.json");
      if (!res.ok) throw new Error("Não foi possível carregar os exercícios.");
      return res.json();
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

export const toIndex = (list: Exercise[] | undefined) => {
  const map = new Map<string, Exercise>();
  for (const e of list ?? []) map.set(e.id, e);
  return map;
};

export const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export const BODY_PARTS: Record<string, string> = {
  chest: "Peito",
  back: "Costas",
  shoulders: "Ombros",
  "upper arms": "Braços",
  "lower arms": "Antebraços",
  "upper legs": "Pernas",
  "lower legs": "Panturrilhas",
  waist: "Abdômen",
  cardio: "Cardio",
  neck: "Pescoço",
};

export const TARGETS: Record<string, string> = {
  abductors: "Abdutores",
  abs: "Abdômen",
  adductors: "Adutores",
  biceps: "Bíceps",
  calves: "Panturrilhas",
  "cardiovascular system": "Cardio",
  delts: "Deltoides",
  forearms: "Antebraços",
  glutes: "Glúteos",
  hamstrings: "Posteriores",
  lats: "Dorsais",
  "levator scapulae": "Elevador da escápula",
  pectorals: "Peitorais",
  quads: "Quadríceps",
  "serratus anterior": "Serrátil",
  spine: "Lombar",
  traps: "Trapézio",
  triceps: "Tríceps",
  "upper back": "Costas altas",
};

export const EQUIPMENT: Record<string, string> = {
  "body weight": "Peso corporal",
  dumbbell: "Halter",
  cable: "Cabo",
  barbell: "Barra",
  "leverage machine": "Máquina",
  band: "Elástico",
  "smith machine": "Smith",
  kettlebell: "Kettlebell",
  weighted: "Com carga",
  "stability ball": "Bola suíça",
  "ez barbell": "Barra W",
  assisted: "Assistido",
  "sled machine": "Leg press",
  "medicine ball": "Medicine ball",
  rope: "Corda",
  roller: "Rolo",
  "resistance band": "Faixa elástica",
  "bosu ball": "Bosu",
  "olympic barbell": "Barra olímpica",
  "wheel roller": "Roda abdominal",
  "trap bar": "Barra hexagonal",
  hammer: "Marreta",
  "stationary bike": "Bicicleta",
  "upper body ergometer": "Ergômetro",
  "elliptical machine": "Elíptico",
  "skierg machine": "SkiErg",
  "stepmill machine": "Escada",
  tire: "Pneu",
};

export const label = (map: Record<string, string>, key: string) => map[key] ?? cap(key);

/** Exercícios cuja carga é a barra + anilhas: mostramos o cálculo de anilhas por lado. */
export const BAR_WEIGHT: Record<string, number> = {
  barbell: 20,
  "olympic barbell": 20,
  "ez barbell": 10,
  "trap bar": 25,
  "smith machine": 15,
};

/** Exercícios sem carga externa: registramos só repetições. */
export const isBodyweight = (e?: Exercise) => e?.eq === "body weight" || e?.eq === "assisted";

/** Mapa id do exercício → URL do GIF animado (gerado a partir da coleção do usuário). */
export const exerciseMediaQuery = () =>
  queryOptions({
    queryKey: ["exercise-media"],
    queryFn: async (): Promise<Record<string, string>> => {
      const res = await fetch("/exercise-media.json");
      if (!res.ok) return {};
      return res.json();
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });
