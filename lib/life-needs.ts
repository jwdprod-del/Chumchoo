import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export type Needs = { food: number; sleep: number; energy: number; hardWeeks: number; ate?: number; rested?: number };
export const needsFor = (state: AdultLife) => state.needs ?? { food: 92, sleep: 91, energy: 93, hardWeeks: 0 };
const clamp = (n: number) => Math.min(100, Math.max(0, n));

export function careAction(life: Life, state: AdultLife, action: "eat" | "rest") {
  const needs = needsFor(state);
  if (state.ended || state.justice?.case?.stage === "custody") return life;
  if (action === "eat") {
    if (needs.ate === state.week || life.cash - 9 < -350) return life;
    return { ...life, cash: life.cash - 9, adult: { ...state, needs: { ...needs, food: clamp(needs.food + 36), ate: state.week },
      spend: [...state.spend, { label: "Repas supplémentaire", amount: -9 }] } };
  }
  if (needs.rested === state.week) return life;
  return { ...life, adult: { ...state, needs: { ...needs, sleep: clamp(needs.sleep + 44), energy: clamp(needs.energy + 26),
    food: clamp(needs.food - 8), rested: state.week } } };
}

export function needsWeek(state: AdultLife, restedVacation: boolean, detained: boolean, practicing: boolean) {
  const initial = needsFor(state);
  if (detained) return { ...initial, food: Math.max(70, initial.food), sleep: Math.max(64, initial.sleep),
    energy: Math.max(55, initial.energy), hardWeeks: 0 };
  const food = clamp(initial.food - 6);
  const sleep = clamp(initial.sleep - (restedVacation ? 2 : 7));
  const hardWeeks = food <= 8 && sleep <= 8 ? initial.hardWeeks + 1 : 0;
  const energy = Math.max(hardWeeks > 1 ? 0 : 10,
    clamp(initial.energy + (hardWeeks > 1 ? -24 : food < 20 || sleep < 20 ? -9 : restedVacation ? 8 : practicing ? -1 : 3)));
  return { ...initial, food, sleep, energy, hardWeeks };
}
