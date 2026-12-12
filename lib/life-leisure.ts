import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { longState } from "./life-long";
import { needsFor } from "./life-needs";

type Hobby = { label: string; cost: number; health: number; exertion: number };
export const hobbies = [
  ["Salle de sport",35,16,12], ["Balade dans la nature",0,6,5], ["Sortie vélo",8,10,12],
  ["Marche nordique",10,8,9], ["Piscine",15,12,10], ["Pétanque",7,4,3],
  ["Club de rami",5,3,1], ["Jeux de cartes",4,3,1], ["Maquettisme",22,3,2],
  ["Volley",12,11,11], ["Badminton",12,10,9], ["Randonnée",10,10,10],
  ["Danse",16,9,10], ["Jardin partagé",6,6,5], ["Jeux de société",10,4,2],
  ["Puzzles",6,3,1], ["Club photo",14,4,3], ["Poterie",28,5,4],
  ["Chorale",12,4,3], ["Club de lecture",3,3,1], ["Cuisine créative",20,5,4],
  ["Escalade en salle",24,12,14], ["Couture",16,4,3], ["Atelier de bricolage",18,6,6],
].map(([label, cost, health, exertion]) => ({label,cost,health,exertion} as Hobby));

export function takeHobby(life: Life, state: AdultLife, id: number, mode: "once" | "subscription" | "cancel"): Life {
  const item = hobbies[id];
  const long = longState(state.long);

  if (!item || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  if (mode === "cancel" || mode === "subscription") {
    return { ...life, adult: { ...state, long: { ...long, hobby: mode === "cancel" ? undefined : id } } };
  }
  if (state.hobbyWeek === state.week || life.cash < item.cost) return life;
  const needs = needsFor(state);
  return { ...life, cash: life.cash - item.cost, adult: { ...state, hobbyWeek: state.week,
    spend: item.cost ? [...state.spend, { label: "Loisir ponctuel · " + item.label, amount: -item.cost }] : state.spend,
    needs: { ...needs, food: Math.min(100, needs.food + item.health), energy: Math.max(0, needs.energy - item.exertion) },
  } };
}

export const sportSupplies = [
  ["Arginine", 18, 8], ["Créatine", 22, 8], ["Citrulline", 20, 8],
  ["Whey", 26, 12], ["Collation riche en protéines", 6, 12], ["Barre protéinée", 4, 8],
] as const;

export function useSportSupply(life: Life, state: AdultLife, index: number): Life {
  const item = sportSupplies[index];
  const needs = needsFor(state);
  if (!item || state.ended || state.adventure || state.justice?.case?.stage === "custody"
    || state.supplementWeek === state.week || life.cash < item[1] || needs.energy >= 100) return life;
  const [label, cost, energy] = item;
  return { ...life, cash: life.cash - cost, adult: { ...state, supplementWeek: state.week,
    spend: [...state.spend, { label: "Boutique sportive · " + label, amount: -cost }],
    needs: { ...needs, energy: Math.min(100, needs.energy + energy) },
  } };
}
