import type { AdultLife } from "./life-adult";
import { isBirthdayWeek } from "./life-calendar";
import type { Life } from "./life-game";
import type { Transport } from "./life-long";
import { hash } from "./life-social";

export type Family = { means: "modest" | "middle" | "affluent"; bond: number; canHelp: boolean };
export const familyLabels: Record<Family["means"], string> = {
  modest: "Revenus modestes", middle: "Classe moyenne", affluent: "Famille aisée",
};

export function familyAtBirth(seed: number): Family {
  const income = hash(seed ^ 72581) % 100;
  const means = income < 30 ? "modest" : income < 82 ? "middle" : "affluent";
  const chanceOfHelp = means === "modest" ? 22 : means === "middle" ? 60 : 84;
  return { means, bond: 12 + hash(seed ^ 72583) % 87, canHelp: hash(seed ^ 72589) % 100 < chanceOfHelp };
}

export function parentalHelp(life: Life, family: Family) {
  return life.age < 66 && family.bond >= 45 && family.canHelp;
}

type Gift = { from: string; description: string; cash?: number; car?: true };
const keepsakes = ["un livre", "un album photo", "une boîte de chocolats", "une plante"];

export function birthdayGifts(life: Life, state: AdultLife, transport?: Transport): Gift[] | undefined {
  if (!life.birthDate || !isBirthdayWeek(life.birthDate, state.week)) return;
  const family = life.family ?? familyAtBirth(life.seed);
  const annualSeed = life.seed ^ Math.imul(state.week + 1, 58391);
  const gifts: Gift[] = [];
  for (const friend of state.social?.friends ?? []) {
    const draw = hash(annualSeed ^ friend.person.seed);
    if (friend.strength < 22 || draw % 100 >= Math.min(96, friend.strength + 19)) continue;
    gifts.push(friend.strength > 55 && draw % 4 === 0
      ? { from: friend.person.name, description: "une enveloppe", cash: 20 + draw % 26 }
      : { from: friend.person.name, description: keepsakes[draw % keepsakes.length] });
  }
  const partner = state.social?.partner;
  if (partner && partner.status !== "separated" && partner.strength >= 35) {
    gifts.push({ from: partner.person.name, description: "un cadeau choisi pour toi" });
  }

  const parentDraw = hash(annualSeed ^ 78371) % 100;
  if (life.age < 66 && family.bond >= 25 && parentDraw < family.bond - 8) {
    const hasBudget = parentalHelp(life, family);
    const canAcceptCar = !transport || transport.kind === "bus" || transport.kind === "train";
    if (hasBudget && family.means === "affluent" && family.bond >= 67 && life.age <= 35
      && canAcceptCar && !state.birthdayCarReceived && parentDraw < 9) {
      gifts.push({ from: "Tes parents", description: "une voiture offerte, avec les frais d’usage à prévoir", car: true });
    } else if (hasBudget && parentDraw % 4 !== 0) {
      const cash = family.means === "modest" ? 10 + parentDraw % 21
        : family.means === "middle" ? 40 + parentDraw : 120 + parentDraw * 4;
      gifts.push({ from: "Tes parents", description: "une enveloppe", cash });
    } else {
      gifts.push({ from: "Tes parents", description: "un petit cadeau" });
    }
  }
  return gifts;
}
