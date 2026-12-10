import { debtLimit, evolveLong, extendedCharges, lastAge, longState, retirementAge, type LongLife } from "./life-long";
import { startAtAdultAge, startingAge, type Life } from "./life-game";
import { adultEvents, pets } from "./life-weekly-events";
import type { AdultContext, WeeklyChoice } from "./life-weekly-choice";
import { advanceSocial, partnerSalary, sharesHousehold, socialState, type SocialState } from "./life-social";

export const weeksPerMonth = 4;
const monthsPerYear = 12;
const overdraftLimit = -350;

export type Employment = { status: "working" | "looking"; weeksWithoutWork: number };
export type PetKind = "chat" | "chien" | "lapin";
export type Pet = { kind: PetKind; health: number };
export type Trip = { name: string; due: number; transport: number; stay: number; other: number };
export type Entry = { label: string; amount: number };
export type Statement = { month: number; opening: number; entries: Entry[]; closing: number };
export type AdultLife = {
  week: number;
  opening: number;
  spend: Entry[];
  wages: number;
  pension?: number;
  long?: LongLife;
  benefits: number;
  partnerWages?: number;
  sharedCosts?: number;
  social?: SocialState;
  work: Employment;
  pet?: Pet;
  trip?: Trip;
  stress: number;
  health: "stable" | "support" | "recovery";
  recent: string[];
  lastStatement?: Statement;
  acknowledgedMonth?: number;
  ended?: "accident" | "life" | "debt";
  ending?: string;
};

export function adultState(life: Life): AdultLife {
  return life.adult ?? {
    week: (Math.max(life.age, startingAge) - startingAge) * monthsPerYear * weeksPerMonth,
    opening: life.cash, spend: [], wages: 0, benefits: 0,
    work: { status: "working", weeksWithoutWork: 0 },
    stress: 0, health: "stable", recent: [],
  };
}

export function calendar(week: number) {
  return { month: Math.floor(week / weeksPerMonth) + 1, weekInMonth: week % weeksPerMonth + 1 };
}

export function monthCharges(life: Life, expanded = longState(life.adult?.long)): Entry[] {
  const scale = life.bills / 650;
  const basics = [
    { label: "Électricité", amount: Math.round(55 * scale) },
    { label: "Eau", amount: Math.round(20 * scale) },
    { label: "Gaz", amount: Math.round(38 * scale) },
    { label: "Courses alimentaires", amount: Math.round(265 * scale) },
    { label: "Transport quotidien", amount: Math.round(88 * scale) },
    { label: "Téléphone et Internet", amount: Math.round(37 * scale) },
    { label: "Assurance et frais courants", amount: Math.round(72 * scale) },
  ];
  const other = life.bills - basics.reduce((sum, entry) => sum + entry.amount, 0);
  const costs = basics.filter(entry => {
    if (expanded.transport && entry.label === "Transport quotidien") return false;
    return expanded.care !== "residence" || ["Transport quotidien", "Téléphone et Internet", "Assurance et frais courants"].includes(entry.label);
  });
  return [
    ...(!expanded.home && expanded.care !== "residence" ? [{ label: "Loyer", amount: -life.rent }] : []),
    ...costs.map(entry => ({ ...entry, amount: -entry.amount })),
    ...(expanded.care !== "residence" ? [{ label: "Entretien et hygiène", amount: -other }] : []),
  ];
}

function randomBetween(seed: number, week: number, salt: number) {
  let value = seed ^ Math.imul(week + 1, 0x9e3779b1) ^ salt;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
}

export function situation(life: Life) {
  const state = adultState(life);
  return adultEvents({
    life, state, month: calendar(state.week).month,
    draw: salt => randomBetween(life.seed, state.week, salt),
  });
}

export function choiceBlocked(life: Life, choice: WeeklyChoice) {
  return Boolean(!choice.essential && choice.cost && life.cash - choice.cost < overdraftLimit);
}

const score = (value: number) => Math.min(100, Math.max(0, value));

