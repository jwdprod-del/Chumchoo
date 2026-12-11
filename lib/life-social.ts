import type { Courtship } from "./life-courtship";
const signs = [
  ["Bélier", "Feu", "spontané", "audacieux"],
  ["Taureau", "Terre", "patient", "persévérant"],
  ["Gémeaux", "Air", "curieux", "sociable"],
  ["Cancer", "Eau", "attentif", "protecteur"],
  ["Lion", "Feu", "chaleureux", "expressif"],
  ["Vierge", "Terre", "organisé", "observateur"],
  ["Balance", "Air", "diplomate", "coopératif"],
  ["Scorpion", "Eau", "déterminé", "intense"],
  ["Sagittaire", "Feu", "enthousiaste", "indépendant"],
  ["Capricorne", "Terre", "pragmatique", "constant"],
  ["Verseau", "Air", "inventif", "autonome"],
  ["Poissons", "Eau", "imaginatif", "empathique"],
] as const;

const profiles = [
  { gender: "Femme", names: ["Lina", "Inès", "Maya", "Sarah", "Nora", "Éva", "Aïcha"] },
  { gender: "Homme", names: ["Adam", "Gabriel", "Nassim", "Samuel", "Éliott", "Rayan", "Alexis"] },
  { gender: "Femme trans", names: ["Camille", "Sofia", "Jade", "Anaïs", "Leïla", "Nina", "Louise"] },
  { gender: "Homme trans", names: ["Sacha", "Noé", "Louis", "Jules", "Yanis", "Robin", "Léo"] },
  { gender: "Personne non binaire", names: ["Lou", "Charlie", "Alex", "Maël", "Ariel", "Andrea", "Morgan"] },
];

const temperaments = ["Calme", "Enthousiaste", "Réfléchi", "Réservé", "Aventurier", "Chaleureux", "Énergique"];

export type Person = { seed: number; name: string; meetingAge?: number; metWeek?: number };
export function hash(value: number) {
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return (value ^ (value >>> 15)) >>> 0;
}

export function persona(seed: number) {
  const group = profiles[hash(seed ^ 2191) % profiles.length];
  const [sign, element, ...traits] = signs[hash(seed ^ 4123) % signs.length];
  return { group, sign, element, traits, temperament: temperaments[hash(seed ^ 5981) % temperaments.length] };
}

const socialAgeBands = [
  { minimum: 18, maximum: 27, first: 0, count: 18 },
  { minimum: 28, maximum: 43, first: 18, count: 18 },
  { minimum: 44, maximum: 59, first: 36, count: 18 },
  { minimum: 60, maximum: 76, first: 54, count: 18 },
  { minimum: 77, maximum: 98, first: 72, count: 21 },
] as const;

const orientations = ["Hétérosexuelle", "Gay ou lesbienne", "Bisexuelle", "Pansexuelle", "Asexuelle"] as const;

export function socialIdentity(seed: number, meetingAge?: number) {
  const ageGroup = hash(seed ^ 54991) % 100;
  const randomBand = socialAgeBands[ageGroup < 35 ? 0 : ageGroup < 57 ? 1 : ageGroup < 76 ? 2 : ageGroup < 91 ? 3 : 4];
  const band = socialAgeBands.find(band => meetingAge !== undefined && meetingAge <= band.maximum) ?? randomBand;
  return { age: meetingAge ?? band.minimum + hash(seed ^ 55001) % (band.maximum - band.minimum + 1),
    portrait: band.first + hash(seed ^ 55009) % band.count, orientation: orientations[hash(seed ^ 55021) % orientations.length] };
}

const hobbies = ["Plein air", "Cuisine", "Musique", "Sport", "Jeux", "Création", "Culture", "Voyage", "Photo", "Solidarité",
  "Écriture", "Astronomie", "Jardinage", "Couture", "Mécanique", "Vidéo", "Lecture", "Langues"] as const;

export function hobbiesFor(seed: number) {
  return [...hobbies].sort((a, b) => hash(seed ^ Math.imul(hobbies.indexOf(a) + 1, 71713))
    - hash(seed ^ Math.imul(hobbies.indexOf(b) + 1, 71713))).slice(0, 3 + hash(seed ^ 71717) % 2);
}

export function affinity(left: number, right: number) {
  const a = signs.findIndex(sign => sign[0] === persona(left).sign);
  const b = signs.findIndex(sign => sign[0] === persona(right).sign);
  const distance = Math.min(Math.abs(a - b), 12 - Math.abs(a - b));
  const astro = [74, 46, 74, 20, 84, 36, 57][distance];
  const otherHobbies = hobbiesFor(right);
  const shared = hobbiesFor(left).filter(hobby => otherHobbies.includes(hobby)).sort();
  return { astro, shared, score: Math.min(98, astro + shared.length * 7) };
}

export function createPerson(seed: number, existingNames: string[], areaNames?: string[]): Person {
  const group = persona(seed).group;
  const regional = areaNames?.filter(name => !existingNames.includes(name));
  const available = regional?.length ? regional : group.names.filter(name => !existingNames.includes(name));
  const names = regional?.length ? regional : areaNames?.length ? areaNames : available.length ? available : group.names;
  return { seed, name: names[hash(seed ^ 1187) % names.length] };
}

