import { ageAtWeek, birthDateFor, isBirthdayWeek } from "./life-calendar";
import { familyFor, type Parent } from "./life-family";
import { hash, socialIdentity, socialState, spendTime, type Bond } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export function friendBirthday(friend: Bond) {
  return birthDateFor(friend.person.seed, socialIdentity(friend.person.seed, friend.person.meetingAge).age, friend.person.metWeek ?? friend.since);
}

function parentBirthday(parent: Parent, seed: number) {
  return birthDateFor(seed ^ Math.imul(parent.portrait + 1, 77003), 39 + hash(seed ^ parent.portrait) % 17);
}

export function parentAge(parent: Parent, seed: number, week: number) {
  return ageAtWeek(parentBirthday(parent, seed), parent.deathWeek ?? week);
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
        expense: "Participation aux obsèques", essential: true, ties: 5, resolve: () => ({ family: changed, well: -16 }),
      }),
      decide("Rendre hommage avec les proches", "Vous prenez le temps de partager vos souvenirs.", { resolve: () => ({ family: changed, well: -20 }) }));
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
  if (!people.length) return;
  const change = (amount: number) => ({
    social: {
      ...social,
      partner: partnerCelebrates && partner ? spendTime(partner, week, amount) : partner,
      friends: social.friends.map(item => friends.includes(item) ? spendTime(item, week, amount) : item),
    },
    family: relatives.length ? { ...family, bond: Math.min(100, family.bond + amount) } : undefined,
  });
  const title = people.length === 1 ? "L’anniversaire de " + people[0].name : "Des anniversaires cette semaine";
  const names = new Intl.ListFormat("fr-FR").format(people.map(person => person.name));
  return { ...event("friend-birthday", title, names + (people.length > 1 ? " fêtent leur anniversaire" : " fête son anniversaire")
    + " cette semaine. Tu peux participer au cadeau, envoyer un message ou passer ton tour.",
    pay(people.length === 1 ? "Participer au cadeau" : "Participer aux cadeaux", 27 * people.length, "Ton attention fait plaisir.", {
      karma: 3, ties: 4, resolve: () => change(12),
    }),
    decide("Souhaiter un bon anniversaire sans cadeau", "Tu prends des nouvelles et partages un bon moment.", { ties: 3, resolve: () => change(7) }),
    decide("Passer mon tour", "Vous aurez d’autres occasions de vous voir.")),
    birthdayNotice: { title, reasons: people.map(({ name, reason }) => name + " · " + reason) },
    person: people.length !== 1 ? undefined : partnerCelebrates ? partner?.person : friends[0]?.person };
}
