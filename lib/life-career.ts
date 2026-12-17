import { recruiterFor } from "./life-employers";
import { annualLeave } from "./life-leave";
import { compatibleCommutes, commuteSummary, currentCommute, selectCommute, workplaceLocation } from "./life-commute";
import { disciplines, skillBonus, skillLevels, type Discipline, type SkillLevels } from "./life-training";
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

const practiceRequirements: Record<string, Partial<Record<Discipline, number>>> = {
  "tech-q4": { technique: 70 }, "sport-pro": { sport: 80 }, "culture-q2": { creation: 55, graphisme: 35 },
  webmaster: { creation: 150, social: 50, web: 60 }, infographiste: { creation: 150, social: 50, graphisme: 70 },
  "food-q0": { cuisine: 65 }, "food-q2": { cuisine: 90, gestion: 30 },
  "build-q0": { bricolage: 45, electricite: 75 }, "build-q2": { bricolage: 80 }, "build-q3": { menuiserie: 75 },
  "cars-q0": { mecanique: 65, bricolage: 40 }, "cars-q4": { mecanique: 120, gestion: 65 },
  "tech-q1": { reseaux: 70 }, "tech-q3": { donnees: 75 },
  "retail-q0": { vente: 60, social: 35 }, "transport-q4": { logistique: 65 },
  "nature-q1": { jardinage: 65 }, "culture-q0": { video: 70 }, "culture-q1": { photo: 75 },
  "office-q0": { comptabilite: 70 }, "tourism-q1": { langues: 65, social: 40 },
  "education-q0": { pedagogie: 80 }, "craft-q1": { couture: 65 }, "sport-q2": { sport: 70, secourisme: 45 },
  "sport-q3": { animation: 65, social: 55 },
};

export function requiredPractice(role: Occupation) {
  return Object.entries(practiceRequirements[role.id] ?? {}).map(([discipline, level]) => ({ discipline: discipline as Discipline, level }));
}

const sectorSkills: Record<string, Discipline[]> = {
  food: ["cuisine", "social"], build: ["bricolage", "electricite", "menuiserie"],
  care: ["secourisme", "social"], tech: ["web", "reseaux", "donnees", "technique"],
  retail: ["vente", "social"], transport: ["logistique", "gestion"],
  industry: ["technique", "mecanique", "electricite"], nature: ["jardinage", "bricolage"],
  culture: ["creation", "graphisme", "photo", "video"], office: ["comptabilite", "gestion", "donnees"],
  tourism: ["langues", "social", "animation"], craft: ["couture", "creation", "bricolage"],
  sport: ["sport", "secourisme", "animation"], science: ["technique", "donnees"],
  cars: ["mecanique", "bricolage"], education: ["pedagogie", "animation", "langues"], public: ["secourisme", "social"],
};

const entrySkills: Record<string, Discipline[]> = {
  "food-e0": ["cuisine"], "food-e1": ["social", "vente"], "build-e3": ["menuiserie", "bricolage"],
  "tech-e0": ["reseaux", "technique"], "tech-e1": ["donnees"], "tech-e3": ["web", "graphisme"],
  "culture-e3": ["video", "photo"], "culture-e4": ["creation", "graphisme"],
  "office-e0": ["gestion", "comptabilite"], "craft-e1": ["couture", "creation"],
  "cars-e0": ["mecanique"], "sport-e2": ["sport", "animation"],
};

function fitFor(role: Occupation, levels: SkillLevels) {
  const requirements = requiredPractice(role).map(({ discipline }) => discipline);
  const preferred = requirements.length ? requirements : entrySkills[role.id] ?? sectorSkills[role.id.split("-")[0]] ?? [];
  const matches = preferred.map(discipline => ({ discipline, points: levels[discipline] ?? 0 }))
    .filter(({ points }) => points > 0).sort((a, b) => b.points - a.points).slice(0, 2);
  return { matches, score: (matches[0]?.points ?? 0) + (matches[1]?.points ?? 0) * .5 };
}

