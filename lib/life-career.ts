import { commuteSummary, workplaceLocation } from "./life-commute";
import type { Discipline } from "./life-training";
import type { AdultContext, WeeklyEvent } from "./life-weekly-choice";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { occupationById, occupations, type Occupation } from "./life-career-catalog";
import { weeksPerYear } from "./life-calendar";
import { retirementAge } from "./life-long";
import { hash } from "./life-social";
import { employmentRecordPenalty, inCustody } from "./life-justice";
import type { License } from "./life-vehicles";

const requiredLicenses: Record<string, License> = { "transport-q0": "c", "transport-q2": "caces", "transport-e3": "b", "transport-moto": "a" };
export function requiredLicense(role: Occupation) {
  return requiredLicenses[role.id];
}

const practiceRequirements: Record<string, { discipline: Discipline; level: number }> = {
  "tech-q4": { discipline: "technique", level: 70 },
  "sport-pro": { discipline: "sport", level: 80 },
  "culture-q2": { discipline: "creation", level: 55 },
};

export function requiredPractice(role: Occupation) {
  return practiceRequirements[role.id];
}

const workplaces = ["petite structure", "entreprise régionale", "organisation nationale"];
export type Offer = { occupation: string; title: string; salary: number; workplace?: number };
export type Application = { offer: Offer; resultWeek: number; accepted: boolean };
export type Career = {
  qualifications: string[];
  training?: { occupation: string; completeWeek: number };
  application?: Application;
  grantWeek?: number;
};

export function careerState(stored?: Career): Career {
  return stored ?? { qualifications: [] };
}

function offerFor(role: Occupation, seed: number, week: number, initial = false): Offer {
  const roleSeed = [...role.id].reduce((value, char) => Math.imul(value, 31) + char.charCodeAt(0), 0);
  const draw = hash(seed ^ roleSeed ^ Math.imul(week + 1, 50833));
  const workplace = workplaces[draw % workplaces.length];
  const salary = role.base + (Math.floor(draw / 7) % 21) * 10 - 50;
  return { occupation: role.id, title: role.title + " · " + workplace, salary, workplace: workplaceLocation(seed, draw, initial) };
}

export function firstOccupation(seed: number, previous?: string): Offer {
  const available = occupations.filter(role => !role.qualified && !requiredLicense(role) && role.id !== previous);
  return offerFor(available[hash(seed ^ 70571) % available.length], seed, 0, true);
}

export function canApply(life: Life, career: Career, role: Occupation) {
  if (life.jobId === role.id) return true;
  const permit = requiredLicense(role);
  if (permit) return Boolean(life.adult?.long?.licenses?.includes(permit));
  if (career.qualifications.includes(role.id)) return true;
  const practice = requiredPractice(role);
  if (practice) return (life.adult?.practice?.levels[practice.discipline] ?? 0) >= practice.level;
  return !role.qualified;
}

export function vacancies(life: Life, state: AdultLife, eligibleOnly = false) {
  const career = careerState(state.career);
  return occupations.filter(role => role.id !== life.jobId && (!eligibleOnly || canApply(life, career, role)))
    .map(role => ({ role, offer: offerFor(role, life.seed, state.week) }));
}

export function trainingFunding(life: Life, state: AdultLife, role: Occupation) {
  const grantWeek = state.career?.grantWeek;
  if (grantWeek !== undefined && state.week - grantWeek < weeksPerYear) return 0;
  if (state.work.status === "looking") return role.fee;
  return life.cash < 2500 || life.pay <= 1750 ? Math.round(role.fee * 0.65) : 0;
}

type Plan =
  | { kind: "training"; occupation: string; funding: "self" | "grant" }
  | { kind: "application"; occupation: string };

export function planCareer(life: Life, state: AdultLife, plan: Plan): Life {
  const career = careerState(state.career);
  const role = occupationById.get(plan.occupation);
  if (!role || life.age >= retirementAge || state.ended || inCustody(state)) return life;
  if (plan.kind === "application") {
    if (career.application || !canApply(life, career, role) || life.jobId === role.id) return life;
    const offer = offerFor(role, life.seed, state.week);
    const qualified = career.qualifications.includes(role.id);
    const threshold = Math.min(0.94, 0.65 + life.skills / 500 + (qualified ? 0.16 : 0)) - employmentRecordPenalty(state);
    const accepted = hash(life.seed ^ Math.imul(state.week + 1, 90591) ^ Math.imul(role.base, 23)) / 4294967296 < threshold;
    const application = { offer, resultWeek: state.week + 2, accepted };
    return { ...life, adult: { ...state, career: { ...career, application } } };
  }
  if (career.training || career.qualifications.includes(role.id) || requiredLicense(role) || requiredPractice(role)) return life;
  const grant = plan.funding === "grant" ? trainingFunding(life, state, role) : 0;
  const cost = role.fee - grant;
  if (plan.funding === "grant" && !grant || cost > 0 && life.cash < cost) return life;
  const spend = [...state.spend, { label: "Formation · " + role.title, amount: -role.fee }];
  if (grant) spend.push({ label: "Aide à la formation", amount: grant });
  return { ...life, cash: life.cash - cost, adult: { ...state, spend, career: {
    ...career, grantWeek: grant ? state.week : career.grantWeek,
    training: { occupation: role.id, completeWeek: state.week + role.weeks },
  } } };
}

