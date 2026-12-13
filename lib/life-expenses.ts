import { activeFoodPlan, foodPlanPrice, foodPlans, mealMonth } from "./life-meals";
import type { Entry } from "./life-adult";
import type { Life } from "./life-game";
import type { LongLife } from "./life-long";

export const expenseOptions = {
  electricity: { label: "Électricité", plans: [{ name: "Usage habituel", rate: 1 }, { name: "Offre et usage économes", rate: 0.84 }, { name: "Réduire les usages non essentiels", rate: 0.72 }] },
  water: { label: "Eau", plans: [{ name: "Usage habituel", rate: 1 }, { name: "Réduire la consommation", rate: 0.82 }] },
  gas: { label: "Gaz", plans: [{ name: "Usage habituel", rate: 1 }, { name: "Offre et usage économes", rate: 0.85 }, { name: "Limiter les usages non essentiels", rate: 0.72 }] },
  food: { label: "Courses alimentaires", plans: [{ name: "Courses habituelles", rate: 1 }, { name: "Menus planifiés et marques distributeur", rate: 0.83 }, { name: "Cuisine maison et achats de saison", rate: 0.73 }] },
  phone: { label: "Téléphone", plans: [{ name: "Forfait habituel", rate: 1 }, { name: "Forfait mobile essentiel", rate: 0.57 }] },
  internet: { label: "Internet", plans: [{ name: "Box habituelle", rate: 1 }, { name: "Box seule, sans options", rate: 0.68 }] },
  hygiene: { label: "Entretien et hygiène", plans: [{ name: "Achats habituels", rate: 1 }, { name: "Produits essentiels et recharges", rate: 0.79 }] },
} as const;

export type ExpenseKey = keyof typeof expenseOptions;
export type ExpensePlans = Partial<Record<ExpenseKey, number>>;
export type TransportPlan = "default" | "bus" | "metro" | "train";
export type BudgetDraft = { plans: ExpensePlans; transport: TransportPlan };
type ReviewableExpense = { key: ExpenseKey; base: number };
type CostLine = Entry & { key?: ExpenseKey; base?: number };

function planRate(key: ExpenseKey, picked?: number) {
  return expenseOptions[key].plans[picked ?? 0]?.rate ?? 1;
}

export function foodBudget(life: Life) {
  return Math.round(Math.round(265 * life.bills / 650) * planRate("food", life.adult?.expensePlans?.food));
}

export function baseExpenses(life: Life, expanded: LongLife, billingWeek = life.adult?.week ?? 0): CostLine[] {
  const scale = life.bills / 650;
  const telephoneInternet = Math.round(37 * scale);
  const phone = Math.round(telephoneInternet * 0.32);
  const editable = (key: ExpenseKey, base: number): CostLine => ({
    key, label: expenseOptions[key].label, base,
    amount: -Math.round(base * planRate(key, life.adult?.expensePlans?.[key])),
  });
  const basics = [
    editable("electricity", Math.round(55 * scale)),
    editable("water", Math.round(20 * scale)),
    editable("gas", Math.round(38 * scale)),
    editable("food", Math.round(265 * scale)),
    { label: "Transport quotidien", base: Math.round(88 * scale), amount: -Math.round(88 * scale) },
    editable("phone", phone),
    editable("internet", telephoneInternet - phone),
  ];
  // The old insurance estimate is replaced by the selected monthly premiums.
  const other = life.bills - Math.round(72 * scale) - basics.reduce((sum, entry) => sum + (entry.base ?? 0), 0);
  const costs = basics.filter(entry => {
    if (entry.key === "food" && life.adult?.mealPlan && life.adult.mealPlan.month === mealMonth(billingWeek)) return false;
    if (expanded.transport && !entry.key) return false;
    return expanded.care !== "residence" || !entry.key || ["phone", "internet"].includes(entry.key);
  });
  const month = mealMonth(billingWeek);
  const plan = activeFoodPlan(life.adult?.foodPlan, month);
  const budgetCosts = plan && life.adult?.mealPlan?.month !== month
    ? costs.map(entry => entry.key === "food" ? {
      label: "Courses · forfait " + foodPlans[plan.style].label.toLowerCase(), amount: -foodPlanPrice(plan.base, plan.style, month - plan.start),
    } : entry)
    : costs;
  return [
    ...(!expanded.home && expanded.care !== "residence" ? [{ label: "Loyer", amount: -life.rent }] : []),
    ...budgetCosts,
    ...(expanded.care !== "residence" ? [editable("hygiene", other)] : []),
  ];
}

export function reviewableExpenses(life: Life, expanded: LongLife): ReviewableExpense[] {
  return baseExpenses(life, expanded).flatMap(({ key, base }) => key && base !== undefined ? [{ key, base }] : []);
}

export function canChangeTransport(long: LongLife) {
  return !long.transport || long.transport.kind === "bus" || long.transport.kind === "metro" || long.transport.kind === "train";
}

export function applyExpensePlans(current: ExpensePlans | undefined, requested: ExpensePlans, lines: ReviewableExpense[]) {
  const plans = { ...current };
  for (const { key } of lines) {
    const picked = requested[key];
    if (picked !== undefined && Number.isInteger(picked) && picked >= 0 && picked < expenseOptions[key].plans.length) {
      plans[key] = picked;
    }
  }
  return plans;
}
