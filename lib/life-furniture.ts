import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { startCredit } from "./life-credit";
import { longState, type LongLife } from "./life-long";

const stock = [
  ["packs", "Pack d’occasion · lit, table et chaise", 300, 6],
  ["packs", "Pack neuf · équipement complet du studio", 1500, 13],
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
  ["cuisine", "Réfrigérateur avec compartiment congélateur", 329, 7],
  ["cuisson", "Plaques de cuisson et batterie de cuisine", 189, 6],
  ["vaisselle", "Vaisselle, verres et couverts", 79, 4],
  ["décoration", "Tableau abstrait", 48, 3],
  ["décoration", "Figurine de collection", 23, 2],
  ["décoration", "Guirlande et décorations de Noël", 57, 3],
  ["décoration", "Décorations d’Halloween", 36, 3],
  ["décoration", "Lampe décorative vintage", 62, 3],
  ["décoration", "Vase en céramique", 29, 2],
  ["musique", "Coffret de CD", 28, 2],
  ["musique", "Vinyles de collection", 64, 3],
  ["musique", "Platine vinyle", 145, 5],
  ["jeux et loisirs", "Puzzle de 1 000 pièces", 20, 2],
  ["jeux et loisirs", "Jeu de société coopératif", 39, 3],
  ["jeux et loisirs", "Jeu de cartes et coffret de dés", 17, 2],
  ["jeux vidéo", "Jeu vidéo édition collector", 89, 3],
  ["informatique", "Disque dur externe", 82, 2],
  ["informatique", "Clé USB", 16, 1],
  ["informatique", "Clavier et souris", 59, 2],
  ["informatique", "Écran de bureau", 179, 4],
  ["vêtements", "Blouson tendance", 95, 1],
  ["vêtements", "Baskets en édition limitée", 125, 1],
  ["vêtements", "Sac de créateur", 189, 1],
] as const;

const clothingGroups = [
  ["Occasion", 7, ["Veste en jean chinée", "Jean rapiécé", "Baskets en toile d’occasion", "Écharpe rayée de friperie"]],
  ["Entrée de gamme", 15, ["T-shirt crème", "Jogging marine", "Chaussures en toile", "Imperméable vert"]],
  ["Milieu de gamme", 39, ["Surchemise bleue", "Chino noir", "Pull en maille verte", "Bottines bordeaux"]],
  ["Marque", 89, ["Sweat lavande", "Parka technique", "Baskets de marque", "Sac à dos en cuir"]],
  ["Luxe", 240, ["Manteau de laine ivoire", "Sac à fermoir doré", "Mocassins haut de gamme", "Foulard en soie"]],
] as const;

export const clothingCatalog = clothingGroups.flatMap(([tier, base, names], group) => names.map((name, index) => {
  const sprite = group * 4 + index;
  const price = base + (index + (group + index) % 4) * Math.max(2, Math.floor(base / 5));
  return { id: stock.length + sprite, category: "vêtements", name, price, comfort: 0,
    resale: Math.floor(price * (group === 0 ? .7 : .57)), tier, sprite };
}));

export const furnitureCatalog = [
  ...stock.map(([category, name, price, comfort], id) => ({
    id, category, name, price, comfort, resale: Math.floor(price * .6),
    tier: undefined, sprite: undefined,
  })),
  ...clothingCatalog,
];

export type GarmentCondition = { condition: number; repairs: number };
export const garmentRepairLimit = 3;
export const garmentRepairPrice = 14;

export function garmentStatus(long: LongLife, id: number): GarmentCondition {
  return long.garmentCondition?.[id] ?? { condition: long.clothes, repairs: 0 };
}

function wardrobeIds(long: LongLife) {
  return (long.furniture ?? []).filter(id => furnitureCatalog[id]?.category === "vêtements");
}

function wardrobePatch(long: LongLife, status: Record<number, GarmentCondition>) {
  const values = Object.values(status).map(item => item.condition).sort((a, b) => b - a).slice(0, 3);
  const clothes = values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : long.clothes;
  return { garmentCondition: status, clothes, warnedAt: clothes > 22 ? undefined : long.warnedAt };
}

function wardrobeStatus(long: LongLife) {
  return Object.fromEntries(wardrobeIds(long).map(id => [id, garmentStatus(long, id)]));
}

export function ageWardrobe(long: LongLife, wear = 1) {
  const status = wardrobeStatus(long);
  for (const [id, item] of Object.entries(status)) status[Number(id)] = { ...item, condition: Math.max(0, item.condition - wear) };
  return wardrobePatch({ ...long, clothes: Math.max(0, long.clothes - wear) }, status);
}

export function repairWardrobe(long: LongLife) {
  const status = wardrobeStatus(long);
  const worn = Object.entries(status).filter(([, item]) => item.condition < 100 && item.repairs < garmentRepairLimit);
  if (!Object.keys(status).length && long.clothes < 100 && (long.starterOutfitRepairs ?? 0) < garmentRepairLimit) {
    return { clothes: 100, warnedAt: undefined, starterOutfitRepairs: (long.starterOutfitRepairs ?? 0) + 1 };
  }
  if (!worn.length) return;
  for (const [id, item] of worn) status[Number(id)] = { condition: 100, repairs: item.repairs + 1 };
  return wardrobePatch(long, status);
}

