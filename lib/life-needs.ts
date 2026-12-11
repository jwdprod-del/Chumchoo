import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export type Needs = { food: number; sleep: number; energy: number; hardWeeks: number; ate?: number; rested?: number };
export const needsFor = (state: AdultLife) => state.needs ?? { food: 92, sleep: 91, energy: 93, hardWeeks: 0 };
const clamp = (n: number) => Math.min(100, Math.max(0, n));

export const mealRecovery = 50;
export const sleepRecovery = 50;
export const mealCost = 9;
export type Care = "eat" | "rest";

export function recoverNeeds(needs: Needs, week: number, action: Care): Needs {
  if (action === "eat") return { ...needs, food: clamp(needs.food + mealRecovery), hardWeeks: 0, ate: week };
  return { ...needs, sleep: clamp(needs.sleep + sleepRecovery), energy: 100, hardWeeks: 0, rested: week };
}

export function careAction(life: Life, state: AdultLife, action: Care) {
  const needs = needsFor(state);
  if (state.ended || state.justice?.case?.stage === "custody") return life;
  if (action === "eat" ? needs.ate === state.week || needs.food >= 100
    : needs.rested === state.week || needs.sleep >= 100 && needs.energy >= 100) return life;
  const cost = action === "eat" && life.cash - mealCost >= -350 ? mealCost : 0;
  const spend = cost ? [...state.spend, { label: "Repas supplémentaire", amount: -cost }] : state.spend;
  return { ...life, cash: life.cash - cost, well: clamp(life.well + (action === "rest" ? 6 : 4)), adult: { ...state, needs: recoverNeeds(needs, state.week, action), spend } };
}

export function needsWeek(state: AdultLife, restedVacation: boolean, detained: boolean, practicing: boolean, care?: Care) {
  const stored = needsFor(state);
  const initial = care && !detained ? recoverNeeds(stored, state.week, care) : stored;
  if (detained) return { ...initial, food: Math.max(70, initial.food), sleep: Math.max(64, initial.sleep),
    energy: Math.max(55, initial.energy), hardWeeks: 0 };
  const food = clamp(initial.food - 6);
  const sleep = clamp(initial.sleep - (restedVacation ? 2 : 7));
  const hardWeeks = food <= 8 && sleep <= 8 ? initial.hardWeeks + 1 : 0;
  const energy = Math.max(hardWeeks > 1 ? 0 : 10,
    initial.rested === state.week ? 100 : clamp(initial.energy + (hardWeeks > 1 ? -24 : food < 20 || sleep < 20 ? -9 : restedVacation ? 8 : practicing ? -1 : 3)));
  return { ...initial, food, sleep, energy, hardWeeks };
}
