import { weeksPerMonth, weeksPerYear } from "./life-calendar";
import { longState } from "./life-long";
import type { AdultLife } from "./life-adult";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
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

const bills = [
  ["Une grosse régularisation imprévue", "Une ancienne dépense restée en suspens est confirmée. La somme est due et doit être réglée maintenant.", "Régularisation exceptionnelle"],
  ["Les frais d’un déménagement d’urgence", "Le logement est temporairement inutilisable. Il faut payer le déménagement et un hébergement de secours.", "Déménagement et hébergement d’urgence"],
] as const;

const windfalls = [
  ["Un remboursement que tu n’attendais plus", "Le remboursement d’une ancienne dépense arrive enfin et te redonne un peu de marge.", "Remboursement inattendu"],
  ["Un trop-perçu rendu", "Une régularisation en ta faveur te rend une somme qui avait été prélevée en trop.", "Remboursement de trop-perçu"],
  ["Un remboursement oublié", "Une ancienne caution est retrouvée puis versée à ton personnage.", "Restitution d’une ancienne caution"],
] as const;

export function budgetSurprise({ life, state, draw }: AdultContext, major = false) {
  const { week, opening, lastBudgetSurprise } = state;
  if ((!major && week % weeksPerMonth !== 0) || lastBudgetSurprise !== undefined && week - lastBudgetSurprise < waitingPeriod) return;
  const roll = draw(28427);
  const variant = draw(28433);

  if (major && opening >= savingsThreshold && (state.reserveMonths ?? 0) >= 2 && roll < (hasLuck(life) ? .014 : .028)) {
    const [title, story, label] = bills[Math.floor(variant * bills.length)];
    const amount = Math.min(4800, Math.round(opening * (0.25 + 0.16 * draw(28439)) / 25) * 25);
    return event(budgetSurpriseId, title, story,
      pay("Régler la dépense obligatoire", amount, "Tu puises dans ta réserve pour régler cette dépense imprévue.", {
        expense: label, essential: true,
      }));
  }

  if (!major && opening < 0 && recentDeficits(state).filter(Boolean).length >= 2 && roll < (hasLuck(life) ? .043 : .021)) {
    const [title, story, label] = windfalls[Math.floor(variant * windfalls.length)];
    const amount = 100 + Math.floor(draw(28439) * 15) * 25;
    return event(budgetSurpriseId, title, story,
      decide("Encaisser " + amount + " €", "Cette rentrée d’argent imprévue est inscrite dans le bilan du mois.", {
        resolve: () => ({ income: amount, label }),
      }));
  }
}
