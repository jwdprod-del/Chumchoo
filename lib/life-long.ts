import type { Entry } from "./life-adult";
import { mortgageMonth } from "./life-property";

export const retirementAge = 65;
export const lastAge = 105;
export const debtLimit = -5000;

export const transportPlans = {
  bus: { name: "Bus", running: 45, price: 0, deposit: 0, payment: 0, months: 0, buyout: 0 },
  train: { name: "Train", running: 78, price: 0, deposit: 0, payment: 0, months: 0, buyout: 0 },
  bike: { name: "Vélo", running: 12, price: 360, deposit: 60, payment: 28, months: 12, buyout: 0 },
  scooter: { name: "Scooter", running: 68, price: 1500, deposit: 250, payment: 58, months: 24, buyout: 0 },
  car: { name: "Voiture", running: 148, price: 5200, deposit: 900, payment: 125, months: 36, buyout: 650 },
};

export type Transport = { kind: keyof typeof transportPlans; remaining: number; lease?: boolean };
export type Child = { name: string; born: number; privateSchool?: boolean; unwell?: boolean; schoolScore?: number };
export type Home = { remaining: number; payment: number; price: number; listing?: number; upkeep?: number; balance?: number };
export type LongLife = {
  clothes: number;
  warnedAt?: number;
  transport?: Transport;
  home?: Home;
  children: Child[];
  arrival?: number;
  fitness: number;
  tobacco: number;
  alcohol: number;
  exposures: number;
  condition?: "respiratoire" | "cardiaque" | "chronique";
  care?: "home" | "residence";
  negativeMonths: number;
  yetiFriend?: boolean;
  yetiInvitationSeen?: boolean;
};

export function longState(stored?: LongLife): LongLife {
  return stored ?? { clothes: 90, children: [], fitness: 35, tobacco: 0, alcohol: 0, exposures: 0, negativeMonths: 0 };
}

export const childAge = (child: Child, week: number) => Math.floor((week - child.born) / 48);
export const alcoholLabel = (value: number) => value >= 6 ? "Dépendance simulée" : value >= 3 ? "Fréquent" : value ? "Occasionnel" : "Aucune habitude";
export const physique = (value: number) => value >= 75 ? "Musclé" : value >= 55 ? "Sportif" : value >= 32 ? "Actif" : "Peu actif";

export function evolveLong(previous: LongLife, change: Partial<LongLife> | undefined, week: number) {
  const next = { ...previous, ...change };
  if (week % 3 === 2 && change?.clothes === undefined) next.clothes = Math.max(0, next.clothes - 1);
  if (week % 8 === 7 && change?.fitness === undefined) next.fitness = Math.max(0, next.fitness - 1);
  next.exposures += Number(next.tobacco >= 3) + Number(next.alcohol >= 5);
  return next;
}

export function extendedCharges(long: LongLife, week: number): { entries: Entry[]; next: LongLife } {
  const entries: Entry[] = [];
  const charge = (label: string, expense: number) => { if (expense) entries.push({ label, amount: -expense }); };
  const next = { ...long };
  const { transport, home, condition, care } = long;
  if (transport) {
    const plan = transportPlans[transport.kind];
    charge(transport.kind === "bus" || transport.kind === "train" ? "Abonnement " + plan.name.toLowerCase() : plan.name + " · usage et entretien", plan.running);
    if (transport.remaining > 0) {
      charge((transport.lease ? "Leasing · " : "Financement · ") + plan.name.toLowerCase(), plan.payment);
      const remaining = transport.remaining - 1;
      next.transport = { ...transport, remaining };
    }
  }
  if (home) {
    if (care !== "residence") charge("Entretien et charges de propriétaire", home.upkeep ?? 95);
    if (home.remaining > 0) {
      const { payment, nextHome } = mortgageMonth(home);
      charge("Mensualité du prêt immobilier", payment);
      next.home = nextHome;
    }
  }
  const minors = long.children.filter(child => childAge(child, week) < 18);
  charge("Enfants · alimentation", minors.reduce((sum, child) => sum + (childAge(child, week) < 3 ? 110 : 145), 0));
  charge("Enfants · vêtements et fournitures", minors.reduce((sum, child) => sum + (childAge(child, week) < 3 ? 38 : 55), 0));
  charge("École · cantine et frais scolaires", minors.reduce((sum, child) => sum + (childAge(child, week) >= 3 ? child.privateSchool ? 205 : 40 : 0), 0));
  charge("Tabac", long.tobacco * 22);
  charge("Alcool · consommation régulière", long.alcohol * 14);
  charge("Soins de la maladie " + (condition ?? ""), condition ? 62 : 0);
  charge("Aide à domicile", care === "home" ? 280 : 0);
  charge("Maison de retraite", care === "residence" ? 1750 : 0);
  return { entries, next };
}
