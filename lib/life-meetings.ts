import { retirementAge } from "./life-long";
import { compatibleAttraction, createPerson, hash, type Bond, type SocialState } from "./life-social";
import type { AdultContext } from "./life-weekly-choice";

type Source = "work" | "neighbor" | "outing";

export function socialTemperament(seed: number) {
  const sociable = hash(seed ^ 84113) % 100 < 53;
  const goesOut = hash(seed ^ 84119) % 100 < (sociable ? 70 : 31);
  return { sociable, goesOut, label: (sociable ? "Sociable" : "Réservé") + " · " + (goesOut ? "Aime sortir" : "Casanier") };
}

export function meetingSource({ life, state, draw }: AdultContext): Source {
  const { goesOut } = socialTemperament(life.seed);
  const local = draw(84121);
  const working = life.age < retirementAge && state.work.status === "working";
  if (local < (goesOut ? .75 : .09)) return "outing";
  return working && draw(84127) < .55 ? "work" : "neighbor";
}

export function meetPerson({ life, state, draw }: AdultContext, social: SocialState, salt: number, romantic: boolean | "casual" = false) {
  const { week } = state;
  const seed = hash(life.seed ^ Math.imul(week + 1, salt));
  const older = romantic && draw(salt + 2) < .09;
  const gap = older ? 5 + Math.floor(draw(salt + 4) * 8) : -3 + Math.floor(draw(salt + 4) * (romantic ? 7 : 8));
  const meetingAge = Math.min(98, Math.max(18, life.age + gap));
  const names = [life.name, life.companion ?? life.friend ?? "", social.partner?.person.name ?? "",
    ...social.friends.map(friend => friend.person.name), ...(social.acquaintances ?? []).map(item => item.person.name), ...social.history.map(past => past.name)];
  let person = createPerson(seed, names, life.areaNames, life.countryCode);
  if (romantic) {
    for (let attempt = 1; attempt <= 80 && !compatibleAttraction(life, person, life.countryCode, romantic === "casual"); attempt++) {
      person = createPerson(hash(seed ^ Math.imul(attempt, 11243)), names, life.areaNames, life.countryCode);
    }
  }
  return { ...person, meetingAge, metWeek: week };
}

export function meetingPlace(context: AdultContext, source: Source) {
  if (source === "work") return "au travail";
  if (source === "neighbor") return "dans le voisinage";
  const places = ["à une soirée", "dans une association", "pendant une sortie de groupe", "à un atelier"];
  return places[Math.floor(context.draw(811) * places.length)];
}


export function localContact(context: AdultContext, social: SocialState, source: "work" | "neighbor", salt: number) {
  const { week } = context.state;
  const acquaintances = social.acquaintances ?? [];
  const existing = context.draw(salt + 10) < .58
    ? acquaintances.find(item => item.source === source && week - item.lastOffer >= 7) : undefined;
  const person = existing?.person ?? meetPerson(context, social, salt);
  const remaining = acquaintances.filter(item => item.person.seed !== person.seed);
  return { person, remembered: [...remaining, { person, source, lastOffer: week }].slice(-24), remaining };
}
