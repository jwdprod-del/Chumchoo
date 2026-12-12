import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export type Needs = { food: number; sleep: number; energy: number; hardWeeks: number; ate?: number; rested?: number; slept?: number; paused?: number };
export const needsFor = (state: AdultLife) => state.needs ?? { food: 92, sleep: 91, energy: 93, hardWeeks: 0 };
const clamp = (n: number) => Math.min(100, Math.max(0, n));

export const mealRecovery = 50;
export const sleepRecovery = 50;
export const mealCost = 9;
export const restStressRecovery = 50;
export const pauseRecovery = 25;
export const spaCost = 100;
export type Care = "eat" | "rest";
export type RecoveryAction = Care | "sleep" | "pause" | "spa";

export function canRecover(needs: Needs, week: number, cash: number, stress: number, action: RecoveryAction) {
  switch (action) {
    case "eat": return needs.ate !== week && needs.food < 100;
    case "sleep": return needs.slept !== week && needs.rested !== week && needs.sleep < 100;
    case "pause": return needs.paused !== week && needs.energy < 100;
    case "spa": return cash >= spaCost && stress > 0;
    case "rest": return needs.rested !== week && (needs.sleep < 100 || needs.energy < 100 || stress > 0);
  }
}

export function recoverNeeds(needs: Needs, week: number, action: Care): Needs {
  if (action === "eat") return { ...needs, food: clamp(needs.food + mealRecovery), hardWeeks: 0, ate: week };
  return { ...needs, sleep: clamp(needs.sleep + (needs.slept === week ? 0 : sleepRecovery)), energy: 100, hardWeeks: 0, rested: week };
}

export function careAction(life: Life, state: AdultLife, action: RecoveryAction) {
  const needs = needsFor(state);
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || !canRecover(needs, state.week, life.cash, state.stress, action)) return life;
  const cost = action === "spa" ? spaCost : action === "eat" && life.cash - mealCost >= -350 ? mealCost : 0;
  const spend = cost ? [...state.spend, { label: action === "spa" ? "Détente · spa" : "Encas", amount: -cost }] : state.spend;
  const recovered = action === "eat" || action === "rest" ? recoverNeeds(needs, state.week, action)
    : action === "sleep" ? { ...needs, sleep: clamp(needs.sleep + sleepRecovery), slept: state.week, hardWeeks: 0 }
    : action === "pause" ? { ...needs, energy: clamp(needs.energy + pauseRecovery), paused: state.week }
    : needs;
  const stress = action === "spa" ? 0 : action === "rest" ? clamp(state.stress - restStressRecovery) : state.stress;
  const well = clamp(life.well + (action === "rest" ? 6 : action === "eat" ? 4 : 0));
  return { ...life, cash: life.cash - cost, well, adult: { ...state, needs: recovered, stress, highStressWeeks: stress < 80 ? 0 : state.highStressWeeks, spend } };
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
