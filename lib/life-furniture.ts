import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { longState } from "./life-long";

const stock = [
  ["packs", "Pack d’occasion · lit, table et chaise", 85, 6],
  ["packs", "Pack neuf · lit, table, chaises et vaisselle", 310, 13],
  ["lavage", "Lave-linge compact reconditionné", 125, 5],
  ["lavage", "Lave-linge 8 kg", 329, 10],
  ["lavage", "Lave-linge silencieux avec séchage", 719, 17],
  ["tables", "Table pliante", 39, 3],
  ["tables", "Table extensible en bois", 158, 7],
  ["tables", "Grande table en chêne massif", 539, 13],
  ["chaises", "Chaise de cuisine d’occasion", 19, 2],
  ["chaises", "Lot de quatre chaises rembourrées", 149, 6],
  ["chaises", "Lot de six chaises avec accoudoirs", 379, 10],
  ["canapés", "Canapé deux places d’occasion", 87, 4],
  ["canapés", "Canapé convertible trois places", 399, 9],
  ["canapés", "Canapé d’angle modulable", 975, 17],
  ["lits", "Lit simple et matelas d’occasion", 69, 4],
  ["lits", "Lit double et matelas à ressorts", 335, 11],
  ["lits", "Lit haut de gamme et matelas ferme", 899, 19],
  ["télés", "Téléviseur 24 pouces reconditionné", 89, 3],
  ["télés", "Téléviseur 43 pouces", 299, 7],
  ["télés", "Téléviseur 65 pouces", 859, 13],
  ["consoles", "Console rétro d’occasion", 45, 3],
  ["consoles", "Console hybride", 239, 7],
  ["consoles", "Console de salon haut de gamme", 549, 12],
  ["jeux vidéo", "Jeu de sport d’occasion", 12, 1],
  ["jeux vidéo", "Jeu de course", 33, 3],
  ["jeux vidéo", "Coffret de jeux en coopération", 89, 6],
] as const;

export const furnitureCatalog = stock.map(([category, name, price, comfort], id) => ({
  id, category, name, price, comfort, resale: Math.floor(price * .6),
}));

export function homeComfort(ids: readonly number[]) {
  const best = new Map<string, number>();
  for (const id of ids) {
    const item = furnitureCatalog[id];
    if (item) best.set(item.category, Math.max(item.comfort, best.get(item.category) ?? 0));
  }
  return Math.min(100, [...best.values()].reduce((sum, comfort) => sum + comfort, 0));
}

export function tradeFurniture(life: Life, state: AdultLife, id: number, selling: boolean): Life {
  const item = furnitureCatalog[id];
  const long = longState(state.long);
  const owned = long.furniture ?? [];
  if (!item || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  if (selling ? !owned.includes(id) : owned.includes(id) || life.cash < item.price) return life;
  const amount = selling ? item.resale : -item.price;
  const furniture = selling ? owned.filter(value => value !== id) : [...owned, id];
  return { ...life, cash: life.cash + amount, adult: { ...state, long: { ...long, furniture },
    spend: [...state.spend, { label: (selling ? "Revente · " : "Achat · ") + item.name, amount }] } };
}
