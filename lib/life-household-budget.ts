import { weeksPerYear } from "./life-calendar";
import type { AdultLife } from "./life-adult";
import { baseExpenses } from "./life-expenses";
import type { Life } from "./life-game";
import { childAge, longState, retirementAge, type LongLife } from "./life-long";
import { partnerSalary, sharesHousehold, socialIdentity, type Partner } from "./life-social";
import { skillBonus } from "./life-training";

export type HouseholdBudget = "separate" | "equal" | "income" | "pooled";
export const householdBudgetLabels: Record<HouseholdBudget, string> = {
  separate: "Chacun son budget", equal: "Charges communes à moitié",
  income: "Charges communes au prorata des revenus", pooled: "Mettre les revenus en commun",
};

export function filesTogether(partner?: Partner) {
  return partner?.status === "married" || partner?.status === "pacs";
}

export function householdBudget(partner?: Partner): HouseholdBudget {
  if (!partner || !sharesHousehold(partner)) return "separate";
  if (partner.budget === "pooled" && !filesTogether(partner)) return "income";
  return partner.budget ?? "income";
}

export function personalMonthlyIncome(life: Life, state: AdultLife) {
  return life.age >= retirementAge ? Math.round(life.pay * .7)
    : state.work.status === "working" ? life.pay + skillBonus(life.skills) : 0;
}

export function partnerMonthlyIncome(partner: Partner, week: number) {
  const age = socialIdentity(partner.person.seed, partner.person.meetingAge).age
    + Math.floor(Math.max(0, week - (partner.person.metWeek ?? partner.since)) / 48);
  return { monthly: Math.round(partnerSalary(partner.person) * (age >= retirementAge ? .7 : 1)), retired: age >= retirementAge };
}

export function householdShare(life: Life, state: AdultLife, partner = state.social?.partner) {
  const mode = householdBudget(partner);
  if (!partner || !sharesHousehold(partner)) return { mode, income: 0, contribution: 0, extra: 0, retired: false };
  const { monthly: income, retired } = partnerMonthlyIncome(partner, state.week);
  if (mode === "separate") return { mode, income, contribution: 0, extra: 0, retired };
  const long = longState(state.long);
  const extra = 315 + Math.round(life.rent * .18);
  const expenses = baseExpenses({ ...life, adult: state }, long, state.week);
  const shared = -expenses.filter(line => ["Loyer", "Électricité", "Eau", "Gaz", "Internet"].includes(line.label))
    .reduce((sum, line) => sum + line.amount, 0) + extra + (long.home?.payment ?? 0);
  const ownIncome = personalMonthlyIncome(life, state);
  const share = mode === "equal" ? .5 : income / Math.max(1, income + ownIncome);
  const contribution = mode === "pooled" ? income : Math.min(income, Math.round(shared * share));
  return { mode, income, contribution, extra, retired };
}

export function availableHouseholdIncome(life: Life, state: AdultLife) {
  const personal = personalMonthlyIncome(life, state);
  const partner = householdShare(life, state);
  return personal + Math.max(0, partner.contribution - partner.extra);
}

export function changeHouseholdBudget(life: Life, state: AdultLife, budget: HouseholdBudget): Life {
  const partner = state.social?.partner;
  if (!state.social || !partner || !sharesHousehold(partner) || !Object.hasOwn(householdBudgetLabels, budget) ||
    budget === "pooled" && !filesTogether(partner) || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  return { ...life, adult: { ...state, social: { ...state.social, partner: { ...partner, budget } } } };
}

export function dependentChildren(long: LongLife, week: number) {
  return Math.min(5, long.children.filter(child => childAge(child, week) >= 0 && childAge(child, week) < 18).reduce((sum, child) => {
    const custody = long.custody?.findLast(rule => rule.children.includes(child.born));
    return sum + (custody?.mode === "other" ? 0 : custody?.mode === "shared" ? .5 : 1);
  }, 0));
}

export function simulatedHouseholdTax(own: number, partnerIncome: number, partner: Partner | undefined, long: LongLife, week: number) {
  const joint = filesTogether(partner);
  const earned = Math.max(0, own);
  const other = joint ? Math.max(0, partnerIncome) : 0;
  const total = earned + other;
  const children = dependentChildren(long, week);
  const baseTax = total * .10;
  const childDiscount = Math.min(baseTax * .05 * children, 480 * children / weeksPerYear);
  const combined = baseTax * (joint ? .85 : 1) - childDiscount;
  const owed = householdBudget(partner) === "pooled" && joint ? combined : combined * earned / (total || 1);
  return { owed, combined };
}