export function takeWeek(savedLife: Life, option: number): Life {
  const life = startAtAdultAge(savedLife);
  const state = adultState(life);
  if (state.ended || life.age >= lastAge) return life;
  const event = situation(life);
  const choice = event.options[option];
  if (!choice || choiceBlocked(life, choice)) return life;
  const when = calendar(state.week);
  const context: AdultContext = { life, state, month: when.month, draw: salt => randomBetween(life.seed, state.week, salt) };
  const effect = choice.resolve?.(context);
  const cost = effect?.cost ?? choice.cost ?? 0;
  const immediate = (effect?.income ?? 0) - cost;
  const spend = immediate === 0 ? state.spend : [...state.spend, { label: effect?.label ?? choice.expense ?? event.title, amount: immediate }];
  let cash = life.cash + immediate;
  const previous = state.work;
  const retired = life.age >= retirementAge;
  const employed = !retired && previous.status === "working";
  const work = effect?.work ?? {
    status: previous.status,
    weeksWithoutWork: employed ? 0 : previous.weeksWithoutWork + 1,
  };
  // Wages and assistance accrued this week are added to the balance at month-end.
  const previousPartner = state.social?.partner;
  const sharing = previousPartner && sharesHousehold(previousPartner);
  const partnerWages = (state.partnerWages ?? 0) + (sharing ? Math.round(partnerSalary(previousPartner.person) * (retired ? 0.7 : 1)) / weeksPerMonth : 0);
  const sharedCosts = (state.sharedCosts ?? 0) + (sharing ? (315 + Math.round(life.rent * 0.18)) / weeksPerMonth : 0);
  const social = advanceSocial(effect?.social ?? socialState(state.social), state.week);
  const wages = state.wages + (employed ? life.pay / weeksPerMonth : 0);
  const pension = (state.pension ?? 0) + (retired ? Math.round(life.pay * 0.7) / weeksPerMonth : 0);
  const benefits = state.benefits + (!retired && !employed && previous.weeksWithoutWork >= 1 && previous.weeksWithoutWork <= 24
    ? Math.round(life.pay * 0.55) / weeksPerMonth : 0);
  const pet = effect?.pet === null ? undefined : effect?.pet ?? state.pet;
  const trip = effect?.trip === null ? undefined : effect?.trip ?? state.trip;
  const stressed = cash < 0 || (!retired && work.status === "looking");
  const stress = score(state.stress + (stressed ? 7 : -4) + (effect?.stress ?? 0));
  const well = score(life.well + (choice.well ?? 0) + (effect?.well ?? 0) - (stressed ? 2 : 0));
  const nextLife = { ...life, job: effect?.job ?? life.job, pay: effect?.pay ?? life.pay, rent: effect?.rent ?? life.rent };
  const adult: AdultLife = {
    ...state, week: state.week + 1, spend, work, wages, benefits, pension, partnerWages, sharedCosts, social: social.next, pet, trip, stress,
    health: effect?.health ?? state.health, ended: effect?.ended, ending: effect?.ending,
    long: evolveLong(longState(state.long), effect?.long, state.week),
    recent: [event.id, ...state.recent].slice(0, 7),
  };
  let note = [effect?.note ?? choice.note, ...social.notices].join(" ");
  if (when.weekInMonth === weeksPerMonth && !adult.ended) {
    const expanded = longState(adult.long);
    const additional = extendedCharges(expanded, state.week);
    const recurring = [...monthCharges(nextLife, expanded), ...additional.entries];
    adult.long = additional.next;
    if (sharedCosts) recurring.push({ label: "Charges supplémentaires du foyer", amount: -sharedCosts });
    if (pet) recurring.push({ label: "Alimentation et entretien · " + pet.kind, amount: -pets[pet.kind][1] });
    if (trip && trip.due === when.month) {
      recurring.push({ label: "Vacances · transport", amount: -trip.transport }, { label: "Vacances · hébergement", amount: -trip.stay }, { label: "Vacances · repas et sorties", amount: -trip.other });
      adult.trip = undefined;
      note += " Le départ en vacances figure dans le bilan du mois.";
    }
    const income = [
      { label: "Paye du mois", amount: wages },
      { label: "Pension de retraite simulée", amount: pension },
      { label: "Allocation chômage simulée", amount: benefits },
      ...(partnerWages ? [{ label: retired ? "Pension du conjoint" : "Salaire du conjoint", amount: partnerWages }] : []),
    ];
    cash += [...income, ...recurring].reduce((sum, entry) => sum + entry.amount, 0);
    if (cash < 0) {
      const fee = Math.min(12, 4 + Math.floor(-cash / 100));
      cash -= fee;
      recurring.push({ label: "Frais de découvert simulés", amount: -fee });
    }
    adult.long.negativeMonths = cash < 0 ? expanded.negativeMonths + 1 : 0;
    if (adult.long.negativeMonths >= 3 && cash <= debtLimit) {
      adult.ended = "debt";
      adult.ending = "Perte du logement après plusieurs mois de déficit";
      note += " Le seuil de fin de partie est atteint.";
    }
    adult.lastStatement = { month: when.month, opening: state.opening, entries: [...income, ...recurring, ...spend], closing: cash };
    adult.opening = cash;
    adult.spend = [];
    adult.wages = 0;
    adult.benefits = 0;
    adult.pension = 0;
    adult.partnerWages = 0;
    adult.sharedCosts = 0;
  }
  const age = startingAge + Math.floor(adult.week / (weeksPerMonth * monthsPerYear));
  if (age === retirementAge && !retired) note += " Tu passes à la retraite. Ta pension simulée commencera le mois prochain.";
  return {
    ...nextLife, adult, age, cash, well, skills: score(life.skills + (choice.skills ?? 0)),
    ties: score(life.ties + (choice.ties ?? 0)),
    journal: [{ age: life.age, week: state.week, event: event.title, note, change: cash - life.cash }, ...life.journal],
  };
}
