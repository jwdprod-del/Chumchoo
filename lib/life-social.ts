import type { KnownContact } from "./life-social-contacts";
import type { HouseholdBudget } from "./life-household-budget";
import { genderForName, nameStyles, namesForStyle, normalizeName, type Gender } from "./life-identity";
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

const genders: Gender[] = ["woman", "man", "transWoman", "transMan", "nonbinary"];

const temperaments = ["Calme", "Enthousiaste", "Réfléchi", "Réservé", "Aventurier", "Chaleureux", "Énergique"];

export type Person = { seed: number; name: string; meetingAge?: number; metWeek?: number; gender?: Gender; bankPortrait?: number };
export function hash(value: number) {
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return (value ^ (value >>> 15)) >>> 0;
}

export function persona(seed: number) {
  const [sign, element, ...traits] = signs[hash(seed ^ 4123) % signs.length];
  return { sign, element, traits, temperament: temperaments[hash(seed ^ 5981) % temperaments.length] };
}

// The cells are assigned to fictional characters when the atlas is cast.
const socialAgeBands = [
  { minimum: 18, maximum: 27, masculine: [0, 2, 4, 6, 8, 10, 12, 14, 15], feminine: [1, 3, 5, 7, 9, 11, 13, 16, 17] },
  { minimum: 28, maximum: 43, masculine: [18, 20, 22, 24, 27, 30, 32, 34, 35], feminine: [19, 21, 23, 25, 26, 28, 29, 31, 33] },
  { minimum: 44, maximum: 59, masculine: [37, 39, 41, 44, 45, 47, 49, 51], feminine: [36, 38, 40, 42, 43, 46, 48, 50, 52, 53] },
  { minimum: 60, maximum: 76, masculine: [55, 57, 59, 62, 63, 65, 67, 69], feminine: [54, 56, 58, 60, 61, 64, 66, 68, 70, 71] },
  { minimum: 77, maximum: 98, masculine: [72, 74, 76, 78, 80, 83, 85, 87, 89], feminine: [73, 75, 77, 79, 81, 82, 84, 86, 88, 90, 91, 92] },
] as const;

const portraitSprites = new Map<number, { sheet: number; index: number }>(
  socialAgeBands.flatMap(({ masculine, feminine }, band) => [
    ...masculine.map((cell, index) => [cell, { sheet: band + 1, index }] as const),
    ...feminine.map((cell, index) => [cell, { sheet: band + 1, index: index + 12 }] as const),
  ]),
);

export function portraitSprite(cell: number) {
  return portraitSprites.get(cell);
}

export function generatedGender(seed: number) {
  return genders[hash(seed ^ 2191) % genders.length];
}

export function generatedHeroGender(seed: number): Gender {
  const draw = hash(seed ^ 2191) % 100;
  return draw < 46 ? "woman" : draw < 92 ? "man" : draw < 97 ? "nonbinary" : draw < 99 ? "transWoman" : "transMan";
}

export function compatibleAttraction(first: Person, second: Person, country?: string, casual = false) {
  function accepts(person: Person, target: Person) {
    const orientation = socialIdentity(person.seed, person.meetingAge).orientation;
    if (orientation === "Asexuelle") return !casual;
    const gender = (value: Gender) => value === "transWoman" ? "woman" : value === "transMan" ? "man" : value;
    const same = gender(personGender(person, country)) === gender(personGender(target, country));
    return orientation === "Hétérosexuelle" ? !same : orientation === "Gay ou lesbienne" ? same : true;
  }
  return accepts(first, second) && accepts(second, first);
}

export function personGender(person: Person, country?: string): Gender {
  return person.gender ?? genderForName(person.name, generatedGender(person.seed), country);
}

export function adultPortrait(seed: number, age: number, gender: Gender) {
  const band = socialAgeBands.find(group => age <= group.maximum) ?? socialAgeBands[socialAgeBands.length - 1];
  const style = nameStyles[gender];
  const portraits = style === "mixed" ? [...band.masculine, ...band.feminine] : band[style];
  return portraits[hash(seed ^ 55009) % portraits.length];
}

const orientations = ["Hétérosexuelle", "Gay ou lesbienne", "Bisexuelle", "Pansexuelle", "Asexuelle"] as const;

