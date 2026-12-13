import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { gifts } from "./life-gifts";
import { ageAtWeek, birthDateAtWeek, birthDateFor, birthdayWeek, isBirthdayWeek, weeksPerMonth, weeksPerYear, type BirthDate } from "./life-calendar";
import { familyFor, type Parent } from "./life-family";
import { hash, hobbiesFor, socialIdentity, socialState, spendTime, type Bond, type Person } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export function personBirthday(person: Person, fallbackWeek = 0) {
  return birthDateFor(person.seed, socialIdentity(person.seed, person.meetingAge).age, person.metWeek ?? fallbackWeek);
}

export function friendBirthday(friend: Bond) {
  return personBirthday(friend.person, friend.since);
}

export function parentBirthday(parent: Parent, seed: number) {
  return birthDateFor(seed ^ Math.imul(parent.portrait + 1, 77003), 39 + hash(seed ^ parent.portrait) % 17);
}

export function parentAge(parent: Parent, seed: number, week: number) {
  return ageAtWeek(parentBirthday(parent, seed), parent.deathWeek ?? week);
}

type Birthday = { id: string; name: string; relation: string; birth: BirthDate };

export function upcomingBirthdays(life: Life, state: AdultLife) {
  const { parents, siblings } = familyFor(life).background;
  const { friends, partner, courtship, acquaintances } = socialState(state.social);
  const family: Birthday[] = [
    ...parents.filter(parent => !parent.deceased && parent.deathWeek === undefined).map(parent => ({
      id: "parent-" + parent.portrait, name: parent.name, relation: parent.role === "mother" ? "Mère" : "Père", birth: parentBirthday(parent, life.seed),
    })),
    ...siblings.map((sibling, index) => ({
      id: "sibling-" + index, name: sibling.name, relation: sibling.role === "sister" ? "Sœur" : "Frère", birth: sibling.birthDate,
    })),
    ...(state.long?.children ?? []).map((child, index) => ({
      id: "child-" + index, name: child.name, relation: "Enfant", birth: birthDateAtWeek(child.born),
    })),
  ];
  const people = new Map<number, Birthday>();
  const add = (person: Person, relation: string, birth: BirthDate) => {
    if (!people.has(person.seed)) people.set(person.seed, { id: "person-" + person.seed, name: person.name, relation, birth });
  };
  if (partner && partner.status !== "separated") add(partner.person, "Partenaire", friendBirthday(partner));
  for (const friend of friends) add(friend.person, "Amitié", friendBirthday(friend));
  if (courtship) add(courtship.person, "Flirt", personBirthday(courtship.person));
  for (const { person, source } of acquaintances ?? []) add(person, source === "work" ? "Collègue" : "Voisinage", personBirthday(person));

  return [...family, ...people.values()].map(item => {
    const until = (birthdayWeek(item.birth) - state.week % weeksPerYear + weeksPerYear) % weeksPerYear;
    const week = state.week + until;
    return { ...item, until, month: Math.floor(week / weeksPerMonth) + 1 };
  }).sort((a, b) => a.until - b.until || a.birth.day - b.birth.day || a.name.localeCompare(b.name, "fr"));
}

