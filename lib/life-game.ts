import type { SavedCardRound } from "./life-card-round";
import type { Exploration } from "./life-exploration";
import { playerAvatarCount, validPlayerAvatar } from "./life-avatar";
import { checkPlayerFirstName } from "./life-custom-name";
import { startingSkills, type SkillLevels } from "./life-training";
import { starterMotel } from "./life-housing";
import { openingOf, type Checkpoint, type Opening, type Replay } from "./life-replay";
import type { Project } from "./life-projects";
import type { Plan, PlanKind } from "./life-planner";
import { firstOccupation } from "./life-career";
import { birthDateFor, type BirthDate } from "./life-calendar";
import { familyAtBirth, type Family } from "./life-family";
import type { AdultLife } from "./life-adult";
import { localNames, traditionalNames } from "./life-names";
import { newLandscape, type Landscape } from "./life-landscape";
import { fallbackOrigins, type LifeOrigin } from "./life-origin";
import { createPerson, generatedHeroGender, personGender } from "./life-social";
import { nameStyles, namesForStyle, heroPronoun, type Gender } from "./life-identity";
import { luckFromSeed, type Luck } from "./life-luck";
import type { InventoryKey } from "./life-inventory";

export const startingAge = 18;
export { lastAge } from "./life-long";

export type Life = {
  accountGiftEvents?: string[];
  cardRound?: SavedCardRound;
  unreadInventory?: InventoryKey[];
  exploration?: Exploration;
  seed: number;
  luck?: Luck;
  name: string;
  avatar?: number;
  gender?: Gender;
  companion?: string;
  areaNames?: string[];
  landscape?: Landscape;
  friend?: string; // Saved by the first version of the game.
  city: string;
  countryCode?: string;
  job: string;
  jobId?: string;
  workplace?: number;
  age: number;
  birthDate?: BirthDate;
  family?: Family;
  cash: number;
  pay: number;
  rent: number;
  startsAtMotel?: boolean;
  introPending?: boolean;
  bills: number;
  well: number;
  skills: number;
  startingSkills?: SkillLevels;
  ties: number;
  adult?: AdultLife;
  project?: Project;
  goals?: Partial<Record<"budget" | "career", Project>>;
  plans?: Partial<Record<PlanKind, Plan>>;
  opening?: Opening;
  at25?: Checkpoint;
  replay?: Replay;
  journal: { age: number; eventId?: string; week?: number; event: string; note: string; change: number; choice?: string; pivotal?: boolean }[];
};

function random(seed: number) {
  let state = seed >>> 0;
  return (max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * max);
  };
}

export function eventText(text: string, life: Life) {
  return text.replace(/\{heroPronoun\}/g, (_token, offset: number) => {
    const pronoun = heroPronoun(personGender(life, life.countryCode));
    return offset && !text.slice(0, offset).trimEnd().endsWith("«") ? pronoun : pronoun[0].toUpperCase() + pronoun.slice(1);
  }).replace(/\{(?:companion|friend)\}/g, (_token, offset: number) =>
    life.companion ?? life.friend ?? (offset === 0 ? "Quelqu’un" : "quelqu’un"));
}

export type PlayerCharacter = { name: string; avatar?: number; gender?: Gender };

export function startLife(seed: number, previous?: Life, origin?: LifeOrigin, character?: PlayerCharacter): Life {
  const draw = random(seed);
  const places = fallbackOrigins.filter(place => place.city !== previous?.city);
  const southern = seed % 5 === 0;
  const hemisphere = places.filter(place => Boolean(place.southern) === southern);
  const fallback = hemisphere[draw(hemisphere.length)];
  const place = origin && origin.city !== previous?.city && (origin.names?.length || localNames[origin.countryCode]) ? origin : fallback;
  const { city, countryCode } = place;
  const classics = place.classics ?? traditionalNames[countryCode] ?? [];
  const areaNames = [...new Set([...(place.names ?? localNames[countryCode] ?? []), ...classics])];
  const gender = character?.gender ?? generatedHeroGender(seed);
  const style = nameStyles[gender];
  const exclusions = [previous?.name ?? "", previous?.companion ?? previous?.friend ?? ""];
  const preferred = draw(4) === 0 && classics.length ? classics : areaNames;
  const featured = namesForStyle(style, countryCode, preferred, exclusions);
  const generatedName = featured[draw(featured.length)];
  const name = (character && checkPlayerFirstName(character.name).name) ?? generatedName;
  const avatar = validPlayerAvatar(character?.avatar) ? character.avatar : ((Math.imul(seed, 0x9e3779b1) ^ (seed >>> 16)) >>> 0) % playerAvatarCount;
  const companion = createPerson(seed ^ 73411, [...exclusions, name], areaNames, countryCode).name;
  const previousLandscape = previous ? previous.landscape ?? newLandscape(previous.seed) : undefined;
  const initialSkills = startingSkills(seed);
  const occupation = firstOccupation(seed, initialSkills, previous?.jobId);
  const cash = 80 + 20 * draw(5);
  draw(15); // Keep the remaining starting draws stable with the fixed motel rent.
  const life: Life = {
    seed, luck: luckFromSeed(seed), name, avatar, gender, companion, areaNames, city, countryCode, landscape: newLandscape(seed, previousLandscape),
    job: occupation.title, jobId: occupation.occupation, workplace: occupation.workplace, pay: occupation.salary,
    age: startingAge, birthDate: birthDateFor(seed, startingAge), family: familyAtBirth({ seed, name, countryCode, areaNames }), cash,
    rent: starterMotel.rent, startsAtMotel: true, introPending: true, bills: 560 + 25 * draw(12),
    well: 54 + draw(16), startingSkills: initialSkills, skills: 12 + draw(14), ties: 40 + draw(21), journal: [],
  };
  return { ...life, opening: openingOf(life) };
}

export function startAtAdultAge(life: Life): Life {
  return life.age < startingAge ? { ...life, age: startingAge } : life;
}
