import { ageAtWeek } from "./life-calendar";
import { childAge, longState } from "./life-long";
import { familyFor } from "./life-family";
import { completeDate, courtshipLength } from "./life-courtship";
import { outingImpact, plannedOutings } from "./life-outings";
import { knownContacts } from "./life-social-contacts";
import { socialState, spendTime } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export type OutingContact = number | string;
export type OutingGroup = "friends" | "family" | "partner" | "solo";
export type OutingTarget = { group: OutingGroup | "all"; contact?: OutingContact };

export const familyOutingId = (kind: "parent" | "sibling", portrait: number) => kind + "-" + portrait;

type OutingGuest = { id: OutingContact; name: string; type: string; group: Exclude<OutingGroup, "solo">; since: number; age?: number };

export function outingGuests(life: Life, state: AdultLife): OutingGuest[] {
  const social = socialState(state.social);
  const partner = social.partner?.status !== "separated" ? social.partner : undefined;
  const courtship = !partner && social.courtship && social.courtship.steps < courtshipLength ? social.courtship : undefined;
  const affair = social.affair?.person;
  const friendsAndContacts = new Map([...knownContacts(social), ...social.friends].map(bond => [bond.person.seed, bond]));
  const { parents, siblings } = familyFor(life).background;
  const long = longState(state.long);
  return [
    ...(partner ? [{ id: partner.person.seed, name: partner.person.name, type: "Partenaire", group: "partner" as const, since: partner.since }] : []),
    ...(courtship ? [{ id: courtship.person.seed, name: courtship.person.name, type: "Rendez-vous", group: "partner" as const, since: state.week }] : []),
    ...(affair ? [{ id: affair.seed, name: affair.name, type: "Liaison", group: "partner" as const, since: affair.metWeek ?? state.week }] : []),
    ...[...friendsAndContacts.values()].filter(bond => ![courtship?.person.seed, partner?.person.seed, affair?.seed].includes(bond.person.seed)
      && !social.boundaries?.[bond.person.seed]?.closed)
      .map(bond => ({ id: bond.person.seed, name: bond.person.name, type: "conversations" in bond ? "Connaissance" : "Amitié", group: "friends" as const, since: bond.since })),
    ...parents.filter(parent => !parent.deceased && parent.deathWeek === undefined && !parent.incarcerated).map(parent => ({
      id: familyOutingId("parent", parent.portrait), name: parent.name, type: parent.role === "mother" ? "Mère" : "Père",
      group: "family" as const, since: parent.releasedWeek ?? 0,
    })),
    ...siblings.map(sibling => ({
      id: familyOutingId("sibling", sibling.portrait), name: sibling.name, type: sibling.role === "sister" ? "Sœur" : "Frère",
      group: "family" as const, since: 0, age: ageAtWeek(sibling.birthDate, state.week),
    })),
    ...long.children.filter(child => childAge(child, state.week) >= 4 && !child.unwell
      && long.custody?.findLast(rule => rule.children.includes(child.born))?.mode !== "other")
      .map(child => ({ id: "child-" + child.born, name: child.name, type: "Enfant",
        group: "family" as const, since: child.born, age: childAge(child, state.week) })),
  ];
}

const adultActivities = new Set(["club", "sauna", "parapente"]);
export function outingFitsGuest(outing: string, guest?: OutingGuest) {
  return guest?.age === undefined || guest.age >= 18 || !adultActivities.has(outing);
}

export function outingReminder({ life, state, draw }: AdultContext) {
  if (state.week < 12 || !canPlanOuting(state) || draw(47029) >= .16) return;
  if (life.journal.slice(0, 9).some(entry => entry.eventId === "outing-reminder")) return;
  const guests = outingGuests(life, state).filter(guest =>
    guest.type !== "Enfant" && state.week - Math.max(guest.since, state.lastOutings?.[guest.id] ?? 0) >= 12);
  const guest = guests[Math.floor(draw(47031) * guests.length)];
  if (!guest) return;
  return {
    ...event("outing-reminder", guest.name + " aimerait que tu proposes quelque chose",
      "« Ça fait un moment que tu n’as rien organisé pour nous. On pourrait prévoir un truc ensemble ? » te glisse " + guest.name + ".",
      decide("En parler et remettre l’idée à plus tard", "Tu écoutes " + guest.name + " et vous en reparlerez."),
      decide("Laisser passer la remarque", "La conversation s’arrête là.", { ties: -2 })),
    outingTarget: { group: guest.group, contact: guest.id },
  };
}

