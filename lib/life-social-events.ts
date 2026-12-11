import { coupleCrisis } from "./life-couple-crises";
import { conflictEvent } from "./life-conflicts";
import { riskyInvitation } from "./life-justice";
import { beginBond, createPerson, endPartner, friendLimit, hash, reactToConflict, socialState, spendTime, type Partner, type Person, type SocialState } from "./life-social";
import { decide, event, pay, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";

type Friend = SocialState["friends"][number];
const outings = [
  { id: "climbing", name: "Accrobranche", invitation: "une sortie accrobranche", cost: 36 },
  { id: "park", name: "Parc d’attractions", invitation: "une journée au parc d’attractions", cost: 54 },
  { id: "dinner", name: "Restaurant", invitation: "un dîner au restaurant", cost: 32 },
  { id: "club", name: "Discothèque", invitation: "une soirée en discothèque", cost: 29 },
  { id: "escape", name: "Escape game", invitation: "un escape game", cost: 26 },
  { id: "concert", name: "Concert", invitation: "d’aller voir un concert", cost: 38 },
  { id: "bowling", name: "Bowling", invitation: "une partie de bowling", cost: 17 },
  { id: "laser", name: "Laser game", invitation: "une partie de laser game", cost: 22 },
  { id: "karaoke", name: "Karaoké", invitation: "une soirée karaoké", cost: 19 },
  { id: "exhibit", name: "Expo", invitation: "une expo interactive", cost: 14 },
  { id: "skating", name: "Patinoire", invitation: "une sortie à la patinoire", cost: 16 },
  { id: "treasure", name: "Chasse au trésor", invitation: "une chasse au trésor en ville", cost: 11 },
];

function withPerson(person: Person, scene: WeeklyEvent): WeeklyEvent {
  return { ...scene, person };
}

function newFace({ life, state }: AdultContext, social: SocialState) {
  return createPerson(hash(life.seed ^ Math.imul(state.week + 1, 69371)), [
    life.name, life.companion ?? life.friend ?? "", social.partner?.person.name ?? "",
    ...social.friends.map(friend => friend.person.name), ...social.history.map(past => past.name),
  ], life.areaNames);
}

function meeting(context: AdultContext, social: SocialState, person: Person, romantic: boolean) {
  const { week } = context.state;
  const place = ["à une soirée", "dans une association", "pendant une sortie de groupe", "à un atelier"][Math.floor(context.draw(811) * 4)];
  const friendship = decide("Accepter de devenir amis", "Tu ajoutes " + person.name + " à ton cercle d’amis.", {
    ties: 5, resolve: () => ({ social: { ...social, friends: [...social.friends, beginBond(person, week)] } }),
  });
  const decline = decide(romantic ? "Refuser les avances" : "Décliner la proposition", "Tu déclines la proposition de " + person.name + ".");
  return withPerson(person, romantic
    ? event("romance", "Une rencontre amoureuse", person.name + " t’a rencontré " + place + " et te propose un rendez-vous.",
      decide("Accepter le rendez-vous et se mettre en couple", "Ton histoire avec " + person.name + " commence. Pour le moment, chacun garde son budget.", {
        ties: 4, resolve: () => ({ social: { ...social, partner: { ...beginBond(person, week), status: "dating" } } }),
      }), ...(social.friends.length < friendLimit ? [friendship] : []), decline)
    : event("friend-meeting", "Une nouvelle amitié ?", person.name + " t’a rencontré " + place + " et aimerait garder le contact.", friendship, decline));
}

function friendOuting(context: AdultContext, social: SocialState, friend: Friend) {
  const name = friend.person.name;
  const week = context.state.week;
  const change = (amount: number) => ({
    social: { ...social, friends: social.friends.map(bond => bond.person.seed === friend.person.seed ? spendTime(bond, week, amount) : bond) },
  });
  if (week > 6 && context.draw(479) < 0.14 && !context.state.recent.includes("story-moving")
    && !context.state.followUps?.some(next => next.type === "referral" && next.person.seed === friend.person.seed)) {
    return withPerson(friend.person, event("story-moving", name + " a besoin de renfort",
      name + " déménage ce week-end. Il manque une paire de bras et il reste un canapé à descendre.",
      decide("Consacrer mon samedi au déménagement", "Ton ami te remercie et garde ton geste en mémoire.", {
        ties: 6, resolve: () => ({ ...change(16), followUps: [...(context.state.followUps ?? []), { type: "referral", due: week + 24, person: friend.person }] }),
      }),
      decide("Garder mon samedi", "Tu déclines poliment. Ton ami s’organise autrement.")));
  }
  const available = outings.filter(outing => !context.state.recent.includes("friend-outing-" + outing.id));
  const activity = available[Math.floor(context.draw(476) * available.length)];
  return withPerson(friend.person, event("friend-outing-" + activity.id, activity.name + " avec " + name,
    name + " te propose " + activity.invitation + " cette semaine. Tu peux aussi proposer de vous retrouver gratuitement.",
    pay("Accepter · " + activity.name, activity.cost, "Cette sortie entretient votre amitié.", {
      ties: 6, expense: "Sortie entre amis · " + activity.name, resolve: () => change(17),
    }),
    decide("Proposer une balade gratuite", "Vous passez du temps ensemble sans toucher au budget.", { ties: 4, resolve: () => change(12) }),
    decide("Refuser la sortie", "Tu gardes ta soirée. Des refus répétés peuvent distendre le lien.", {
      resolve: () => ({ social: { ...social, friends: social.friends.map(bond => bond.person.seed === friend.person.seed ? { ...bond, strength: Math.max(0, bond.strength - 7) } : bond) } }),
    }),
    decide("Se moquer de sa proposition", name + " se sent rabaissé. La conversation tourne à la dispute.", {
      ties: -8,
      resolve: () => ({ social: { ...social, friends: social.friends.map(bond => bond.person.seed === friend.person.seed ? reactToConflict(bond, week, -20, 2) : bond) } }),
    })));
}

function coupleEvent(context: AdultContext, social: SocialState, partner: Partner) {
  const { week, recent } = context.state;
  const { person, status } = partner;
  const { name } = person;
  const update = (change: number, nextStatus = status) => ({
    social: { ...social, partner: { ...spendTime(partner, week, change), status: nextStatus } },
  });
  const divorceCost = 650 + (hash(person.seed ^ 4091) % 7) * 100;
  const divorce = pay("Demander le divorce", divorceCost, "Vous divorcez dans la simulation. Les honoraires sont inscrits au bilan et vos budgets sont séparés.", {
    essential: true, expense: "Honoraires d’avocat · divorce",
    resolve: () => ({ social: endPartner(social, "Divorce", week), well: -8 }),
  });
  const split = decide("Mettre fin à la relation", "Vous vous séparez et reprenez chacun votre budget.", {
    resolve: () => ({ social: endPartner(social, status === "pacs" ? "Rupture du Pacs" : "Rupture", week), well: -6 }),
  });

  if (status === "separated") return withPerson(person, event("divorce", "Régler la séparation",
    "Vous vivez séparément. Le budget du foyer est déjà séparé et le mariage reste en cours dans le jeu.",
    divorce, decide("Rester séparés et reporter le divorce", "Vous restez séparés. Les frais ne sont pas engagés cette semaine.")));

  if (week - partner.since > 12 && context.draw(7301) < 0.008) {
    return withPerson(person, event("grief", "Une nouvelle difficile", name + " est décédé à la suite d’un événement soudain. Vous ne partagez plus les revenus du foyer.",
      decide("Demander du soutien", "Tu t’entoures pour traverser cette période.", { ties: 6, resolve: () => ({ social: endPartner(social, "Décès", week), well: -14 }) }),
      decide("Prendre du temps pour moi", "Tu fais une pause pour encaisser la nouvelle.", { resolve: () => ({ social: endPartner(social, "Décès", week), well: -21 }) })));
  }

  const crisis = coupleCrisis(context, social, partner);
  if (crisis) return crisis;

  if (status === "dating" && partner.strength >= 44 && week - partner.since >= 4 && !recent.includes("move-together")) {
    return withPerson(person, event("move-together", "Habiter ensemble ?", name + " te propose de prendre un logement en commun. Dans Chumchoo, les deux salaires alimenteront le budget du foyer et les charges augmenteront.",
      pay("Emménager ensemble en concubinage", 155, "Vous partagez désormais le budget du foyer. Il prendra effet la semaine prochaine.", { expense: "Installation du couple", resolve: () => update(10, "together") }),
      decide("Rester en couple, chacun chez soi", "Vous prenez votre temps et gardez deux budgets distincts.", { resolve: () => update(7) }),
      split));
  }

  if ((status === "together" || status === "pacs") && partner.strength >= 54 && week - partner.since >= 8 && !recent.includes("commitment")) {
    return withPerson(person, event("commitment", "Quel avenir à deux ?", name + " te propose de discuter du statut de votre couple. Vous partagez déjà les revenus et les charges du foyer.",
      ...(status === "together" ? [pay("Se pacser", 45, "Vous choisissez le Pacs dans la simulation.", { expense: "Organisation du Pacs", resolve: () => update(9, "pacs") })] : []),
      pay("Se marier avec une petite réception", 410, "Vous vous mariez. La réception apparaît dans le bilan.", { expense: "Réception de mariage", resolve: () => update(12, "married") }),
      decide(status === "pacs" ? "Rester pacsés" : "Rester en concubinage", "Vous conservez l’organisation qui vous convient aujourd’hui.", { resolve: () => update(6) }),
      split));
  }

  return withPerson(person, event("couple-outing", "Un moment avec " + name,
    partner.strength < 35 ? name + " a l’impression que vous ne prenez plus de temps ensemble." : name + " propose de passer du temps ensemble cette semaine.",
    pay("Accepter une sortie à deux", 46, "La sortie vous rapproche et elle figure dans le bilan du mois.", { well: 5, resolve: () => update(19) }),
    decide("Prévoir du temps ensemble à la maison", "Vous discutez et passez un bon moment sans dépense.", { well: 3, resolve: () => update(14) }),
    decide("Décliner et garder la soirée pour moi", "Tu prends du temps pour toi. La relation perd un peu de proximité.", {
      resolve: () => ({ social: { ...social, partner: { ...partner, strength: Math.max(0, partner.strength - 9) } } }),
    }),
    decide("Répondre que ses envies n’ont aucune importance", "Ton partenaire se sent ignoré et vous vous disputez.", {
      ties: -9,
      resolve: () => ({ social: { ...social, partner: reactToConflict(partner, week, -22, 2) } }),
    }), status === "married" ? divorce : split));
}

export function socialEvent(context: AdultContext) {
  const { state, draw } = context;
  const social = socialState(state.social);
  const partner = social.partner;
  const friends = social.friends;
  const { week, recent } = state;
  if (week === 1 && !friends.length) return meeting(context, social, newFace(context, social), false);
  if (week === 3 && !partner) return meeting(context, social, newFace(context, social), true);
  if (partner?.status === "separated" && !recent.slice(0, 3).includes("divorce")) return coupleEvent(context, social, partner);

  const firstRecent = recent[0];
  const canMeetPartner = !partner && !recent.includes("romance");
  const canMeetFriend = friends.length < friendLimit && !recent.slice(0, 4).includes("friend-meeting");
  const canGoOut = friends.length > 0 && !firstRecent?.startsWith("friend-outing");
  if (friends[0] && state.justice?.case?.stage !== "investigation") {
    const risky = riskyInvitation(context, social, friends[0]);
    if (risky) return risky;
  }
  if (draw(9201) >= (partner || friends.length ? 0.58 : 0.40)) return;

  const conflict = conflictEvent(context, social);
  if (conflict) return conflict;

  if (partner && partner.status !== "separated" && draw(9203) < 0.55 && firstRecent !== "couple-outing") return coupleEvent(context, social, partner);
  const activity = draw(9205);
  if (canMeetPartner && activity < 0.45) return meeting(context, social, newFace(context, social), true);
  if (canMeetFriend && (activity < 0.65 || !canGoOut)) return meeting(context, social, newFace(context, social), false);
  if (canGoOut) {
    const ordered = [...friends].sort((a, b) => a.lastTime - b.lastTime);
    return friendOuting(context, social, ordered[0]);
  }
}
