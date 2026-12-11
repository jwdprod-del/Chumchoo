import { weeksPerYear } from "./life-calendar";
import { hash } from "./life-social";
import type { Pet } from "./life-adult";

export const petCatalog = {
  chat: { article: "un", label: "Chat", adoption: 95, equipment: "Bac à litière et caisse", setup: 0, monthly: 28, cell: 3 },
  chien: { article: "un", label: "Chien", adoption: 180, equipment: "Panier et matériel de promenade", setup: 0, monthly: 52, cell: 0 },
  lapin: { article: "un", label: "Lapin", adoption: 70, equipment: "Enclos et abri", setup: 0, monthly: 23, cell: 6 },
  oiseau: { article: "un", label: "Oiseau", adoption: 45, equipment: "Cage, perchoirs et accessoires", setup: 115, monthly: 19, cell: 0 },
  poisson: { article: "un", label: "Poisson", adoption: 18, equipment: "Aquarium et filtre", setup: 145, monthly: 14, cell: 1 },
  tortue: { article: "une", label: "Tortue aquatique", adoption: 85, equipment: "Aquaterrarium, filtre et éclairage", setup: 285, monthly: 31, cell: 2 },
  serpent: { article: "un", label: "Serpent", adoption: 95, equipment: "Terrarium, chauffage et cachettes", setup: 235, monthly: 36, cell: 3 },
  lézard: { article: "un", label: "Lézard", adoption: 79, equipment: "Terrarium, chauffage et éclairage", setup: 250, monthly: 38, cell: 4 },
  araignée: { article: "une", label: "Araignée", adoption: 32, equipment: "Petit terrarium aménagé", setup: 65, monthly: 12, cell: 5 },
} as const;

export type PetKind = keyof typeof petCatalog;
export const petKinds = Object.keys(petCatalog) as PetKind[];

const lifespans: Record<PetKind, [number, number]> = {
  chat: [12, 17], chien: [10, 15], lapin: [8, 12], oiseau: [6, 12], poisson: [10, 20],
  tortue: [20, 30], serpent: [15, 20], lézard: [5, 10], araignée: [1, 2],
};

export function petTimeline(pet: Pet, seed: number, week: number) {
  const adopted = pet.portraitSeed ?? week;
  const random = hash(seed ^ Math.imul(adopted + 1, 52571) ^ Math.imul(petKinds.indexOf(pet.kind) + 1, 52579));
  const [min, max] = lifespans[pet.kind];
  const born = pet.born ?? adopted - random % Math.max(1, Math.floor(min * weeksPerYear * .27));
  const lifespan = min * weeksPerYear + hash(random ^ 52583) % ((max - min) * weeksPerYear + 1);
  return { born, deathWeek: pet.deathWeek ?? born + lifespan };
}

export function petFarewellCost(kind: PetKind) {
  if (kind === "chien" || kind === "chat") return 92;
  if (kind === "poisson" || kind === "araignée") return 12;
  return 38;
}

export function petNamePrompt(kind: PetKind) {
  return "Donne un nom à " + (petCatalog[kind].article === "une" ? "ta " : "ton ") + kind;
}
