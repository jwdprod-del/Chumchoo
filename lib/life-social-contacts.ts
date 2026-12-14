import { familyFor } from "./life-family";
import type { Life } from "./life-game";
import { hash, socialState, type Bond, type Person, type SocialState } from "./life-social";

export type KnownContact = Bond & { conversations: number };

export function knownContacts(social: SocialState): KnownContact[] {
  const saved = social.contacts ?? [];
  const registered = new Map(saved.map(contact => [contact.person.seed, contact]));
  for (const acquaintance of social.acquaintances ?? []) {
    if (!registered.has(acquaintance.person.seed)) registered.set(acquaintance.person.seed, {
      person: acquaintance.person, source: acquaintance.source, since: acquaintance.person.metWeek ?? acquaintance.lastOffer,
      lastTime: acquaintance.lastOffer, strength: 25, conversations: 0,
    });
  }
  return [...registered.values()];
}

export function approachBond(social: SocialState, seed: number) {
  return social.partner?.person.seed === seed ? social.partner
    : social.friends.find(friend => friend.person.seed === seed) ?? knownContacts(social).find(contact => contact.person.seed === seed);
}

export function rememberContact(stored: SocialState | undefined, person: Person, week: number, source: Bond["source"], talked = false): SocialState {
  const social = socialState(stored);
  if (social.partner?.person.seed === person.seed || social.friends.some(bond => bond.person.seed === person.seed)) return social;
  const previous = knownContacts(social).find(contact => contact.person.seed === person.seed);
  const oldChats = previous?.conversations ?? 0;
  const increase = talked && (!oldChats || (previous && previous.lastTime < week)) ? 1 : 0;
  if (previous && !increase) return social;
  const item: KnownContact = {
    person: previous?.person ?? { ...person, metWeek: person.metWeek ?? week },
    source: previous?.source ?? source, conversations: oldChats + increase,
    since: previous?.since ?? week, lastTime: week, strength: Math.min(85, (previous?.strength ?? 28) + increase * 12),
  };
  return { ...social, contacts: [item, ...(social.contacts ?? []).filter(contact => contact.person.seed !== person.seed)].slice(0, 40) };
}

export function contactLabel(source: Bond["source"]) {
  switch (source) {
    case "bank": return "Banque";
    case "enforcement": return "Cabinet de recouvrement";
    case "work": return "Collègue";
    case "neighbor": return "Voisinage";
    default: return "Connaissance";
  }
}

export function servicePerson(seed: number, portrait: number, name: string, week: number): Person {
  return { seed: hash(seed ^ Math.imul(portrait + 1, 59747) ^ 63851), name, metWeek: week,
    meetingAge: portrait < 8 ? 29 + portrait * 3 : 55 + (portrait - 8) * 4,
    gender: [0, 2, 5, 7, 8, 10].includes(portrait) ? "woman" : "man", bankPortrait: portrait };
}

export function isFamilyContact(life: Life, person: Person) {
  const { parents, siblings } = familyFor(life).background;
  return [...parents, ...siblings, ...(life.adult?.long?.children ?? [])].some(relative => relative.name === person.name);
}
