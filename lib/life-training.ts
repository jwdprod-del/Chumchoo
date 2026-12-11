import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export const disciplines = {
  technique: { label: "Sciences et ingénierie", lesson: "Résoudre un problème technique" },
  sport: { label: "Préparation sportive", lesson: "Suivre un programme d’entraînement" },
  social: { label: "Communication", lesson: "Pratiquer une mise en situation" },
  creation: { label: "Création", lesson: "Travailler sur un projet personnel" },
  gestion: { label: "Gestion", lesson: "S’entraîner à organiser un budget" },
} as const;
export type Discipline = keyof typeof disciplines;
export type Practice = { focus?: Discipline; levels: Partial<Record<Discipline, number>> };

export function trainingFocus(life: Life, state: AdultLife, focus?: Discipline) {
  if (state.ended || state.justice?.case?.stage === "custody" || focus && !disciplines[focus]) return life;
  return { ...life, adult: { ...state, practice: { levels: state.practice?.levels ?? {}, focus } } };
}

export function practiceWeek(practice: Practice | undefined, energy: number, supported = false) {
  const focus = practice?.focus;
  if (!focus || energy < 22) return { practice, gain: 0 };
  const last = practice.levels[focus] ?? 0;
  if (last >= 100) return { practice: { ...practice, focus: undefined }, gain: 0 };
  const level = Math.min(100, last + (energy >= 65 ? 5 : 3) + Number(supported));
  return { practice: { focus: level === 100 ? undefined : focus, levels: { ...practice.levels, [focus]: level } }, gain: 1,
    milestone: Math.floor(level / 20) > Math.floor(last / 20) ? disciplines[focus].label + " · " + level + "/100" : undefined };
}

export function skillBonus(skills: number) {
  return Math.floor(skills / 10) * 15;
}