export function relativeEvent(context: AdultContext) {
  const { life, state, draw } = context;
  const { week, recent } = state;
  const family = familyFor(life);
  const background = family.background;
  const parent = background.parents.find(candidate => {
    if (candidate.deceased) return false;
    const age = parentAge(candidate, life.seed, week);
    const lifespan = 69 + hash(life.seed ^ Math.imul(candidate.portrait + 1, 92021)) % 34;
    return age >= lifespan || age >= 47 && draw(92023 + candidate.portrait) < .00014;
  });
  if (parent) {
    const changed = { ...family, background: { ...background, parents: background.parents.map(item => item === parent
      ? { ...item, deceased: true, deathWeek: week } : item) } };
    return event("parent-funeral", "Le décès de " + parent.name,
      "Ta famille organise les obsèques. Tu peux te joindre à elle ou rendre hommage autrement.",
      pay("Assister aux obsèques et participer aux frais", 480, "Tu accompagnes ta famille et participes à la cérémonie.", {
        expense: "Participation aux obsèques", essential: true, ties: 5, well: -16, resolve: () => ({ family: changed }),
      }),
      decide("Rendre hommage avec les proches", "Vous prenez le temps de partager vos souvenirs.", { well: -20, resolve: () => ({ family: changed }) }));
  }
  const released = background.parents.find(candidate => !candidate.deceased && candidate.incarcerated
    && week >= 8 + hash(life.seed ^ Math.imul(candidate.portrait + 1, 92119)) % 240);
  if (released) {
    const update = (bondChange: number) => ({ family: { ...family, bond: Math.max(0, Math.min(100, family.bond + bondChange)),
      background: { ...background, parents: background.parents.map(parent => parent === released
        ? { ...parent, incarcerated: false, releasedWeek: week } : parent) } } });
    return event("parent-release-" + released.portrait, released.name + " est sorti" + (released.role === "mother" ? "e" : "") + " de prison",
      "Tu reçois un message de " + released.name + ". Une rencontre est possible si tu en as envie.",
      decide("Proposer un rendez-vous", "Vous prenez le temps de reprendre contact.", { ties: 5, resolve: () => update(10) }),
      decide("Répondre par message", "Tu reprends des nouvelles à ton rythme.", { ties: 2, resolve: () => update(4) }),
      decide("Garder mes distances", "Tu prends le temps de décider si tu veux renouer le contact.", { resolve: () => update(0) }));
  }
  if (week > 15 && background.siblings.length && draw(92027) < .024 && !recent.some(id => id.startsWith("sibling-"))) {
    const sibling = background.siblings[Math.floor(draw(92029) * background.siblings.length)];
    const age = ageAtWeek(sibling.birthDate, week);
    const update = (patch: Partial<typeof sibling>) => ({ family: { ...family, background: {
      ...background, siblings: background.siblings.map(item => item === sibling ? { ...item, ...patch } : item),
    } } });
    if (age >= 20 && !sibling.married && draw(92031) < .63) {
      return event("sibling-wedding", "Le mariage de " + sibling.name, sibling.name + " t’invite à célébrer son mariage.",
        pay("Participer et apporter un cadeau", 96, "Vous partagez une belle journée.", { karma: 3, ties: 8, well: 6, resolve: () => update({ married: true }) }),
        decide("Envoyer un mot", "Tu félicites le couple avec un message.", { ties: 3, resolve: () => update({ married: true }) }));
    }
    return event("sibling-accident", "Un accident dans la fratrie", sibling.name + " se remet d’un accident et a besoin d’aide dans son quotidien.",
      pay("Passer voir et donner un coup de main", 35, "Tu participes aux déplacements et à quelques courses.", { ties: 6, expense: "Aide à la fratrie", karma: 6, resolve: () => update({ accidentWeek: week }) }),
      decide("Prendre des nouvelles à distance", "Tu prends le temps d’écouter et de proposer ton soutien.", { ties: 3, karma: 3, resolve: () => update({ accidentWeek: week }) }));
  }
}

