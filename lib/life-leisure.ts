import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { maximumDiscipline, type Discipline, type SkillLevels } from "./life-training";
import { childAge, longState } from "./life-long";
import { needsFor } from "./life-needs";

type Hobby = { label: string; cost: number; health: number; exertion: number; discipline: Discipline };
const hobbyCatalog = [
  ["Salle de sport",35,16,12,"sport"], ["Balade dans la nature",0,6,5,"sport"], ["Sortie vélo",8,10,12,"sport"],
  ["Marche nordique",10,8,9,"sport"], ["Piscine",15,12,10,"sport"], ["Pétanque",7,4,3,"sport"],
  ["Club de rami",5,3,1,"gestion"], ["Jeux de cartes",4,3,1,"gestion"], ["Maquettisme",22,3,2,"bricolage"],
  ["Volley",12,11,11,"sport"], ["Badminton",12,10,9,"sport"], ["Randonnée",10,10,10,"sport"],
  ["Danse",16,9,10,"sport"], ["Jardin partagé",6,6,5,"jardinage"], ["Jeux de société",10,4,2,"social"],
  ["Puzzles",6,3,1,"technique"], ["Club photo",14,4,3,"photo"], ["Poterie",28,5,4,"creation"],
  ["Chorale",12,4,3,"creation"], ["Club de lecture",3,3,1,"langues"], ["Cuisine créative",20,5,4,"cuisine"],
  ["Escalade en salle",24,12,14,"sport"], ["Couture",16,4,3,"couture"], ["Atelier de bricolage",18,6,6,"bricolage"],
  ["Club de tricot",10,4,2,"couture"], ["Club d’échecs",12,2,1,"gestion"], ["Club de judo",18,10,10,"sport"],
  ["Atelier robotique",24,3,2,"technique"], ["Club de théâtre",17,5,5,"social"], ["Dessin et BD",14,4,2,"graphisme"],
] as const;
export const hobbies: Hobby[] = hobbyCatalog.map(([label, cost, health, exertion, discipline]) => ({label,cost,health,exertion,discipline}));
export const childClubs = [4, 8, 9, 10, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29];

export const childClubMonths = 12;
export const childClubGain = 2;
export const adultClubGain = 1;

export function hobbySkill(levels: SkillLevels, discipline: Discipline, points: number) {
  const prior = levels[discipline] ?? 0;
  return { ...levels, [discipline]: Math.min(maximumDiscipline, prior + points) };
}

export function eligibleChildClub(age: number) {
  return age >= 7 && age <= 15;
}

export function changeChildClub(life: Life, state: AdultLife, born: number, hobby?: number): Life {
  const long = longState(state.long);
  const child = long.children.find(item => item.born === born);
  if (!child || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  if (hobby === undefined ? !child.club : child.club || !eligibleChildClub(childAge(child, state.week)) || !childClubs.includes(hobby)) return life;
  const club = hobby === undefined ? undefined : { hobby, remaining: childClubMonths };
  const children = long.children.map(item => item === child ? { ...item, club } : item);
  return { ...life, adult: { ...state, long: { ...long, children } } };
}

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
