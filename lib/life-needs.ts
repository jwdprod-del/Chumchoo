import { recordHabit } from "./life-habits";
import { weeksPerMonth } from "./life-calendar";
import { longState } from "./life-long";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export type Needs = { food: number; sleep: number; energy: number; hardWeeks: number; ate?: number; rested?: number; slept?: number; paused?: number; energised?: number; consulted?: number; };
export const needsFor = (state: AdultLife) => state.needs ?? { food: 92, sleep: 91, energy: 93, hardWeeks: 0 };
const clamp = (n: number) => Math.min(100, Math.max(0, n));

export const mealRecovery = 50;
export const sleepRecovery = 50;
export const mealCost = 9;
export const restStressRecovery = 50;
export const pauseRecovery = 25;
export const spaCost = 100;
export type Care = "eat" | "rest";
export const largeMealCost = 18;
export const daySleepHunger = 20;
export const energyDrinkCost = 4;
export const yogaCost = 1750;
export const highStress = 80;
export const consultationCost = 28;
export const consultationRelief = 25;
export const yogaWeeks = 3 * weeksPerMonth;
export type Gauge = "food" | "sleep" | "energy" | "stress";
export type RecoveryAction = Care | "large-meal" | "sleep" | "nap" | "day-rest" | "pause" | "energy-drink" | "spa" | "yoga" | "doctor";

export function criticalGauges(needs: Needs, stress: number): Gauge[] {
  return [
    ...(needs.food <= 15 ? ["food" as const] : []),
    ...(needs.sleep <= 15 ? ["sleep" as const] : []),
    ...(needs.energy <= 20 ? ["energy" as const] : []),
    ...(stress >= highStress ? ["stress" as const] : []),
  ];
}

export const yogaActive = (state: AdultLife) => state.week < (state.yogaUntil ?? 0);

export function recoveryCost(action: RecoveryAction) {
  switch (action) {
    case "eat": return mealCost;
    case "large-meal": return largeMealCost;
    case "energy-drink": return energyDrinkCost;
    case "spa": return spaCost;
    case "yoga": return yogaCost;
    case "doctor": return consultationCost;
    default: return 0;
  }
}

export function canRecover(needs: Needs, week: number, cash: number, stress: number, action: RecoveryAction) {
  const cost = recoveryCost(action);
  const affordable = !cost || cash - cost >= (action === "spa" || action === "yoga" ? 0 : -350);
  if (!affordable) return false;
  const rested = needs.slept === week || needs.rested === week;
  switch (action) {
    case "eat":
    case "large-meal": return needs.food < 100;
    case "sleep": return !rested && needs.sleep < 100;
    case "nap": return !rested && (needs.sleep < 100 || needs.energy < 100);
    case "day-rest": return !rested && (needs.sleep < 100 || needs.energy < 100 || stress > 0);
    case "pause": return needs.paused !== week && needs.energy < 100;
    case "energy-drink": return needs.energised !== week && needs.energy < 100;
    case "spa":
    case "yoga": return stress > 0;
    case "doctor": return needs.consulted !== week && stress > 0;
    case "rest": return !rested && (needs.sleep < 100 || needs.energy < 100 || stress > 0);
  }
}

export function recoverNeeds(needs: Needs, week: number, action: Care): Needs {
  if (action === "eat") return { ...needs, food: clamp(needs.food + mealRecovery), hardWeeks: 0, ate: week };
  return { ...needs, food: clamp(needs.food - (needs.slept === week || needs.rested === week ? 0 : daySleepHunger)),
    sleep: clamp(needs.sleep + (needs.slept === week ? 0 : sleepRecovery)), energy: 100, hardWeeks: 0, rested: week };
}

export function careAction(life: Life, state: AdultLife, action: RecoveryAction) {
  const needs = needsFor(state);
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || !canRecover(needs, state.week, life.cash, state.stress, action)) return life;
  const cost = recoveryCost(action);
  const week = state.week;
  const long = longState(state.long);
  const recovered = { ...needs };
  let stress = state.stress;
  let yogaUntil = state.yogaUntil;
  let label = "";
  switch (action) {
    case "eat":
    case "large-meal":
      Object.assign(recovered, { food: clamp(needs.food + (action === "eat" ? mealRecovery : 100)), ate: week, hardWeeks: 0 });
      label = action === "eat" ? "Repas moyen" : "Gros repas";
      break;
    case "nap":
      Object.assign(recovered, { sleep: clamp(needs.sleep + 50), energy: clamp(needs.energy + 50), slept: week, hardWeeks: 0 });
      break;
    case "sleep":
    case "day-rest":
      Object.assign(recovered, { sleep: 100, energy: 100, food: clamp(needs.food - daySleepHunger), rested: week, hardWeeks: 0 });
      if (action === "day-rest") stress = 0;
      break;
    case "rest":
      Object.assign(recovered, recoverNeeds(needs, week, "rest"));
      stress = clamp(stress - restStressRecovery);
      break;
    case "pause":
      Object.assign(recovered, { energy: clamp(needs.energy + pauseRecovery), paused: week });
      break;
    case "energy-drink":
      Object.assign(recovered, { energy: clamp(needs.energy + Math.max(15, 35 - (long.caffeine ?? 0) * 2)), energised: week });
      label = "Boisson énergisante";
      break;
    case "spa":
      label = "Détente · spa";
      stress = 0;
      break;
    case "yoga":
      label = "Yoga · 3 mois";
      yogaUntil = week + yogaWeeks;
      stress = 0;
      break;
    case "doctor":
      label = "Consultation · soutien et suivi";
      stress = clamp(stress - consultationRelief);
      recovered.consulted = week;
      break;
  }
  if (yogaActive(state)) stress = 0;
  const spend = cost ? [...state.spend, { label, amount: -cost }] : state.spend;
  return { ...life, cash: life.cash - cost, well: clamp(life.well + (action === "rest" ? 6 : action === "eat" ? 4 : 0)), adult: { ...state, needs: recovered, stress, yogaUntil,
    long: action === "energy-drink" ? { ...long, ...recordHabit(long, "caffeine", week, 2) } : state.long,
    highStressWeeks: stress < 80 ? 0 : state.highStressWeeks, spend,
  } };
}

export function needsWeek(state: AdultLife, restedVacation: boolean, detained: boolean, practicing: boolean, care?: Care, meals: number[] = []) {
  const stored = needsFor(state);
  const initial = care && !detained ? recoverNeeds(stored, state.week, care) : stored;
  if (detained) return { ...initial, food: Math.max(70, initial.food), sleep: Math.max(64, initial.sleep),
    energy: Math.max(55, initial.energy), hardWeeks: 0 };
  const onerousWeek = initial.food < 20 || initial.sleep < 20;
  const ordinaryDrain = (state.week + 1) % 2 === 0;
  const food = meals.reduce((health, points) => clamp(health + points), clamp(initial.food - (ordinaryDrain && !restedVacation ? 4 : 0)));
  const sleep = clamp(initial.sleep - (ordinaryDrain && !restedVacation ? 4 : 0));
  const hardWeeks = food <= 8 && sleep <= 8 ? initial.hardWeeks + 1 : 0;
  const energyChange = hardWeeks > 1 ? -14 : restedVacation ? 8 : onerousWeek ? (ordinaryDrain ? -5 : 0) : practicing ? -1 : 3;
  const energy = Math.max(hardWeeks > 1 ? 0 : 10,
    initial.rested === state.week ? 100 : clamp(initial.energy + energyChange));
  return { ...initial, food, sleep, energy, hardWeeks };
}
