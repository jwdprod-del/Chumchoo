import { menuTiers, newMenus, type Menu } from "./life-menu-catalog";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { weeksPerMonth } from "./life-calendar";
import { longState } from "./life-long";

export const mealDays = 30;
const proteins = [["Poulet rôti", 150], ["Bœuf haché", 175], ["Filet de poisson blanc", 169], ["Œufs", 53], ["Lentilles", 37]] as const;
const sides = [["riz", 19], ["pâtes", 17], ["pommes de terre", 42], ["semoule", 16]] as const;
const vegetables = [
  ["carottes", 38], ["courgettes", 45], ["haricots verts", 39], ["brocoli", 67], ["poireaux", 58],
  ["poivrons", 68], ["champignons", 85], ["épinards", 61], ["tomates", 56], ["aubergines", 51],
] as const;

const legacyMenus: Menu[] = [
  ...proteins.flatMap(([protein, proteinPrice], p) => sides.flatMap(([side, sidePrice]) =>
    vegetables.map(([vegetable, vegetablePrice], v) => ({
      name: protein + " · " + side + " et " + vegetable,
      ingredients: [protein, side, vegetable, "huile et assaisonnement", v % 2 ? "fruit de saison" : "yaourt nature"],
      cents: proteinPrice + sidePrice + vegetablePrice + 68,
      category: "Cuisine maison",
    })).filter((_, v) => !(p === 4 && v === 9)))),
  { name: "Burger et frites", ingredients: ["Pain burger", "bœuf", "fromage", "salade", "pommes de terre"], cents: 1150, category: "Restauration rapide" },
  { name: "Pizza margherita", ingredients: ["Pâte", "tomate", "mozzarella", "basilic"], cents: 1290, category: "Pizzeria" },
  { name: "Steak-frites au bistrot", ingredients: ["Steak", "pommes de terre", "salade", "sauce"], cents: 1850, category: "Restaurant" },
  { name: "Wrap falafel", ingredients: ["Galette", "pois chiches", "crudités", "sauce au yaourt"], cents: 990, category: "Restauration rapide" },
].map(({ category: _category, ...item }, id) => ({ ...item, id,
  ingredients: item.ingredients.map(name => ({ name })),
}));

export const mealCatalog = newMenus;
const menusById = new Map([...legacyMenus, ...mealCatalog].map(item => [item.id, item]));
export const findMenu = (id: number) => menusById.get(id);

export const foodPlans = {
  budget: { label: "Économique", rate: .8, health: 3, recipe: "budget" },
  balanced: { label: "Équilibré", rate: 1, health: 5, recipe: "standard" },
  comfort: { label: "Confort", rate: 1.45, health: 8, recipe: "premium" },
} as const;
export type FoodStyle = keyof typeof foodPlans;
export const foodDurations = [3, 6, 12] as const;
export type FoodPlan = { style: FoodStyle; start: number; months: number; base: number };
export type MealPlan = { month: number; menus: number[]; total?: number };
export const mealMonth = (week: number) => Math.floor(week / weeksPerMonth) + 1;

export function foodPlanPrice(base: number, style: FoodStyle, elapsed: number) {
  return Math.round(base * foodPlans[style].rate * (1 - Math.min(20, elapsed * 5) / 100));
}

export function activeFoodPlan(plan: FoodPlan | undefined, month: number) {
  return plan && month >= plan.start && month < plan.start + plan.months ? plan : undefined;
}

export function weeklyFoodExamples(plan: FoodPlan | undefined, week: number) {
  const active = activeFoodPlan(plan, mealMonth(week));
  if (!active) return [];
  const recipes = mealCatalog.filter(menu => menu.tier === foodPlans[active.style].recipe);
  const position = week * 7 % recipes.length;
  return [recipes[position].name, recipes[(position + 3) % recipes.length].name];
}

export function weeklyMealHealth(state: AdultLife) {
  const month = mealMonth(state.week);
  const old = state.mealPlan;
  if (old?.month === month) {
    const step = state.week % weeksPerMonth;
    const points = old.menus.slice(Math.floor(step * mealDays / weeksPerMonth), Math.floor((step + 1) * mealDays / weeksPerMonth))
      .reduce((sum, id) => {
        const tier = findMenu(id)?.tier;
        return sum + (tier ? menuTiers[tier].health : 0);
      }, 0);
    return [Math.max(-8, Math.min(8, points))];
  }
  const plan = activeFoodPlan(state.foodPlan, month);
  return [plan ? foodPlans[plan.style].health : 2];
}

export function saveFoodPlan(life: Life, state: AdultLife, style: FoodStyle, months: number, base: number): Life {
  if (!foodDurations.some(duration => duration === months) || !foodPlans[style] || state.ended || state.adventure
    || state.justice?.case?.stage === "custody" || longState(state.long).care === "residence") return life;
  const month = mealMonth(state.week);
  return { ...life, adult: { ...state, foodPlan: { style, months, base, start: month + Number(state.mealPlan?.month === month) } } };
}