export function advanceTraining(career: Career, nextWeek: number) {
  if (!career.training || career.training.completeWeek > nextWeek) return;
  const id = career.training.occupation;
  const title = occupationById.get(id)?.title;
  return { career: { ...career, training: undefined, qualifications: [...new Set([...career.qualifications, id])] },
    note: "Tu as terminé la formation « " + (title ?? id) + " ». La qualification est enregistrée." };
}

export function careerReply(context: AdultContext): WeeklyEvent | undefined {
  const career = careerState(context.state.career);
  const application = career.application;
  if (!application || application.resultWeek > context.state.week || context.life.age >= retirementAge) return;
  const { offer, accepted } = application;
  const clear = { ...career, application: undefined };
  const workplace = offer.workplace ?? workplaceLocation(context.life.seed, hash(offer.salary ^ application.resultWeek), false);
  return {
    id: "career-reply", title: accepted ? "Une offre pour ta reconversion" : "La réponse à ta candidature",
    story: accepted ? "Ta candidature a été retenue. L’offre propose " + offer.title + " à " + offer.salary + " € nets simulés par mois. Depuis ton domicile : " + commuteSummary(context.life, context.state.long, workplace) + "."
      : "Ta candidature pour " + offer.title + " n’a pas été retenue cette fois. Tu peux postuler de nouveau ou chercher une autre offre.",
    options: accepted ? [
      { label: "Accepter le nouveau métier", note: "Tu acceptes le poste. Le nouveau salaire commence la semaine prochaine.",
        resolve: () => ({ career: clear, job: offer.title, jobId: offer.occupation, workplace, pay: offer.salary, work: { status: "working", weeksWithoutWork: 0 } }) },
      { label: "Refuser l’offre", note: "Tu conserves ta situation actuelle.", resolve: () => ({ career: clear }) },
    ] : [
      { label: "Continuer mes recherches", note: "Le tableau des métiers reste disponible pour une nouvelle candidature.", resolve: () => ({ career: clear }) },
    ],
  };
}

export function searchJobs(context: AdultContext): WeeklyEvent {
  const { state, life, draw } = context;
  const candidates = vacancies(life, state, true);
  const pick = (salt: number) => candidates.splice(Math.floor(draw(salt) * candidates.length), 1)[0].offer;
  const offers = [pick(9053), pick(9054), pick(9055)].sort((a, b) => a.salary - b.salary);
  return {
    id: "job-search", title: "Retrouver un emploi",
    story: employmentRecordPenalty(state)
      ? "Ton parcours judiciaire réduit tes chances dans la simulation. Une démarche de réinsertion peut progressivement faciliter tes candidatures."
      : "Plusieurs postes sont accessibles avec ton expérience et tes qualifications. Chaque candidature peut réussir ou être refusée.",
    options: [
      ...offers.map((offer, index) => ({
        label: "Postuler · " + offer.title, note: "Tu poursuis les démarches.", detail: offer.salary + " € nets simulés par mois · " + commuteSummary(life, state.long, offer.workplace),
        resolve: () => draw(91 + index) < Math.min(0.94, 0.58 - index * 0.09 + state.work.weeksWithoutWork / 100 + life.skills / 500) - employmentRecordPenalty(state)
          ? { work: { status: "working" as const, weeksWithoutWork: 0 }, job: offer.title, jobId: offer.occupation, workplace: offer.workplace, pay: offer.salary,
            note: "Ta candidature est acceptée. Tu commences la semaine prochaine.", stress: -14 }
          : { note: "L’employeur ne donne pas suite à cette candidature.", stress: -2 },
      })),
      { label: "Faire une petite mission cette semaine", note: "La mission te rapporte un revenu ponctuel. Tu restes en recherche.", resolve: () => ({ income: 70, label: "Mission ponctuelle" }) },
    ],
  };
}