function garmentPurchase(long: LongLife, ids: number[]) {
  const status = wardrobeStatus(long);
  for (const id of ids) status[id] = { condition: furnitureCatalog[id].tier === "Occasion" ? 82 : 100, repairs: 0 };
  return wardrobePatch(long, status);
}

export function wardrobeBasket(long: LongLife, used: boolean, draw: (salt: number) => number) {
  const budget = used ? 46 : 115;
  const stock = clothingCatalog.filter(item => (item.tier === "Occasion") === used && item.price <= budget);
  const available = stock.filter(item => !(long.furniture ?? []).includes(item.id));
  const candidates = (available.length ? available : stock).map(item => ({ item, order: draw(232611 + item.id) }))
    .sort((left, right) => left.order - right.order);
  let cost = 0;
  const ids = candidates.flatMap(({ item }) => {
    if (cost + item.price > budget) return [];
    cost += item.price;
    return [item.id];
  });
  return { cost, names: ids.map(id => furnitureCatalog[id].name),
    patch: { furniture: [...new Set([...(long.furniture ?? []), ...ids])], ...garmentPurchase(long, ids) } };
}

export const shoppingItems = furnitureCatalog.slice(29, stock.length);
export const shoppingLevel = (value: number) => Math.min(100, Math.max(0, value));

export const completePackItems = [6, 9, 15, 26, 27, 28] as const;

export function furnitureAfterPurchase(owned: number[], id: number) {
  return [...new Set([...owned, id, ...(id === 1 ? completePackItems : [])])];
}

export function furnitureHistory(previous: LongLife, furniture: number[], week: number) {
  const prior = new Set(previous.furniture ?? []);
  return Object.fromEntries(furniture.flatMap(id => {
    const since = prior.has(id) ? previous.furnitureSince?.[id] : week;
    return since === undefined ? [] : [[id, since]];
  }));
}

export function homeComfort(ids: readonly number[]) {
  const best = new Map<string, number>();
  for (const id of ids) {
    const item = furnitureCatalog[id];
    if (item) best.set(item.category, Math.max(item.comfort, best.get(item.category) ?? 0));
  }
  return Math.min(100, [...best.values()].reduce((sum, comfort) => sum + comfort, 0));
}

const furnitureCreditPrefix = "equipment-";
const furnitureCreditLimit = 2000;

export function furnitureCredit(id: number, loans: NonNullable<AdultLife["long"]>["personalLoans"] = []) {
  const item = furnitureCatalog[id];
  if (!item) return;
  const outstanding = loans.filter(loan => loan.id.startsWith(furnitureCreditPrefix))
    .reduce((sum, loan) => sum + (loan.balance ?? loan.payment * loan.remaining), 0);
  if (outstanding + item.price > furnitureCreditLimit) return;
  return { ...startCredit(item.price, item.price > 600 ? 12 : 6, .008),
    id: furnitureCreditPrefix + id, lender: "Crédit équipement · " + item.name };
}

export function tradeFurniture(life: Life, state: AdultLife, id: number, mode: "cash" | "loan" | "sell"): Life {
  const item = furnitureCatalog[id];
  const long = longState(state.long);
  const owned = long.furniture ?? [];
  const loans = long.personalLoans ?? [];
  if (!item || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  if (mode === "sell" ? !owned.includes(id) || id === 1 || furnitureOnCredit(id, loans)
    : owned.includes(id) && (mode !== "cash" || item.category !== "vêtements" || garmentStatus(long, id).condition >= 100) || mode === "cash" && life.cash < item.price) return life;
  const loan = mode === "loan" && id < 29 ? furnitureCredit(id, loans) : undefined;
  if (mode === "loan" && !loan) return life;
  const amount = loan ? 0 : mode === "sell" ? item.resale : -item.price;
  const furniture = mode === "sell" ? owned.filter(value => value !== id) : furnitureAfterPurchase(owned, id);
  const wardrobe = item.category !== "vêtements" ? {} : mode !== "sell" ? garmentPurchase(long, [id])
    : wardrobePatch({ ...long, clothes: Math.min(25, long.clothes) }, Object.fromEntries(Object.entries(wardrobeStatus(long)).filter(([key]) => Number(key) !== id)));
  return { ...life, cash: life.cash + amount, adult: { ...state,
    long: { ...long, furniture, ...wardrobe, furnitureSince: furnitureHistory(long, furniture, state.week), packInstalled: long.packInstalled || id === 1, shopping: mode !== "sell" && id >= 29 ? shoppingLevel((long.shopping ?? 0) + 10) : long.shopping, personalLoans: loan ? [...loans, loan] : long.personalLoans },
    spend: amount ? [...state.spend, { label: (mode === "sell" ? "Revente · " : "Achat · ") + item.name, amount }] : state.spend } };
}

export function payWardrobeRepair(life: Life, state: AdultLife): Life {
  const long = longState(state.long);
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || life.cash < garmentRepairPrice) return life;
  const repaired = repairWardrobe(long);
  if (!repaired) return life;
  return { ...life, cash: life.cash - garmentRepairPrice, adult: { ...state, long: { ...long, ...repaired },
    spend: [...state.spend, { label: "Entretien des vêtements", amount: -garmentRepairPrice }] } };
}

export function furnitureOnCredit(id: number, loans: NonNullable<AdultLife["long"]>["personalLoans"] = []) {
  return loans.some(loan => loan.id === furnitureCreditPrefix + id
    || completePackItems.some(item => item === id) && loan.id === furnitureCreditPrefix + "1");
}
