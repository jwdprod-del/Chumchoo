import { ageWardrobe, type GarmentCondition } from "./life-furniture";
import type { Insurance, InsuranceClaim } from "./life-insurance";
import type { SavingsAccounts } from "./life-savings";
import { childClubGain, hobbies, hobbySkill } from "./life-leisure";
import type { CommuteMode } from "./life-commute";
import { easeHabits, type HabitWeeks } from "./life-habits";
import type { LotteryTicket } from "./life-lottery";
import type { Entry } from "./life-adult";
import { mortgageRate } from "./life-property";
import { settleInstallment, type Installment } from "./life-credit";
import { childCareShare, type Allowance, type Custody, type PersonalLoan } from "./life-support";
import type { License } from "./life-vehicles";
import { disciplines, type SkillLevels } from "./life-training";
import type { Driving } from "./life-driving";
import type { Investment, Taxes } from "./life-rentals";

export const retirementAge = 65;
export const lastAge = 105;
export const debtLimit = -5000;

export const transportPlans = {
  bus: { name: "Bus", running: 45, price: 0, deposit: 0, payment: 0, months: 0, buyout: 0 },
  metro: { name: "Métro", running: 58, price: 0, deposit: 0, payment: 0, months: 0, buyout: 0 },
  train: { name: "Train", running: 78, price: 0, deposit: 0, payment: 0, months: 0, buyout: 0 },
  bike: { name: "Vélo", running: 12, price: 360, deposit: 60, payment: 28, months: 12, buyout: 0 },
  scooter: { name: "Scooter", running: 68, price: 1500, deposit: 250, payment: 58, months: 24, buyout: 0 },
  moto: { name: "Moto", running: 106, price: 2400, deposit: 360, payment: 73, months: 36, buyout: 0 },
  car: { name: "Voiture", running: 148, price: 5200, deposit: 900, payment: 125, months: 36, buyout: 650 },
};

export type Transport = { kind: keyof typeof transportPlans; remaining: number; lease?: boolean; listing?: number; acquired?: number; label?: string; running?: number; payment?: number; balance?: number; rate?: number };
export type Child = { name: string; born: number; otherParent?: string; privateSchool?: boolean; unwell?: boolean; schoolScore?: number; skills?: SkillLevels; club?: { hobby: number; remaining: number } };
export type Home = Installment & { price: number; listing?: number; upkeep?: number };
export type LongLife = {
  clothes: number;
  garmentCondition?: Record<number, GarmentCondition>;
  starterOutfitRepairs?: number;
  insurance?: Insurance;
  insuranceClaims?: InsuranceClaim[];
  savings?: SavingsAccounts;
  warnedAt?: number;
  transport?: Transport;
  commuteMode?: CommuteMode;
  home?: Home;
  rental?: string;
  furniture?: number[];
  furnitureSince?: Record<number, number>;
  packInstalled?: boolean;
  personalLoans?: PersonalLoan[];
  bankCreditWeek?: number;
  hobby?: number;
  shopping?: number;
  custody?: Custody[];
  allowance?: Allowance;
  licenses?: License[];
  licenseExam?: { kind: License; due: number };
  driving?: Driving;
  investments?: Investment[];
  taxes?: Taxes;
  children: Child[];
  arrival?: number;
  fitness: number;
  tobacco: number;
  alcohol: number;
  gambling?: number;
  substances?: number;
  caffeine?: number;
  phone?: { model: number; broken: false | "screen" | "battery" };
  habitWeeks?: HabitWeeks;
  lotteryTicket?: LotteryTicket;
  exposures: number;
  condition?: "cancer" | "respiratoire" | "cardiaque" | "chronique";
  care?: "home" | "residence";
  negativeMonths: number;
  yetiFriend?: boolean;
  yetiInvitationSeen?: boolean;
};

export function longState(stored?: LongLife): LongLife {
  return stored ?? { clothes: 90, children: [], fitness: 35, tobacco: 0, alcohol: 0, exposures: 0, negativeMonths: 0 };
}

export const childAge = (child: Child, week: number) => Math.floor((week - child.born) / 48);
export const physique = (value: number) => value >= 75 ? "Musclé" : value >= 55 ? "Sportif" : value >= 32 ? "Actif" : "Peu actif";

