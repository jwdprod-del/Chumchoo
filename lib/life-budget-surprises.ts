import { weeksPerMonth, weeksPerYear } from "./life-calendar";
import { longState } from "./life-long";
import type { AdultLife } from "./life-adult";
import { decide, event, type AdultContext } from "./life-weekly-choice";
import { hasLuck } from "./life-luck";

export const budgetSurpriseId = "budget-surprise";
export const savingsThreshold = 6000;
const deficitWindow = 4;
const waitingPeriod = 2 * weeksPerYear;

export function recentDeficits(state: AdultLife) {
  return state.recentDeficits ?? Array<boolean>(Math.min(deficitWindow, longState(state.long).negativeMonths)).fill(true);
}

export function recordDeficit(state: AdultLife, cash: number) {
  return [cash < 0, ...recentDeficits(state)].slice(0, deficitWindow);
}

const windfalls = [
  ["Un remboursement que tu n’attendais plus", "Le remboursement d’une ancienne dépense arrive enfin et te redonne un peu de marge.", "Remboursement inattendu"],
  ["Un trop-perçu rendu", "Une régularisation en ta faveur te rend une somme qui avait été prélevée en trop.", "Remboursement de trop-perçu"],
  ["Un remboursement oublié", "Une ancienne caution est retrouvée puis versée à ton personnage.", "Restitution d’une ancienne caution"],
] as const;

export function budgetSurprise({ life, state, draw }: AdultContext) {
  const { week, opening, lastBudgetSurprise } = state;
  if (week % weeksPerMonth !== 0 || lastBudgetSurprise !== undefined && week - lastBudgetSurprise < waitingPeriod) return;
  if (opening >= 0 || recentDeficits(state).filter(Boolean).length < 2 || draw(28427) >= (hasLuck(life) ? .043 : .021)) return;

  const [title, story, label] = windfalls[Math.floor(draw(28433) * windfalls.length)];
  const amount = 100 + Math.floor(draw(28439) * 15) * 25;
  return event(budgetSurpriseId, title, story,
    decide("Encaisser " + amount + " €", "Cette rentrée d’argent imprévue est inscrite dans le bilan du mois.", {
      resolve: () => ({ income: amount, label }),
    }));
}
