import type { AdultLife } from "./life-adult";
import { fallbackOrigins, type LifeOrigin } from "./life-origin";

const firstNames = ["Nina", "Ilyes", "Lou", "Tom", "Sofia", "Noé", "Maya", "Sacha", "Alice", "Yanis", "Zoé", "Idris"];
const jobs = ["Employé polyvalent", "Assistant administratif", "Technicien junior", "Agent d’accueil"];
export const startingAge = 18;
export { lastAge } from "./life-long";

export type Life = {
  seed: number;
  name: string;
  companion?: string;
  friend?: string; // Saved by the first version of the game.
  city: string;
  countryCode?: string;
  job: string;
  age: number;
  cash: number;
  pay: number;
  rent: number;
  bills: number;
  well: number;
  skills: number;
  ties: number;
  adult?: AdultLife;
  journal: { age: number; week?: number; event: string; note: string; change: number }[];
};

function random(seed: number) {
  let state = seed >>> 0;
  return (max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * max);
  };
}

export function eventText(text: string, life: Life) {
  return text.replace(/\{(?:companion|friend)\}/g, (_token, offset: number) =>
    life.companion ?? life.friend ?? (offset === 0 ? "Quelqu’un" : "quelqu’un"));
}

export function startLife(seed: number, previous?: Life, origin?: LifeOrigin): Life {
  const draw = random(seed);
  const names = firstNames.filter(name => name !== previous?.name && name !== (previous?.companion ?? previous?.friend));
  const name = names.splice(draw(names.length), 1)[0];
  const companion = names[draw(names.length)];
  const places = fallbackOrigins.filter(place => place.city !== previous?.city);
  const fallback = places[draw(places.length)];
  const place = origin && origin.city !== previous?.city ? origin : fallback;
  return {
    seed, name, companion, ...place, job: jobs[draw(jobs.length)],
    age: startingAge, cash: 80 + 20 * draw(5), pay: 1220 + 25 * draw(12),
    rent: 470 + 25 * draw(15), bills: 560 + 25 * draw(12),
    well: 54 + draw(16), skills: 12 + draw(14), ties: 40 + draw(21), journal: [],
  };
}

export function startAtAdultAge(life: Life): Life {
  return life.age < startingAge ? { ...life, age: startingAge } : life;
}
