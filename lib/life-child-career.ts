import { occupations } from "./life-career-catalog";
import type { Child } from "./life-long";
import { hash } from "./life-social";

export function childPhase(age: number) {
  return age < 12 ? "Enfance" : age < 20 ? "Adolescence et premières orientations" : "Vie adulte";
}

type CareerStep = { age: number; title: string; profile?: string };
const creativeRoles = [
  "Musique de studio", "Création de jeux indépendants", "Bijouterie artisanale", "Réalisation de bandes dessinées",
  "Mise en scène", "Création de contenus scientifiques", "Restauration d’œuvres d’art", "Production de podcasts",
];
const independentRoles = [
  "Création d’une start-up", "Tenue d’une librairie indépendante", "Cuisine à domicile", "Réparation d’instruments",
  "Création d’un atelier de réemploi", "Lancement d’un studio de jeux", "Création d’une marque de vêtements",
];

export function childOrientation(child: Child, seed: number, score: number) {
  const preferred = score >= 65 ? ["Études supérieures", "Études en alternance", "Année de préparation à un concours"]
    : ["Apprentissage", "Premier emploi", "Formation professionnelle"];
  return preferred[hash(seed ^ child.born ^ 73971) % preferred.length];
}

export function childCareer(child: Child, seed: number, age: number, score: number): CareerStep[] {
  const retirement = 65;
  const start = 20;
  const career: CareerStep[] = [];
  if (age < start) return career;
  const identity = hash(seed ^ Math.imul(child.born + 1, 83653));
  const lane = identity % 16;
  const stageRoles = identity % 3 === 0 ? ["Membre d’un groupe local", "Musique de tournée", "Rockstar"]
    : ["Musicien de studio", "Musique de scène", "Composition et production musicale"];
  const fame = hash(identity ^ 8293) % 7 === 0;
  let next = start;
  let sector: string | undefined;
  let lastTitle: string | undefined;
  for (let step = 0; next <= Math.min(age, retirement - 1); step++) {
    const roll = hash(identity ^ Math.imul(step + 1, 73931));
    let entry: CareerStep;
    if (lane === 0 && step <= 2) {
      const known = fame && step >= 1;
      const title = step === 2 && !known && stageRoles[2] === "Rockstar" ? "Production musicale indépendante" : stageRoles[step];
      entry = { age: next, title, profile: known ? "Artiste connu du grand public" : step === 0 ? "Débuts sur la scène locale" : "Carrière indépendante" };
    } else if (lane === 1 && step % 3 === 1) {
      entry = { age: next, title: independentRoles[roll % independentRoles.length], profile: "À son compte" };
    } else if (lane === 2 && step % 3 !== 2) {
      entry = { age: next, title: creativeRoles[roll % creativeRoles.length], profile: roll % 11 === 0 ? "Travail reconnu du grand public" : "Parcours créatif" };
    } else {
      const candidates = occupations.filter(role => role.title !== lastTitle && (step > 0 || !role.qualified || score >= 65));
      const sameSector = candidates.filter(role => role.sector === sector);
      const selection = sameSector.length && roll % 3 !== 0 ? sameSector : candidates;
      const role = selection[roll % selection.length];
      entry = { age: next, title: role.title, profile: sector ? role.sector === sector ? "Évolution dans le même secteur" : "Reconversion" : role.sector };
      sector = role.sector;
    }
    if (entry.title !== lastTitle) career.push(entry);
    lastTitle = entry.title;
    next += 4 + roll % 6;
  }
  if (age >= retirement) career.push({ age: retirement, title: "Retraite" });
  return career;
}
