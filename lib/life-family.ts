import { birthDateFor, type BirthDate } from "./life-calendar";
import type { Life } from "./life-game";
import { occupations } from "./life-career-catalog";
import { nameStyle, namesForStyle } from "./life-identity";
import { hash } from "./life-social";

type Means = "modest" | "middle" | "affluent" | "veryAffluent";
type FamilySituation = "motherFather" | "twoFathers" | "twoMothers" | "singleMother" | "singleFather" | "divorced" | "bereaved" | "orphan";
type ParentRole = "mother" | "father";
export type Parent = { role: ParentRole; name: string; occupation: string; means: Means; portrait: number; deceased: boolean; incarcerated?: boolean; releasedWeek?: number; deathWeek?: number };
type Sibling = { name: string; role: "brother" | "sister"; birthDate: BirthDate; originalName?: string; occupation: string; portrait: number; married?: boolean; accidentWeek?: number };
type FamilyBackground = { situation: FamilySituation; parents: Parent[]; siblings?: Sibling[] };
type FamilyOrigin = Pick<Life, "seed" | "name" | "countryCode" | "areaNames">;
export type Family = { means: Means; bond: number; canHelp: boolean; background?: FamilyBackground };
export const familySituations: Record<FamilySituation, string> = {
  motherFather: "Une mère et un père", twoFathers: "Deux pères", twoMothers: "Deux mères",
  singleMother: "Une mère", singleFather: "Un père",
  divorced: "Parents divorcés", bereaved: "Un parent décédé",
  orphan: "Orphelin de ses deux parents",
};
export const familyLabels: Record<Family["means"], string> = {
  modest: "Ne roulent pas sur l’or", middle: "Budget tranquille", affluent: "Ont de la thune", veryAffluent: "Sont blindés",
};

const scenarios: FamilySituation[] = [
  "motherFather", "motherFather", "motherFather", "twoFathers", "twoMothers", "singleMother",
  "singleFather", "divorced", "divorced", "bereaved", "orphan",
];
const pairs: ParentRole[][] = [["mother", "father"], ["father", "father"], ["mother", "mother"]];
const siblingCounts = [0, 1, 1, 1, 2, 2, 3];
const firstJobs = occupations.filter(job => !job.qualified);
const siblingStyle = { brother: "masculine", sister: "feminine" } as const;
const parentStyle = { father: "masculine", mother: "feminine" } as const;

function siblingsFor(life: FamilyOrigin, parents: Parent[]): Sibling[] {
  const usedNames = new Set([life.name, ...parents.map(parent => parent.name)]);
  const portraits = { brother: [8, 10, 12, 14], sister: [9, 11, 13, 15] };
  const count = siblingCounts[hash(life.seed ^ 78119) % siblingCounts.length];

  return Array.from({ length: count }, (_, index) => {
    const seed = hash(life.seed ^ Math.imul(index + 1, 78137));
    const role = hash(seed ^ 78139) % 2 === 0 ? "brother" : "sister";
    const names = namesForStyle(siblingStyle[role], life.countryCode, life.areaNames, [...usedNames]);
    const name = names[hash(seed ^ 78157) % names.length];
    usedNames.add(name);
    const faces = portraits[role];
    const [portrait] = faces.splice(hash(seed ^ 78163) % faces.length, 1);
    return {
      name, role, portrait, birthDate: birthDateFor(seed, 15 + hash(seed ^ 78167) % 6),
      occupation: firstJobs[hash(seed ^ 78173) % firstJobs.length].title,
    };
  });
}

