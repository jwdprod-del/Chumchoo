import type { Life } from "./life-game";
import { weeksPerYear } from "./life-calendar";
import { longState } from "./life-long";

export const projectDefinitions = {
  budget: { title: "Sortir du découvert", steps: ["Clôturer un mois sans découvert", "Tenir trois mois de suite hors du découvert", "Constituer une réserve de 500 €"] },
  career: { title: "Changer de métier", steps: ["Obtenir une qualification", "Exercer un autre métier", "Dépasser le salaire net de départ"] },
  home: { title: "Acheter mon logement", steps: ["Réunir 1 500 €", "Réunir 4 500 €", "Devenir propriétaire"] },
  abroad: { title: "Partir un an à l’étranger", steps: ["Réunir 4 000 €", "Lancer le séjour", "Terminer le séjour d’un an"] },
};

export type ProjectKind = keyof typeof projectDefinitions;
export type Project = {
  kind: ProjectKind;
  originalJob: string;
  originalPay: number;
  reached: number[];
  healthyMonths?: number;
  abroadStarted?: number;
};

export function chooseProject(life: Life, kind: ProjectKind): Life {
  if (life.project?.kind === kind) return life;
  return { ...life, project: { kind, originalJob: life.jobId ?? life.job, originalPay: life.pay, reached: [] } };
}

export function trackGoal(life: Life, kind: "budget" | "career"): Life {
  if (life.goals?.[kind] || life.project?.kind === kind) return life;
  return { ...life, goals: { ...life.goals, [kind]: { kind, originalJob: life.jobId ?? life.job, originalPay: life.pay, reached: [] } } };
}

export function startYearAbroad(life: Life): Life {
  const { project, adult } = life;
  if (!project || project.kind !== "abroad" || project.abroadStarted !== undefined || !adult || adult.ended || life.cash < 4000) return life;
  return { ...life, cash: life.cash - 2000, project: { ...project, abroadStarted: adult.week },
    adult: { ...adult, spend: [...adult.spend, { label: "Installation à l’étranger", amount: -2000 }] } };
}

export function advanceProject(previous: Life, next: Life, project = previous.project): Project | undefined {
  if (!project) return;
  const adult = next.adult;
  const statement = adult?.lastStatement;
  const closed = Boolean(statement && previous.adult?.lastStatement?.month !== statement.month);
  const healthyMonths = closed && statement ? statement.closing >= 0 ? (project.healthyMonths ?? 0) + 1 : 0 : project.healthyMonths ?? 0;
  const abroad = project.abroadStarted;
  const conditions = {
    budget: [healthyMonths >= 1, healthyMonths >= 3, next.cash >= 500],
    career: [Boolean(adult?.career?.qualifications.length), (next.jobId ?? next.job) !== project.originalJob, next.pay > project.originalPay],
    home: [next.cash >= 1500, next.cash >= 4500, Boolean(longState(adult?.long).home)],
    abroad: [next.cash >= 4000 || abroad !== undefined, abroad !== undefined,
      abroad !== undefined && (adult?.week ?? 0) - abroad >= weeksPerYear],
  };
  return { ...project, healthyMonths, reached: conditions[project.kind].flatMap((met, index) => met || project.reached.includes(index) ? [index] : []) };
}