function fitLabels(matches: ReturnType<typeof fitFor>["matches"]) {
  return matches.map(({ discipline, points }) => disciplines[discipline].label + " " + points).join(", ");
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

export function firstOccupation(seed: number, levels: SkillLevels, previous?: string): Offer {
  const available = occupations.filter(role => !role.qualified && !requiredLicense(role) && role.id !== previous)
    .map(role => ({ role, score: fitFor(role, levels).score }));
  const best = Math.max(...available.map(({ score }) => score));
  const options = available.filter(({ score }) => score === best);
  return offerFor(options[hash(seed ^ 70571) % options.length].role, seed, 0, true);
}

export function canApply(life: Life, career: Career, role: Occupation, state = life.adult) {
  if (life.jobId === role.id) return true;
  if ((state?.development?.habits.anger ?? 0) >= 60 && /responsable|chef d’équipe|manager|directeur|encadrant/i.test(role.title)) return false;
  const permit = requiredLicense(role);
  if (permit) return Boolean(state?.long?.licenses?.includes(permit));
  if (career.qualifications.includes(role.id)) return true;
  const practice = requiredPractice(role);
  if (practice.length) return practice.every(({ discipline, level }) => (skillLevels(life, state)[discipline] ?? 0) >= level);
  return !role.qualified;
}

export function vacancies(life: Life, state: AdultLife, eligibleOnly = false) {
  const career = careerState(state.career);
  const levels = skillLevels(life, state);
  return occupations.filter(role => (role.id !== life.jobId || state.work.status === "looking") && (!eligibleOnly || canApply(life, career, role, state)))
    .map(role => ({ role, offer: offerFor(role, life.seed, state.week), fit: fitFor(role, levels) }))
    .sort((a, b) => b.fit.score - a.fit.score);
}

export function recommendedJobs(life: Life, state: AdultLife) {
  return shortlist(vacancies(life, state, true));
}

function shortlist(candidates: ReturnType<typeof vacancies>) {
  const sectors = new Set<string>();
  return candidates.filter(({ role, fit }) => {
    if (!fit.score || sectors.has(role.sector)) return false;
    sectors.add(role.sector);
    return true;
  }).slice(0, 3);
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
    if (career.application || !canApply(life, career, role, state) || life.jobId === role.id && state.work.status === "working") return life;
    const offer = offerFor(role, life.seed, state.week);
    const qualified = career.qualifications.includes(role.id);
    const matchBonus = Math.min(.18, fitFor(role, skillLevels(life, state)).score / 400);
    const threshold = Math.min(0.94, 0.65 + life.skills / 500 + (qualified ? 0.16 : 0) + matchBonus) - employmentRecordPenalty(state);
    const accepted = hash(life.seed ^ Math.imul(state.week + 1, 90591) ^ Math.imul(role.base, 23)) / 4294967296 < threshold;
    const application = { offer, resultWeek: state.week + 2, accepted };
    return { ...life, adult: { ...state, career: { ...career, application } } };
  }
  if (career.training || career.qualifications.includes(role.id) || requiredLicense(role) || requiredPractice(role).length && role.weeks === 0) return life;
  const grant = plan.funding === "grant" ? trainingFunding(life, state, role) : 0;
  const cost = role.fee - grant;
  if (plan.funding === "grant" && !grant) return life;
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
  const role = occupationById.get(offer.occupation);
  const oldSalary = context.life.pay + skillBonus(context.life.skills);
  const proposed = offer.salary + skillBonus(context.life.skills);
  const delta = proposed - oldSalary;
  const long = context.state.long;
  const route = currentCommute({ ...context.life, workplace }, long);
  const alternatives = compatibleCommutes({ ...context.life, workplace }, long).sort((a, b) => a.minutes - b.minutes);
  const fastest = alternatives[0];
  const replacement = route.reason && fastest ? fastest : undefined;
  const tripChoice = replacement ? selectCommute({ ...context.life, workplace }, context.state, replacement.mode).adult?.long : undefined;
  const travel = replacement ? " En acceptant, tu passes au trajet " + replacement.label + " (" + replacement.minutes + " min aller"
    + (replacement.extraCost ? ", " + replacement.extraCost + " € par mois" : "") + ")."
    : route.reason ? " Il faut un trajet d’une heure maximum pour prendre ce poste. Tu peux revoir ton logement ou ton véhicule, puis rouvrir la réponse."
    : fastest && fastest.minutes < route.minutes ? " " + fastest.label + " peut économiser " + (route.minutes - fastest.minutes) + " min par trajet." : "";
  const practiced = role && fitLabels(fitFor(role, skillLevels(context.life, context.state)).matches);
  const strengths = (practiced ? "Compétences utiles au poste · " + practiced + ". " : "")
    + "Tes compétences générales sont à " + context.life.skills + "/100. ";
  return {
    id: "career-reply", title: accepted ? "Candidature acceptée" : "Candidature refusée",
    recruiter: recruiterFor(offer.occupation, context.life.seed, application.resultWeek),
    story: accepted ? strengths + offer.title + " · " + proposed + " € nets simulés par mois contre " + oldSalary + " € à ton dernier poste (" + (delta >= 0 ? "+" : "") + delta + " €). " + annualLeave(offer.occupation) + " jours de congés payés par an." + (replacement ? "" : " Trajet · " + commuteSummary(context.life, long, workplace) + ".") + travel
      : strengths + "L’employeur a retenu un autre dossier pour « " + offer.title + " ». " +
        (context.life.skills < 55 ? "Développer ton expérience et tes compétences peut renforcer la prochaine candidature." : "Ton niveau permettait de postuler. Le recruteur a privilégié un profil plus proche du poste."),
    options: accepted ? [
      ...(!route.reason || tripChoice ? [{ label: tripChoice && replacement ? "Accepter le poste · trajet " + replacement.label : "Accepter le poste", note: "Tu acceptes le poste. Le nouveau salaire commence la semaine prochaine.",
        resolve: () => ({ career: clear, job: offer.title, jobId: offer.occupation, workplace, pay: offer.salary, work: { status: "working", weeksWithoutWork: 0 },
          long: tripChoice ? { transport: tripChoice.transport, commuteMode: tripChoice.commuteMode } : undefined }) }] : []),
      { label: "Refuser l’offre", note: "Tu conserves ta situation actuelle.", resolve: () => ({ career: clear }) },
    ] : [
      { label: "Continuer mes recherches", note: "Le tableau des métiers reste disponible pour une nouvelle candidature.", resolve: () => ({ career: clear }) },
    ],
  };
}