function familyBackground(life: FamilyOrigin,
  means: Means, keepLivingParent: boolean): FamilyBackground {
  const { seed, name } = life;
  const drawn = scenarios[hash(seed ^ 72601) % scenarios.length];
  const situation = keepLivingParent && drawn === "orphan" ? "bereaved" : drawn;
  const roles: ParentRole[] = situation === "singleMother" ? ["mother"] : situation === "singleFather" ? ["father"]
    : situation === "motherFather" ? pairs[0] : situation === "twoFathers" ? pairs[1] : situation === "twoMothers" ? pairs[2]
      : pairs[hash(seed ^ 72603) % pairs.length];
  const lost = hash(seed ^ 72607) % roles.length;
  const usedNames = new Set([name]);
  const usedPortraits = new Set<number>();

  const parents = roles.map((role, index): Parent => {
    const draw = hash(seed ^ Math.imul(index + 1, 72611));
    const names = namesForStyle(parentStyle[role], life.countryCode, life.areaNames, [...usedNames]);
    const firstName = names[draw % names.length];
    usedNames.add(firstName);
    const level = index === 1 && ["divorced", "bereaved"].includes(situation) && draw % 3 === 0
      ? means === "middle" ? "modest" : "middle" : means;
    const jobs = occupations.filter(job => level === "affluent" || level === "veryAffluent" ? job.base >= 1880
      : level === "middle" ? job.base >= 1350 && job.base < 2000 : job.base < 1450);
    const offset = role === "mother" ? 8 : 0;
    let portrait = offset + hash(draw ^ 72613) % 8;
    if (usedPortraits.has(portrait)) portrait = offset + (portrait - offset + 1) % 8;
    usedPortraits.add(portrait);
    const deceased = situation === "orphan" || situation === "bereaved" && index === lost;
    const path = hash(draw ^ 72779) % 100;
    let occupation = jobs[hash(draw ^ 72617) % jobs.length].title;
    if (path < 2) occupation = role === "mother" ? "Prostituée" : "Travailleur du sexe";
    if (path >= 2 && path < 7) occupation = role === "mother"
      ? ["Malfrate", "Responsable d’un réseau de drogue"][path % 2]
      : ["Bandit", "Malfrat", "Baron de la drogue"][path % 3];
    const incarcerated = !deceased && hash(draw ^ 72809) % 100 < (path >= 2 && path < 7 ? 35 : 3);
    return { role, name: firstName, means: level, occupation, portrait, deceased, incarcerated };
  });

  return { situation, parents, siblings: siblingsFor(life, parents) };
}

export function familyAtBirth(life: FamilyOrigin): Family {
  const { seed } = life;
  const income = hash(seed ^ 72581) % 100;
  const means = income < 30 ? "modest" : income < 82 ? "middle" : income < 97 ? "affluent" : "veryAffluent";
  const chanceOfHelp = means === "modest" ? 22 : means === "middle" ? 60 : means === "affluent" ? 84 : 96;
  const background = familyBackground(life, means, false);
  return { means, background, bond: background.situation === "orphan" ? 0 : 12 + hash(seed ^ 72583) % 87,
    canHelp: background.situation !== "orphan" && hash(seed ^ 72589) % 100 < chanceOfHelp };
}

export function familyFor(life: Life): Family & { background: FamilyBackground & { siblings: Sibling[] } } {
  const family = life.family ?? familyAtBirth(life);
  const background = family.background ?? familyBackground(life, family.means, Boolean(life.family));
  const siblings = background.siblings ?? siblingsFor(life, background.parents);
  const names = new Set([life.name, ...background.parents.map(parent => parent.name), ...siblings.map(sibling => sibling.name)]);
  function coherentName(name: string, style: "feminine" | "masculine", seed: number) {
    const known = nameStyle(name, life.countryCode);
    if (!known || known === style || known === "mixed") return name;
    const pool = namesForStyle(style, life.countryCode, life.areaNames, [...names]);
    const replacement = pool[hash(seed) % pool.length];
    names.add(replacement);
    return replacement;
  }
  const parents = background.parents.map(parent => ({
    ...parent, name: coherentName(parent.name, parentStyle[parent.role], life.seed ^ parent.portrait ^ 37391),
  }));
  const revisedSiblings = siblings.map(sibling => {
    const name = coherentName(sibling.name, siblingStyle[sibling.role], life.seed ^ sibling.portrait ^ 37399);
    return name === sibling.name ? sibling : { ...sibling, name, originalName: sibling.originalName ?? sibling.name };
  });
  return { ...family, background: { ...background, parents, siblings: revisedSiblings } };
}

export function childhoodPlacement(parents: readonly Parent[]) {
  return parents.every(parent => parent.deceased || parent.incarcerated);
}

export function livingParents(life: Life, family = familyFor(life)) {
  return family.background.parents.filter(parent => !parent.deceased);
}

export function parentalHelp(life: Life, family = familyFor(life)) {
  return availableParents(life, family).length > 0 && family.bond >= 45 && family.canHelp;
}

export function availableParents(life: Life, family = familyFor(life)) {
  return livingParents(life, family).filter(parent => !parent.incarcerated);
}

export function parentalHelpLabel(life: Life, family = familyFor(life)) {
  const living = livingParents(life, family);
  if (!living.length) return "Personne à qui demander";
  if (living.every(parent => parent.incarcerated)) return "En prison pour le moment";
  if (family.bond < 45) return "Vous n’êtes pas assez proches";
  if (family.canHelp) return "Ils peuvent te filer un coup de main";
  return family.means === "modest" ? "Ils sont fauchés" : "Pas de coup de pouce prévu";
}