export function evolveLong(previous: LongLife, change: Partial<LongLife> | undefined, week: number) {
  const next = easeHabits({ ...previous, ...change }, week);
  if (week % 3 === 2 && change?.clothes === undefined) Object.assign(next, ageWardrobe(next));
  if (week % 8 === 7 && change?.fitness === undefined) next.fitness = Math.max(0, next.fitness - 1);
  next.exposures += Number(next.tobacco >= 3) + Number(next.alcohol >= 5) + Number((next.substances ?? 0) >= 5);
  return next;
}

export function extendedCharges(long: LongLife, week: number): { entries: Entry[]; next: LongLife; notices: string[] } {
  const entries: Entry[] = [];
  const notices: string[] = [];
  const charge = (label: string, expense: number) => { if (expense) entries.push({ label, amount: -expense }); };
  const next = { ...long };
  const { transport, home, condition, care } = long;
  if (transport) {
    const plan = transportPlans[transport.kind];
    const name = transport.label ?? plan.name;
    charge(!plan.price ? "Abonnement " + plan.name.toLowerCase() : name + " · usage et entretien", transport.running ?? plan.running);
    if (transport.remaining > 0) {
      const month = settleInstallment({ ...transport, payment: transport.payment ?? plan.payment });
      charge((transport.lease ? "Leasing · " : "Financement · ") + name, month.payment);
      next.transport = month.next;
      if (!month.next.remaining) notices.push(transport.lease ? "Le leasing est terminé. L’option d’achat reste à décider." : "Crédit terminé. " + name + " t’appartient entièrement.");
    }
  }
  if (home) {
    if (care !== "residence") charge("Entretien et charges de propriétaire", home.upkeep ?? 95);
    if (home.remaining > 0) {
      const month = settleInstallment(home, mortgageRate);
      charge("Mensualité du prêt immobilier", month.payment);
      next.home = month.next;
      if (!month.next.remaining) notices.push("Crédit immobilier terminé. Ton logement t’appartient entièrement.");
    }
  }
  if (long.personalLoans?.length) next.personalLoans = long.personalLoans.flatMap(loan => {
    const month = settleInstallment(loan);
    charge("Remboursement · " + loan.lender, month.payment);
    if (month.next.remaining) return [month.next];
    notices.push("Le prêt de " + loan.lender + " est entièrement remboursé.");
    return [];
  });
  const hobby = hobbies[long.hobby ?? -1];
  if (hobby) charge("Abonnement loisir · " + hobby.label, hobby.cost);
  next.children = long.children.map(child => {
    const club = child.club;
    const activity = club && hobbies[club.hobby];
    if (!club || !activity || club.remaining <= 0) return child;
    charge("Club · " + child.name + " · " + activity.label, activity.cost);
    const skills = hobbySkill(child.skills ?? {}, activity.discipline, childClubGain);
    if (club.remaining === 1) notices.push(child.name + " termine son année au club. Niveau en " + disciplines[activity.discipline].label.toLowerCase() + " : " + skills[activity.discipline] + " points.");
    return { ...child, skills, club: club.remaining > 1 ? { ...club, remaining: club.remaining - 1 } : undefined };
  });
  const minors = long.children.filter(child => childAge(child, week) < 18);
  const share = (cost: (child: Child, age: number) => number) => Math.round(minors.reduce((sum, child) => sum + cost(child, childAge(child, week)) * childCareShare(long, child), 0));
  charge("Enfants · alimentation", share((_, age) => age < 3 ? 110 : 145));
  charge("Enfants · vêtements et fournitures", share((_, age) => age < 3 ? 38 : 55));
  charge("École · cantine et frais scolaires", share((child, age) => age >= 3 ? child.privateSchool ? 205 : 40 : 0));
  if (long.tobacco >= 3) charge("Tabac · consommation régulière", long.tobacco * 22);
  if (long.alcohol >= 3) charge("Alcool · consommation régulière", long.alcohol * 14);
  charge("Soins de la maladie " + (condition ?? ""), condition === "cancer" ? 95 : condition ? 62 : 0);
  charge("Aide à domicile", care === "home" ? 280 : 0);
  charge("Maison de retraite", care === "residence" ? 1750 : 0);
  return { entries, next, notices };
}