export function partnerSalary(person: Person) { return 1160 + (hash(person.seed ^ 44031) % 42) * 25; }

export type CoupleStatus = "dating" | "together" | "pacs" | "married" | "separated";
export const friendLimit = 30;
export type Bond = { person: Person; strength: number; since: number; lastTime: number; tension?: number; romanceDeclined?: boolean; source?: "work" | "neighbor" | "outing" };
export type Acquaintance = { person: Person; source: "work" | "neighbor"; lastOffer: number };
export type Partner = Bond & { status: CoupleStatus; separationReason?: string; engaged?: boolean };
export type ApproachKind = "date" | "couple" | "casual" | "marriage";
export type Approach = { person: Person; kind: ApproachKind };
export type Boundary = { pressure: number; kind: ApproachKind; closed?: boolean };
export type UnexpectedChild = { person: Person; birth: number; reveal: number };
export type SocialState = {
  partner?: Partner;
  courtship?: Courtship;
  friends: Bond[];
  acquaintances?: Acquaintance[];
  outingsSeen?: number[];
  pendingFlirt?: Person;
  pendingApproach?: Approach;
  boundaries?: Record<number, Boundary>;
  unexpectedChildren?: UnexpectedChild[];
  affair?: { person: Person; due: number };
  weeksAlone?: number;
  history: { name: string; outcome: string; week: number }[];
};

export const coupleLabels: Record<CoupleStatus, string> = {
  dating: "En couple", together: "En concubinage", pacs: "Pacs", married: "Mariage", separated: "Séparation · mariage en cours",
};

export function socialState(stored?: SocialState): SocialState {
  return stored ?? { friends: [], history: [] };
}

export function sharesHousehold(partner?: Partner) {
  return Boolean(partner && partner.status !== "dating" && partner.status !== "separated");
}

export function hasActiveRelationships(state: SocialState) {
  return state.friends.length > 0 || Boolean(state.partner && state.partner.status !== "separated");
}

export function beginBond(person: Person, week: number): Bond {
  return { person, strength: 55, since: week, lastTime: week };
}

export function spendTime<T extends Bond>(bond: T, week: number, change: number): T {
  return {
    ...bond, lastTime: week, strength: Math.max(0, Math.min(100, bond.strength + change)),
    tension: Math.max(0, (bond.tension ?? 0) - (change > 0 ? 1 : 0)),
  };
}

export function reactToConflict<T extends Bond>(bond: T, week: number, strength: number, tension: number): T {
  return {
    ...spendTime(bond, week, strength),
    tension: Math.max(0, Math.min(4, (bond.tension ?? 0) + tension)),
  };
}

export function endPartner(state: SocialState, outcome: string, week: number): SocialState {
  if (!state.partner) return state;
  return {
    ...state, partner: undefined,
    history: [{ name: state.partner.person.name, outcome, week }, ...state.history].slice(0, 12),
  };
}

export function separatePartners(state: SocialState, reason: string, week: number): SocialState {
  const partner = state.partner;
  if (!partner) return state;
  if (partner.status !== "married") return endPartner(state, reason, week);
  return {
    ...state, partner: { ...partner, status: "separated", separationReason: reason },
    history: [{ name: partner.person.name, outcome: reason, week }, ...state.history].slice(0, 12),
  };
}

export function advanceSocial(state: SocialState, week: number, playerSeed?: number) {
  function decay<T extends Bond>(bond: T, delay: number, amount: number): T {
    const elapsed = week - bond.lastTime;
    return elapsed >= delay && elapsed % 2 === delay % 2
      ? { ...bond, strength: Math.max(0, bond.strength - amount) } : bond;
  }
  let next = { ...state, friends: [] as SocialState["friends"] };
  const notices: string[] = [];
  for (const friend of state.friends.map(bond => {
    if ((bond.tension ?? 0) >= 2) return decay(bond, 12, 4);
    if (bond.strength <= 16) return bond;
    const cooled = decay(bond, 18, 2);
    return cooled.strength < 16 ? { ...cooled, strength: 16 } : cooled;
  })) {
    if (friend.strength <= 5) {
      next.history = [{ name: friend.person.name, outcome: (friend.tension ?? 0) > 0 ? "Amitié rompue après une dispute" : "Amitié perdue de vue", week }, ...next.history].slice(0, 12);
      notices.push("Tu as perdu le contact avec " + friend.person.name + ".");
    } else {
      next.friends.push(friend);
    }
  }
  if (next.partner && next.partner.status !== "separated") {
    const match = playerSeed === undefined ? 50 : affinity(playerSeed, next.partner.person.seed).score;
    const partner = decay(next.partner, match >= 75 ? 11 : 5, match >= 75 ? 3 : match < 40 ? 11 : 7);
    next.partner = partner;
    if (partner.strength <= 10) {
      const married = partner.status === "married";
      next = married ? { ...next, partner: { ...partner, status: "separated" } } : endPartner(next, "Rupture", week);
      notices.push(partner.person.name + " met fin à la vie de couple." + (married ? " Le divorce reste à régler." : ""));
    }
  }
  next.weeksAlone = hasActiveRelationships(next) ? 0 : (state.weeksAlone ?? 0) + 1;
  return { next, notices };
}
