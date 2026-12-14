import { needsFor, yogaActive } from "./life-needs";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export const sideJobs = [
  { title: "Figuration", description: "Une journée de tournage, entre prises et temps d’attente.", pay: 85, health: 4, sleep: 6, energy: 8, stress: 4 },
  { title: "Intérim à la journée", description: "Un renfort d’une journée pour aider une équipe débordée.", pay: 150, health: 8, sleep: 10, energy: 14, stress: 8 },
] as const;

export const nightShift = { pay: 220, cap: 10, stress: 26 };

export function takeDayJob(life: Life, state: AdultLife, job: typeof sideJobs[number]): Life {
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || state.debtHandledWeek === state.week
    || !sideJobs.includes(job)) return life;
  const needs = needsFor(state);
  return {
    ...life, cash: life.cash + job.pay,
    adult: {
      ...state, debtHandledWeek: state.week,
      needs: { ...needs, food: Math.max(0, needs.food - job.health), sleep: Math.max(0, needs.sleep - job.sleep),
        energy: Math.min(needs.energy, Math.max(1, needs.energy - job.energy)) },
      stress: yogaActive(state) ? 0 : Math.min(100, state.stress + job.stress),
      spend: [...state.spend, { label: job.title, amount: job.pay }],
    },
    journal: [{ age: life.age, week: state.week, eventId: "side-job", event: job.title, choice: "Faire la mission", note: job.description, change: job.pay }, ...life.journal],
  };
}
