import { adultState, previewExpenses } from "./life-adult";
import { compatibleCommutes, currentCommute, needsWorkCommute, selectCommute } from "./life-commute";
import { applyExpensePlans, expenseOptions, foodBudget, reviewableExpenses, type ExpensePlans } from "./life-expenses";
import { availableParents, familyFor } from "./life-family";
import { payWardrobeRepair } from "./life-furniture";
import type { Life } from "./life-game";
import { longState } from "./life-long";
import { activeFoodPlan, mealMonth } from "./life-meals";

const monthlyCosts = (life: Life) => -previewExpenses(life).charges.reduce((total, entry) => total + entry.amount, 0);
const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });

export function optimizeDebtBudget(life: Life) {
  const state = adultState(life);
  const family = familyFor(life);
  const contact = availableParents(life, family)[0]?.name ?? state.social?.friends[0]?.person.name
    ?? family.background.siblings[0]?.name ?? "Un conseiller du quartier";
  const long = longState(state.long);
  const adjustable = reviewableExpenses(life, long);
  const changes: string[] = [];
  const requested: ExpensePlans = {};
  for (const { key } of adjustable) {
    requested[key] = expenseOptions[key].plans.length - 1;
    if (requested[key] !== (state.expensePlans?.[key] ?? 0)) changes.push(expenseOptions[key].label.toLowerCase());
  }
  let next: Life & { adult: ReturnType<typeof adultState> } = { ...life, adult: { ...state, debtHandledWeek: state.week, expensePlans: applyExpensePlans(state.expensePlans, requested, adjustable) } };
  const month = mealMonth(state.week) + Number(state.mealPlan?.month === mealMonth(state.week));
  const plan = activeFoodPlan(state.foodPlan, month);
  if (plan && long.care !== "residence" && (plan.style !== "budget" || plan.base > foodBudget(next))) {
    next.adult.foodPlan = { ...plan, style: "budget", base: Math.min(plan.base, foodBudget(next)) };
    changes.push("forfait repas économique");
  }

  const commute = currentCommute(life, long);
  if (needsWorkCommute(life, state)) {
    const alternatives = compatibleCommutes(life, long).map(route => {
      const updated = selectCommute(next, next.adult, route.mode);
      return { route, updated, cost: monthlyCosts(updated) };
    }).sort((a, b) => a.cost - b.cost || a.route.minutes - b.route.minutes);
    const best = alternatives[0];
    if (best && best.route.mode !== commute.mode && (commute.reason || best.cost < monthlyCosts(next))) {
      next = { ...best.updated, adult: adultState(best.updated) };
      changes.push("trajet travail · " + best.route.label + " (" + best.route.minutes + " min)");
    }
  }

  const savings = monthlyCosts(life) - monthlyCosts(next);
  const repaired = long.clothes <= 22 && savings > 0 ? payWardrobeRepair(next, next.adult) : next;
  if (repaired !== next) changes.push("tenue réparée pour " + euros.format(next.cash - repaired.cash));
  const message = changes.length
    ? contact + " a ajusté ton budget. " + euros.format(savings) + " d’économies estimées au prochain bilan. Changements · " + changes.join(", ") + "."
    : contact + " a revu ton budget. Aucun réglage moins cher n’a été trouvé.";
  return { life: { ...repaired,
    journal: [{ age: life.age, week: state.week, eventId: "debt-review", event: "Budget optimisé", choice: "Demander un coup de main", note: message, change: repaired.cash - life.cash }, ...life.journal],
  }, message };
}