export function socialIdentity(seed: number, meetingAge?: number) {
  const ageGroup = hash(seed ^ 54991) % 100;
  const randomBand = socialAgeBands[ageGroup < 35 ? 0 : ageGroup < 57 ? 1 : ageGroup < 76 ? 2 : ageGroup < 91 ? 3 : 4];
  const band = socialAgeBands.find(band => meetingAge !== undefined && meetingAge <= band.maximum) ?? randomBand;
  return { age: meetingAge ?? band.minimum + hash(seed ^ 55001) % (band.maximum - band.minimum + 1),
    orientation: orientations[hash(seed ^ 55021) % orientations.length] };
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

export function createPerson(seed: number, existingNames: string[], areaNames?: string[], country?: string): Person {
  const gender = generatedGender(seed);
  const names = namesForStyle(nameStyles[gender], country, areaNames, existingNames);
  return { seed, gender, name: names[hash(seed ^ 1187) % names.length] };
}

export function partnerSalary(person: Person) { return 1160 + (hash(person.seed ^ 44031) % 42) * 25; }

export type CoupleStatus = "dating" | "together" | "pacs" | "married" | "separated";
export const friendLimit = 30;
export type Bond = { person: Person; strength: number; since: number; lastTime: number; tension?: number; romanceDeclined?: boolean; source?: "work" | "neighbor" | "outing" | "bank" | "enforcement" };
export type Acquaintance = { person: Person; source: "work" | "neighbor"; lastOffer: number };
export type Partner = Bond & { status: CoupleStatus; budget?: HouseholdBudget; moveDiscussedAt?: number; separationReason?: string; engaged?: boolean };
export type ApproachKind = "date" | "couple" | "casual" | "marriage" | "talk" | "move-in";
export type Approach = { person: Person; kind: ApproachKind };
export type Boundary = { pressure: number; kind: ApproachKind; closed?: boolean };
export type UnexpectedChild = { person: Person; birth: number; reveal: number };
export type SocialState = {
  partner?: Partner;
  courtship?: Courtship;
  friends: Bond[];
  contacts?: KnownContact[];
  acquaintances?: Acquaintance[];
  outingsSeen?: number[];
  pendingFlirt?: Person;
  pendingApproach?: Approach;
  boundaries?: Record<number, Boundary>;
  unexpectedChildren?: UnexpectedChild[];
  affair?: { person: Person; due: number; revealed?: boolean };
  weeksAlone?: number;
  history: { name: string; outcome: string; week: number }[];
};

export const coupleLabels: Record<CoupleStatus, string> = {
  dating: "En couple", together: "En concubinage", pacs: "Pacs", married: "Mariage", separated: "Séparation · mariage en cours",
};

export function socialState(stored?: SocialState): SocialState {
  return stored ?? { friends: [], history: [] };
}

export function socialPeople(state: SocialState): Person[] {
  return [
    ...state.friends.map(bond => bond.person),
    ...(state.partner ? [state.partner.person] : []),
    ...(state.contacts ?? []).map(bond => bond.person),
    ...(state.acquaintances ?? []).map(item => item.person),
    ...(state.courtship ? [state.courtship.person] : []),
    ...(state.pendingApproach ? [state.pendingApproach.person] : []),
    ...(state.pendingFlirt ? [state.pendingFlirt] : []),
    ...(state.affair ? [state.affair.person] : []),
    ...(state.unexpectedChildren ?? []).map(item => item.person),
  ];
}

export function assignUniqueSocialNames(state: SocialState, areaNames?: string[], country?: string): SocialState {
  const people = socialPeople(state);
  const names = new Set(people.map(person => person.name));
  const used = new Set<string>();
  const assigned = new Map<number, string>();
  for (const person of people) {
    if (assigned.has(person.seed)) continue;
    const key = normalizeName(person.name);
    let name = person.name;
    if (used.has(key)) {
      const choices = namesForStyle(nameStyles[personGender(person, country)], country, areaNames, [...names]);
      name = choices[hash(person.seed ^ 1187) % choices.length];
      names.add(name);
    }
    assigned.set(person.seed, name);
    used.add(normalizeName(name));
  }
  if (people.every(person => assigned.get(person.seed) === person.name)) return state;

  function rename(person: Person): Person {
    const name = assigned.get(person.seed);
    return name === undefined || name === person.name ? person : { ...person, name };
  }
  function update<T extends { person: Person }>(item: T): T {
    return { ...item, person: rename(item.person) };
  }
  return {
    ...state,
    friends: state.friends.map(update),
    partner: state.partner && update(state.partner),
    contacts: state.contacts?.map(update),
    acquaintances: state.acquaintances?.map(update),
    courtship: state.courtship && update(state.courtship),
    pendingApproach: state.pendingApproach && update(state.pendingApproach),
    pendingFlirt: state.pendingFlirt && rename(state.pendingFlirt),
    affair: state.affair && update(state.affair),
    unexpectedChildren: state.unexpectedChildren?.map(update),
  };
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

export function advanceSocial(state: SocialState, week: number, playerSeed?: number, newAffair = false) {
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
  if (next.partner && next.partner.status !== "separated" && !newAffair) {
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
