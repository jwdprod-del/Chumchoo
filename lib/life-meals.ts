import { menuTiers, newMenus, type Menu, type MenuTier } from "./life-menu-catalog";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { weeksPerMonth } from "./life-calendar";
import { longState } from "./life-long";

export const mealDays = 30;
export const dailyPantryCents = 350;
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

export function weeklyMealHealth(plan: MealPlan | undefined, week: number) {
  if (!plan || plan.month !== mealMonth(week)) return [];
  const step = week % weeksPerMonth;
  return plan.menus.slice(Math.floor(step * mealDays / weeksPerMonth), Math.floor((step + 1) * mealDays / weeksPerMonth))
    .flatMap(id => {
      const tier = findMenu(id)?.tier;
      return tier ? [menuTiers[tier].health] : [];
    });
}


export const mealMonthlyExtra: Record<MenuTier, number> = { budget: 0, standard: 500, premium: 1000, junk: 0 };

export function mealSurcharge(tier?: MenuTier) {
  return tier ? Math.round(mealMonthlyExtra[tier] * 100 / mealDays) : 0;
}

export function repetitiveMenu(menus: readonly number[]) {
  const count = new Map<number, number>();
  for (const id of menus) count.set(id, (count.get(id) ?? 0) + 1);
  const favorite = [...count].find(([, occurrences]) => occurrences >= 5);
  return favorite && findMenu(favorite[0]);
}

export type MealPlan = { month: number; menus: number[]; total?: number };
export const mealMonth = (week: number) => Math.floor(week / weeksPerMonth) + 1;
export function menuTotal(menus: readonly number[], legacy = false) {
  let monthlyExtra = 0;
  const base = menus.reduce((total, id) => {
    const menu = findMenu(id);
    if (!menu) return total;
    if (!legacy && menu.tier) monthlyExtra += mealMonthlyExtra[menu.tier] * 100;
    return total + menu.cents + dailyPantryCents;
  }, 0);
  return (base + Math.round(monthlyExtra / mealDays)) / 100;
}

export function saveMeals(life: Life, state: AdultLife, menus: number[]): Life {
  const month = mealMonth(state.week);
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || longState(state.long).care === "residence"
    || state.mealPlan?.month === month || menus.length !== mealDays || !Array.from(menus).every(id => Number.isInteger(id) && findMenu(id)?.tier)) return life;
  const amount = menuTotal(menus);
  return { ...life, cash: Math.round((life.cash - amount) * 100) / 100, adult: { ...state,
    mealPlan: { month, menus: [...menus], total: amount }, mealPromptMonth: month, spend: [...state.spend, { label: "Menus et courses du mois", amount: -amount }],
  } };
}