export function canPlanOuting(state: AdultLife) {
  return !state.ended && !state.adventure && state.justice?.case?.stage !== "custody" && !state.outing
    && !state.recent.slice(0, 2).includes("planned-outing");
}

export function planOuting(life: Life, state: AdultLife, contact: OutingContact | undefined, outing: string): Life {
  if (!canPlanOuting(state) || !plannedOutings.some(item => item.id === outing)) return life;
  if (contact !== undefined) {
    const guest = outingGuests(life, state).find(candidate => candidate.id === contact);
    if (!guest || !outingFitsGuest(outing, guest)) return life;
  }
  return { ...life, adult: { ...state, outing: { contact, outing } } };
}

export function planSharedOuting(life: Life, state: AdultLife, id: string, guest: string, outing: string): Life {
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || state.outing
    || state.playedOutings?.includes(id) || !plannedOutings.some(item => item.id === outing)) return life;
  return { ...life, adult: { ...state, outing: { sharedId: id, guest, outing },
    playedOutings: [...(state.playedOutings ?? []), id] } };
}

export function plannedOutingEvent({ life, state, draw }: AdultContext) {
  const plan = state.outing;
  if (!plan) return;
  const outing = plannedOutings.find(item => item.id === plan.outing);
  const cancel = () => ({ outing: null });
  const skip = decide("Annuler la sortie", "Tu ne dépenses rien.", { resolve: cancel });
  if (!outing) return event("planned-outing", "La sortie n’est plus disponible", "Tu peux choisir une autre activité dans le catalogue.", skip);
  const impact = outingImpact(outing);
  const purchase = { ...impact, expense: "Activité · " + outing.title };
  const alone = pay("Faire l’activité en solo", outing.cost, "Tu profites de la sortie à ton rythme.", { ...purchase, resolve: cancel });
  if ("sharedId" in plan) return event("planned-outing", outing.title, "Ta sortie avec " + plan.guest + " a été acceptée.",
    pay("Faire la sortie", outing.cost, outing.scene, { ...purchase, ties: 4, resolve: cancel }), skip);

  const social = socialState(state.social);
  if (plan.contact === undefined) return event("planned-outing", outing.title + " en solo",
    "Tu as prévu cette activité pour toi.",
    alone, skip);

  const guest = outingGuests(life, state).find(person => person.id === plan.contact);
  const family = guest?.group === "family" && guest.type !== "Enfant" ? familyFor(life) : undefined;
  const partner = social.partner?.status !== "separated" && social.partner?.person.seed === plan.contact ? social.partner : undefined;
  const courtship = !social.partner && social.courtship?.person.seed === plan.contact && social.courtship.steps < courtshipLength ? social.courtship : undefined;
  const bond = partner ?? social.friends.find(friend => friend.person.seed === plan.contact) ?? knownContacts(social).find(contact => contact.person.seed === plan.contact);
  if (!guest || !outingFitsGuest(outing.id, guest) || draw(47023) >= .64 + (bond?.strength ?? family?.bond ?? 65) / 300 + (family ? .08 : 0)) return event("planned-outing", "La sortie à deux est reportée",
    guest ? guest.name + " décline cette semaine. Tu peux maintenir ton activité en solo." : "Cette personne n’est plus disponible pour la sortie.", alone, skip);

  return { ...event("planned-outing", outing.title, guest.name + " accepte ton invitation.",
    pay("Faire la sortie ensemble", outing.cost, outing.scene, { ...purchase, ties: courtship ? 2 : 4,
      detail: family ? "+8 au lien avec la famille" : courtship ? "+1 rendez-vous et +2 affinité de flirt" : guest.type === "Enfant" ? "+4 entourage" : "+8 au lien avec " + guest.name,
      resolve: () => ({ ...cancel(), outingWith: guest.id, family: family ? { ...family, bond: Math.min(100, family.bond + 8) } : undefined,
        social: {
          ...social, partner: partner ? spendTime(partner, state.week, 8) : social.partner,
          courtship: courtship ? completeDate(courtship, state.week, 2) : social.courtship,
          friends: courtship ? social.friends : social.friends.map(friend => friend === bond ? spendTime(friend, state.week, 8) : friend),
          contacts: social.contacts?.map(contact => contact === bond && !courtship ? spendTime(contact, state.week, 8) : contact),
        },
      }),
    }), skip), person: courtship?.person ?? bond?.person };
}