export function birthdayEvent({ life, state }: AdultContext) {
  const { week } = state;
  const social = socialState(state.social);
  const family = familyFor(life);
  const { parents, siblings } = family.background;
  const friends = social.friends.filter(friend => isBirthdayWeek(friendBirthday(friend), week));
  const partner = social.partner;
  const partnerCelebrates = Boolean(partner && partner.status !== "separated" && isBirthdayWeek(friendBirthday(partner), week));
  const familyCloseness = family.bond >= 65 ? "vous êtes proches" : family.bond >= 35 ? "vous gardez le contact" : "vous vous parlez peu en ce moment";
  const relatives = [
    ...parents.filter(parent => !parent.deceased && isBirthdayWeek(parentBirthday(parent, life.seed), week))
      .map(parent => ({ name: parent.name, reason: (parent.role === "mother" ? "ta mère" : "ton père") + " · " + familyCloseness })),
    ...siblings.filter(sibling => isBirthdayWeek(sibling.birthDate, week))
      .map(sibling => ({ name: sibling.name, reason: (sibling.role === "sister" ? "ta sœur" : "ton frère") + " · " + familyCloseness })),
  ];
  const people = [
    ...(partnerCelebrates && partner ? [{ name: partner.person.name, reason: "ton ou ta partenaire · " + (partner.strength >= 65 ? "vous êtes très proches" : "vous partagez une histoire ensemble") }] : []),
    ...friends.map(bond => ({ name: bond.person.name,
      reason: (bond.strength >= 70 ? "amitié proche" : "amitié") + " depuis " + Math.max(1, week - bond.since)
        + (week - bond.since <= 1 ? " semaine" : " semaines") + (bond.source === "work" ? " · vous vous êtes rencontrés au travail"
          : bond.source === "neighbor" ? " · vous vous êtes rencontrés dans le quartier"
          : bond.source === "outing" ? " · vous vous êtes rencontrés lors d’une sortie" : "") })),
    ...relatives,
  ];
  const position = week % weeksPerYear;
  const occasion = position === 46 ? "Noël" : position === 5 && partner?.status !== "separated" && partner ? "Saint-Valentin" : undefined;
  const seasonal = occasion && !people.length ? (partner?.status !== "separated" ? partner : undefined) ?? (occasion === "Noël" ? social.friends[0] : undefined) : undefined;
  if (!people.length && !seasonal) return;
  const contacts = [
    ...(seasonal ? [{ bond: seasonal, name: seasonal.person.name }] : [
      ...(partnerCelebrates && partner ? [{ bond: partner, name: partner.person.name }] : []),
      ...friends.map(bond => ({ bond, name: bond.person.name })),
    ]),
    ...relatives.map(relative => ({ name: relative.name, bond: undefined })),
  ];
  const change = (bond: Bond | undefined, amount: number) => ({
    social: {
      ...social,
      partner: partner && bond === partner ? spendTime(partner, week, amount) : partner,
      friends: social.friends.map(item => bond === item ? spendTime(item, week, amount) : item),
    },
    family: bond ? undefined : { ...family, bond: Math.max(0, Math.min(100, family.bond + amount)) },
  });
  const title = seasonal ? occasion + " avec " + seasonal.person.name
    : people.length === 1 ? "L’anniversaire de " + people[0].name : "Des anniversaires cette semaine";
  const names = new Intl.ListFormat("fr-FR").format(people.map(person => person.name));
  const options = [
    decide(seasonal ? "Souhaiter une bonne fête" : "Souhaiter un bon anniversaire sans cadeau", "Tu prends des nouvelles.", {
      ties: 3, resolve: () => {
        const first = contacts[0];
        return first ? change(first.bond, 5) : {};
      },
    }),
    decide("Passer mon tour", "Vous aurez d’autres occasions de vous voir."),
  ];
  const giftOptions = contacts.flatMap(({ bond, name }) => gifts.map(gift => {
    const likes = Boolean(bond && hobbiesFor(bond.person.seed).includes(gift.affinity));
    const impact = likes ? 12 : gift.quirky && (bond?.strength ?? family.bond) < 60 ? -3 : gift.quirky ? 8 : 5;
    const option = options.push(pay(gift.name, gift.cost, impact < 0
      ? name + " ne comprend pas ta blague. Le lien se tend un peu."
      : likes ? name + " adore ton cadeau, qui colle à ses goûts." : name + " apprécie l’attention.", {
      ties: impact < 0 ? -2 : 3, karma: 3, expense: "Cadeau · " + gift.name, resolve: () => change(bond, impact),
    })) - 1;
    return { recipient: name, option, section: gift.section, giftId: gift.id };
  }));
  return {
    ...event(seasonal ? "seasonal-gift" : "friend-birthday", title, seasonal ? "Tu peux choisir un cadeau pour l’occasion ou envoyer un mot."
      : names + (people.length > 1 ? " fêtent leur anniversaire" : " fête son anniversaire")
        + " cette semaine. Tu peux choisir un cadeau, envoyer un message ou passer ton tour.", ...options),
    giftOptions,
    birthdayNotice: seasonal ? undefined : { title, reasons: people.map(({ name, reason }) => name + " · " + reason) },
  };
}