export function searchJobs(context: AdultContext): WeeklyEvent {
  const { state, life, draw } = context;
  const candidates = vacancies(life, state, true);
  const recommended = shortlist(candidates);
  const chosen = new Set(recommended.map(({ role }) => role.id));
  const remaining = candidates.filter(({ role }) => !chosen.has(role.id));
  const offers = [...recommended];
  while (offers.length < 3 && remaining.length) {
    offers.push(remaining.splice(Math.floor(draw(9053 + offers.length) * remaining.length), 1)[0]);
  }
  return {
    id: "job-search", title: "Retrouver un emploi",
    story: employmentRecordPenalty(state)
      ? "Ton parcours judiciaire réduit tes chances dans la simulation. Une démarche de réinsertion peut progressivement faciliter tes candidatures."
      : "Plusieurs postes sont accessibles avec ton expérience et tes qualifications. Chaque candidature peut réussir ou être refusée.",
    options: [
      ...(!state.career?.application ? offers : []).map(({ offer, fit }, index) => ({
        employerOccupation: offer.occupation, label: "Postuler · " + offer.title, note: "Tu poursuis les démarches.", detail: (fit.matches.length ? "Tes points forts · " + fitLabels(fit.matches) + " · " : "") + offer.salary + " € nets simulés par mois · " + annualLeave(offer.occupation) + " j. de congés/an · " + commuteSummary(life, state.long, offer.workplace),
        resolve: () => ({ career: { ...careerState(state.career), application: {
          offer, resultWeek: state.week + 1,
          accepted: draw(91 + index) < Math.min(0.94, 0.58 + state.work.weeksWithoutWork / 100 + life.skills / 500 + Math.min(.18, fit.score / 400)) - employmentRecordPenalty(state),
        } } }),
      })),
      { label: "Faire une petite mission cette semaine", note: "La mission te rapporte un revenu ponctuel. Tu restes en recherche.", resolve: () => ({ income: 70, label: "Mission ponctuelle" }) },
    ],
  };
}
