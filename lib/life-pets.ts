import { weeksPerYear } from "./life-calendar";
import { hash } from "./life-social";
import type { Pet } from "./life-adult";

const ordinaryPets = {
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

export const fantasyPets = {
  frimousse: { label: "Frimousse des neiges", article: "une", equipment: "Enclos réfrigéré", setup: 420, monthly: 159, cell: 0, lifespan: [110, 165], checkup: 410, treatment: 1560, farewell: 240 },
  bullune: { label: "Bullune", article: "une", equipment: "Aquarium basse gravité", setup: 580, monthly: 218, cell: 1, lifespan: [28, 55], checkup: 590, treatment: 2350, farewell: 320 },
  coquille: { label: "Coquille cosmique", article: "une", equipment: "Terrarium à poussière d’étoiles", setup: 740, monthly: 275, cell: 2, lifespan: [180, 260], checkup: 870, treatment: 3600, farewell: 470 },
  braisillon: { label: "Braisillon", article: "un", equipment: "Nid ignifugé", setup: 310, monthly: 128, cell: 3, lifespan: [64, 112], checkup: 360, treatment: 1390, farewell: 180 },
} as const;

export const petCatalog = { ...ordinaryPets, ...fantasyPets };
export type PetKind = keyof typeof petCatalog;
export type FantasyPetKind = keyof typeof fantasyPets;
export const ordinaryPetKinds = Object.keys(ordinaryPets) as (keyof typeof ordinaryPets)[];
const petKinds = Object.keys(petCatalog) as PetKind[];

export function isFantasyPet(kind: PetKind): kind is FantasyPetKind {
  return Object.hasOwn(fantasyPets, kind);
}

const lifespans: Record<keyof typeof ordinaryPets, [number, number]> = {
  chat: [12, 17], chien: [10, 15], lapin: [8, 12], oiseau: [6, 12], poisson: [10, 20],
  tortue: [20, 30], serpent: [15, 20], lézard: [5, 10], araignée: [1, 2],
};

export function petTimeline(pet: Pet, seed: number, week: number) {
  const adopted = pet.portraitSeed ?? week;
  const random = hash(seed ^ Math.imul(adopted + 1, 52571) ^ Math.imul(petKinds.indexOf(pet.kind) + 1, 52579));
  const [min, max] = isFantasyPet(pet.kind) ? fantasyPets[pet.kind].lifespan : lifespans[pet.kind];
  const born = pet.born ?? adopted - random % Math.max(1, Math.floor(min * weeksPerYear * .27));
  const lifespan = min * weeksPerYear + hash(random ^ 52583) % ((max - min) * weeksPerYear + 1);
  return { born, deathWeek: pet.deathWeek ?? born + lifespan };
}

export function petFarewellCost(kind: PetKind) {
  if (isFantasyPet(kind)) return fantasyPets[kind].farewell;
  if (kind === "chien" || kind === "chat") return 92;
  if (kind === "poisson" || kind === "araignée") return 12;
  return 38;
}

export function petNamePrompt(kind: PetKind) {
  return "Donne un nom à " + (petCatalog[kind].article === "une" ? "ta " : "ton ")
    + (isFantasyPet(kind) ? fantasyPets[kind].label.toLowerCase() : kind);
}
