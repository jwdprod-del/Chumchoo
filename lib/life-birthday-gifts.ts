import type { AdultLife } from "./life-adult";
import { ageAtWeek, birthDateFor, isBirthdayWeek } from "./life-calendar";
import { availableParents, familyFor } from "./life-family";
import { clothingCatalog, furnitureCatalog } from "./life-furniture";
import type { Life } from "./life-game";
import { gifts } from "./life-gifts";
import { longState } from "./life-long";
import { hash } from "./life-social";
import { giftedVehicle, ownsVehicle } from "./life-vehicles";

export type BirthdayGift = { from: string } & (
  { kind: "cash"; cash: number } | { kind: "gift" | "equipment"; id: number } | { kind: "car" } | { kind: "bike" }
);
export type ReceivedGift = { key: string; from: string; kind: "gift" | "equipment"; id: number };
const houseGifts = furnitureCatalog.slice(29, -clothingCatalog.length).filter(item => item.category !== "vêtements");
const shelves = new Map(gifts.map(gift => [gift.id, gift]));

export function giftDetails(gift: ReceivedGift) {
  if (gift.kind === "equipment") {
    const item = furnitureCatalog[gift.id];
    return item && { name: item.name, resale: item.resale, category: item.category };
  }
  const item = shelves.get(gift.id);
  return item && { name: item.name, resale: Math.floor(item.cost * .6), category: item.section };
}

export function isWardrobeGift(gift: ReceivedGift) {
  return gift.kind === "equipment" ? furnitureCatalog[gift.id]?.category === "vêtements"
    : shelves.get(gift.id)?.section === "Style" || [9, 11, 166].includes(gift.id);
}

export function giftLabel(gift: BirthdayGift) {
  if (gift.kind === "cash") return gift.cash + " €";
  if (gift.kind === "car") return "Une petite citadine d’occasion";
  if (gift.kind === "bike") return "Un vélo de ville d’occasion";
  return giftDetails({ key: "", from: gift.from, id: gift.id, kind: gift.kind })?.name ?? "Un cadeau";
}

function selectGift(from: string, draw: number, budget: number): BirthdayGift {
  const section = draw % 8;
  const stock = section === 0 ? clothingCatalog.filter(item => item.price <= budget)
    : section === 1 ? houseGifts.filter(item => item.price <= budget) : [];
  if (stock.length) return { from, kind: "equipment", id: stock[hash(draw ^ 337) % stock.length].id };
  const eligible = gifts.filter(item => item.cost <= budget);
  return { from, kind: "gift", id: eligible[hash(draw ^ 71239) % eligible.length].id };
}

export function birthdayGifts(life: Life, state: AdultLife, transport = state.long?.transport): BirthdayGift[] | undefined {
  const birth = life.birthDate ?? birthDateFor(life.seed, life.age, state.week);
  if (!isBirthdayWeek(birth, state.week) || state.birthdayReceived?.week === state.week
    || state.ended || state.adventure || state.justice?.case?.stage === "custody") return;
  const family = familyFor(life);
  const seed = life.seed ^ Math.imul(state.week + 1, 58391);
  const items: BirthdayGift[] = [];
  const priorSenders = new Set<number>();
  const partner = state.social?.partner;
  if (partner && partner.status !== "separated" && partner.strength >= 35) {
    priorSenders.add(partner.person.seed);
    items.push(selectGift(partner.person.name, hash(seed ^ partner.person.seed ^ 2191), 80));
  }
  for (const friend of state.social?.friends ?? []) {
    const draw = hash(seed ^ friend.person.seed);
    if (priorSenders.has(friend.person.seed) || friend.strength < 50 || draw % 100 >= Math.min(95, friend.strength)) continue;
    items.push(selectGift(friend.person.name, draw, friend.strength >= 75 ? 60 : 38));
  }
  const parents = availableParents(life, family);
  const parentDraw = hash(seed ^ 78371);
  if (parents.length && family.bond >= 25 && parentDraw % 100 < family.bond - 8) {
    const from = parents.map(parent => parent.name).join(" et ");
    const affluent = family.means === "affluent" || family.means === "veryAffluent";
    if (!ownsVehicle(transport) && affluent && family.bond >= 70 && !state.birthdayCarReceived && hash(parentDraw ^ 20103) % 400 === 0) {
      items.push({ from, kind: "car" });
    } else if (!ownsVehicle(transport) && family.bond >= 62 && hash(parentDraw ^ 24587) % 45 === 0) {
      items.push({ from, kind: "bike" });
    } else if (parentDraw % 8 === 0) {
      items.push({ from, kind: "cash", cash: (affluent ? 45 : 12) + parentDraw % 35 });
    } else {
      items.push(selectGift(from, parentDraw, affluent ? 125 : family.means === "modest" ? 22 : 55));
    }
  }
  for (const sibling of family.background.siblings) {
    const draw = hash(seed ^ Math.imul(sibling.portrait + 1, 51749));
    if (family.bond < 30 || draw % 100 >= family.bond - 12) continue;
    items.push(selectGift(sibling.name, draw, ageAtWeek(sibling.birthDate, state.week) < 18 ? 18 : 37));
  }
  return items;
}

export function applyBirthdayGifts(state: AdultLife, items: BirthdayGift[]) {
  const entries = items.flatMap(item => item.kind === "cash" ? [{ label: "Anniversaire · " + item.from, amount: item.cash }] : []);
  const received = items.flatMap((item, index): ReceivedGift[] => item.kind === "gift" || item.kind === "equipment"
    ? [{ key: state.week + ":" + index, kind: item.kind, id: item.id, from: item.from }] : []);
  const vehicle = items.find(item => item.kind === "car" || item.kind === "bike");
  const transport = vehicle && (vehicle.kind === "car" || vehicle.kind === "bike") ? {
    transport: giftedVehicle(vehicle.kind, state.week),
    commuteMode: state.long?.commuteMode ?? state.long?.transport?.kind ?? "walk" as const,
  } : undefined;
  return { entries, cash: entries.reduce((sum, entry) => sum + entry.amount, 0), transport, patch: {
    birthdayCarReceived: state.birthdayCarReceived || vehicle?.kind === "car",
    birthdayReceived: { week: state.week, gifts: items },
    receivedGifts: [...(state.receivedGifts ?? []), ...received],
  } };
}

export function receiveBirthdayGifts(life: Life, state: AdultLife) {
  const items = birthdayGifts(life, state);
  if (!items) return life;
  const grants = applyBirthdayGifts(state, items);
  const note = items.length ? items.map(item => item.from + " · " + giftLabel(item)).join(" · ") : "Tu passes ton anniversaire sans cadeau cette année.";
  return { ...life, cash: life.cash + grants.cash,
    journal: [{ age: life.age, week: state.week, event: "Ton anniversaire", note, change: grants.cash }, ...life.journal],
    adult: { ...state, ...grants.patch, spend: [...state.spend, ...grants.entries],
      long: grants.transport ? { ...longState(state.long), ...grants.transport } : state.long },
  };
}

export function sellReceivedGift(life: Life, state: AdultLife, key: string) {
  const items = state.receivedGifts ?? [];
  const gift = items.find(item => item.key === key);
  const details = gift && giftDetails(gift);
  if (!details || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  return { ...life, cash: life.cash + details.resale, adult: { ...state,
    receivedGifts: items.filter(item => item.key !== key),
    spend: [...state.spend, { label: "Revente · " + details.name, amount: details.resale }],
  } };
}
