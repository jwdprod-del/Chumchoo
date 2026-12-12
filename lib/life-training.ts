import { hash } from "./life-social";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export const disciplines = {
  technique: { label: "Sciences et ingénierie", lesson: "Résoudre un problème technique" },
  sport: { label: "Préparation sportive", lesson: "Suivre un programme d’entraînement" },
  social: { label: "Communication", lesson: "Pratiquer une mise en situation" },
  creation: { label: "Création", lesson: "Travailler sur un projet personnel" },
  gestion: { label: "Gestion", lesson: "S’entraîner à organiser un budget" },
  cuisine: { label: "Cuisine", lesson: "Mettre en pratique" },
  bricolage: { label: "Bricolage", lesson: "Mettre en pratique" },
  mecanique: { label: "Mécanique", lesson: "Mettre en pratique" },
  graphisme: { label: "Graphisme", lesson: "Mettre en pratique" },
  web: { label: "Développement web", lesson: "Mettre en pratique" },
  reseaux: { label: "Réseaux informatiques", lesson: "Mettre en pratique" },
  donnees: { label: "Analyse de données", lesson: "Mettre en pratique" },
  vente: { label: "Vente", lesson: "Mettre en pratique" },
  logistique: { label: "Logistique", lesson: "Mettre en pratique" },
  electricite: { label: "Électricité", lesson: "Mettre en pratique" },
  menuiserie: { label: "Menuiserie", lesson: "Mettre en pratique" },
  jardinage: { label: "Jardinage", lesson: "Mettre en pratique" },
  photo: { label: "Photographie", lesson: "Mettre en pratique" },
  video: { label: "Montage vidéo", lesson: "Mettre en pratique" },
  comptabilite: { label: "Comptabilité", lesson: "Mettre en pratique" },
  langues: { label: "Langues", lesson: "Mettre en pratique" },
  pedagogie: { label: "Pédagogie", lesson: "Mettre en pratique" },
  couture: { label: "Couture", lesson: "Mettre en pratique" },
  secourisme: { label: "Secourisme", lesson: "Mettre en pratique" },
  animation: { label: "Animation", lesson: "Mettre en pratique" },
} as const;
export type Discipline = keyof typeof disciplines;
export const maximumDiscipline = 200;
export type SkillLevels = Partial<Record<Discipline, number>>;
export type Practice = { focus?: Discipline; levels: SkillLevels };

export function startingSkills(seed: number): SkillLevels {
  const available = Object.keys(disciplines) as Discipline[];
  const count = 2 + hash(seed ^ 82649) % 2;
  const levels: SkillLevels = {};
  for (let index = 0; index < count; index++) {
    const draw = hash(seed ^ Math.imul(index + 1, 48163));
    const [discipline] = available.splice(draw % available.length, 1);
    levels[discipline] = index === 0 ? 45 + hash(draw) % 21 : 18 + hash(draw) % 21;
  }
  return levels;
}

export function skillLevels(life: Life, state = life.adult): SkillLevels {
  return state?.practice?.levels ?? life.startingSkills ?? {};
}

export function rankedSkills(levels: SkillLevels) {
  return (Object.keys(disciplines) as Discipline[])
    .map(discipline => ({ discipline, points: levels[discipline] ?? 0 }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points);
}

export function trainingFocus(life: Life, state: AdultLife, focus?: Discipline) {
  if (state.ended || state.justice?.case?.stage === "custody" || focus && !disciplines[focus]) return life;
  return { ...life, adult: { ...state, practice: { levels: skillLevels(life, state), focus } } };
}

export function practiceWeek(practice: Practice | undefined, energy: number, supported = false) {
  const focus = practice?.focus;
  if (!focus || energy < 22) return { practice, gain: 0 };
  const last = practice.levels[focus] ?? 0;
  if (last >= maximumDiscipline) return { practice: { ...practice, focus: undefined }, gain: 0 };
  const level = Math.min(maximumDiscipline, last + (energy >= 65 ? 5 : 3) + Number(supported));
  return { practice: { focus: level === maximumDiscipline ? undefined : focus, levels: { ...practice.levels, [focus]: level } }, gain: 1,
    milestone: Math.floor(level / 20) > Math.floor(last / 20) ? disciplines[focus].label + " · " + level + "/" + maximumDiscipline : undefined };
}

export function skillBonus(skills: number) {
  return Math.floor(skills / 10) * 15;
}
