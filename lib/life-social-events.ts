import { stagedConversation } from "./life-conversations";
import { startCourtship } from "./life-courtship";
import { casualMeeting, friendRomance } from "./life-approaches";
import { localContact, meetPerson, meetingPlace, meetingSource, socialTemperament } from "./life-meetings";
import { pickOuting } from "./life-outings";
import { coupleCrisis } from "./life-couple-crises";
import { conflictEvent } from "./life-conflicts";
import { reentryPenalty, riskyInvitation } from "./life-justice";
import { affinity, beginBond, compatibleAttraction, endPartner, friendLimit, hash, reactToConflict, socialState, spendTime, type Partner, type Person, type SocialState } from "./life-social";
import { decide, event, pay, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";

type Friend = SocialState["friends"][number];
function withPerson(person: Person, scene: WeeklyEvent): WeeklyEvent {
  return { ...scene, person };
}

function meeting(context: AdultContext, social: SocialState, romantic: boolean) {
  const source = meetingSource(context);
  const local = !romantic && source !== "outing" ? localContact(context, social, source, 69371) : undefined;
  const person = local?.person ?? meetPerson(context, social, 69371, romantic);
  if (romantic && !compatibleAttraction(context.life, person, context.life.countryCode)) return;
  const { week } = context.state;
  const afterPrison = reentryPenalty(context.state) > 0;
  const place = meetingPlace(context, source);
  const friendship = decide("Accepter de devenir amis", "Tu ajoutes " + person.name + " à ton cercle d’amis.", {
    ties: 5, resolve: () => ({ social: { ...social, acquaintances: local?.remaining ?? social.acquaintances, friends: [...social.friends, { ...beginBond(person, week), source }] } }),
  });
  const decline = decide(romantic ? "Refuser les avances" : "Décliner la proposition", "Tu déclines la proposition de " + person.name + ".",
    local ? { resolve: () => ({ social: { ...social, acquaintances: local.remembered } }) } : {});
  return withPerson(person, romantic
    ? event("romance", "Une invitation à faire connaissance", "Vous vous êtes croisés " + place + ". " + person.name + " aimerait te revoir en tête à tête.",
      decide("Accepter un premier rendez-vous", "Vous convenez de vous revoir et de prendre le temps de faire connaissance.", {
        ties: 3, resolve: () => ({ social: startCourtship(social, person, week, source) }),
      }), ...(social.friends.length < friendLimit ? [friendship] : []), decline)
    : event("friend-meeting", afterPrison ? "Un contact de la réinsertion" : source === "work" ? "Une amitié au travail ?" : source === "neighbor" ? "Une rencontre de voisinage" : "Une nouvelle amitié ?",
      afterPrison ? person.name + " connaît quelqu’un rencontré pendant ta détention. Cette personne aimerait garder le contact."
        : local?.person.metWeek !== undefined && local.person.metWeek < week ? person.name + " te propose à nouveau de faire connaissance " + place + "."
          : "Vous vous êtes croisés " + place + ". " + person.name + " aimerait garder le contact.", friendship, decline));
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
      decide("Consacrer mon samedi au déménagement", "Ton ami te remercie et garde ton geste en mémoire.", { exertion: 9,
        ties: 6, karma: 6, resolve: () => ({ ...change(16), followUps: [...(context.state.followUps ?? []), { type: "referral", due: week + 24, person: friend.person }] }),
      }),
      decide("Garder mon samedi", "Tu déclines poliment. Ton ami s’organise autrement.")));
  }
  const { activity, reset } = pickOuting(context.life, friend.person, social.outingsSeen ?? [], context.draw(476));
  const outing = (amount: number) => ({ social: { ...change(amount).social, outingsSeen: [...(reset ? [] : social.outingsSeen ?? []), activity.id] } });
  return withPerson(friend.person, event("friend-outing-" + activity.id, activity.name + " avec " + name,
    name + " a une idée pour vous retrouver. Tu peux aussi proposer une activité gratuite.",
    pay("Accepter · " + activity.name, activity.cost, "Cette sortie entretient votre amitié.", { exertion: activity.exertion,
      ties: 6, well: 4, expense: "Sortie entre amis · " + activity.name, resolve: () => outing(17),
    }),
    decide("Proposer une balade gratuite", "Vous passez du temps ensemble sans toucher au budget.", { exertion: 5, ties: 4, resolve: () => outing(12) }),
    decide("Refuser la sortie", "Tu gardes ta soirée. Des refus répétés peuvent distendre le lien.", {
      resolve: () => ({ social: { ...outing(0).social, friends: social.friends.map(bond => bond.person.seed === friend.person.seed ? { ...bond, strength: Math.max(0, bond.strength - 7) } : bond) } }),
    }),
    decide("Se moquer de sa proposition", name + " se sent rabaissé. La conversation tourne à la dispute.", {
      ties: -8,
      karma: -4, resolve: () => ({ social: { ...outing(0).social, friends: social.friends.map(bond => bond.person.seed === friend.person.seed ? reactToConflict(bond, week, -20, 2) : bond) } }),
    })));
}

function coupleEvent(context: AdultContext, social: SocialState, partner: Partner) {
  const { week, recent } = context.state;
  const { person, status } = partner;
  const { name } = person;
  const update = (change: number, nextStatus = status) => ({
    social: { ...social, partner: { ...spendTime(partner, week, change), status: nextStatus, engaged: nextStatus === "married" ? undefined : partner.engaged } },
  });
  const divorceCost = 650 + (hash(person.seed ^ 4091) % 7) * 100;
  const divorce = pay("Demander le divorce", divorceCost, "Vous divorcez dans la simulation. Les honoraires sont inscrits au bilan et vos budgets sont séparés.", {
    essential: true, expense: "Honoraires d’avocat · divorce",
    well: -8, resolve: () => ({ social: endPartner(social, "Divorce", week) }),
  });
  const split = decide("Mettre fin à la relation", "Vous vous séparez et reprenez chacun votre budget.", {
    well: -6, resolve: () => ({ social: endPartner(social, status === "pacs" ? "Rupture du Pacs" : "Rupture", week) }),
  });

  if (status === "separated") return withPerson(person, event("divorce", "Régler la séparation",
    "Vous vivez séparément. Le budget du foyer est déjà séparé et le mariage reste en cours dans le jeu.",
    divorce, decide("Rester séparés et reporter le divorce", "Vous restez séparés. Les frais ne sont pas engagés cette semaine.")));

  const risk = .0008 + Math.max(0, context.life.age - 62) * .00058;
  if (week - partner.since > 12 && context.draw(7301) < risk) {
    return withPerson(person, event("grief", "Une nouvelle difficile", name + (context.life.age > 61 || context.draw(7309) < .41 ? " est décédé après une maladie." : " est décédé dans un accident.") + " Tu traverses un deuil.",
      decide("Demander du soutien", "Tu t’entoures pour traverser cette période.", { ties: 6, well: -14, resolve: () => ({ social: endPartner(social, "Décès", week) }) }),
      decide("Prendre du temps pour moi", "Tu fais une pause pour encaisser la nouvelle.", { well: -21, resolve: () => ({ social: endPartner(social, "Décès", week) }) })));
  }

  const score = affinity(context.life.seed, person.seed).score;
  const crisis = context.draw(7393) < (score >= 75 ? .36 : score < 40 ? 1 : .72) ? coupleCrisis(context, social, partner) : undefined;
  if (crisis) return crisis;

  if (status === "dating" && partner.strength >= 44 && week - partner.since >= 4 && !recent.includes("move-together")) {
    return withPerson(person, event("move-together", "Habiter ensemble ?", name + " te propose de prendre un logement en commun. Dans Chumchoo, les deux salaires alimenteront le budget du foyer et les charges augmenteront.",
      pay("Emménager ensemble en concubinage", 155, "Vous partagez désormais le budget du foyer. Il prendra effet la semaine prochaine.", { expense: "Installation du couple", resolve: () => update(10, "together") }),
      decide("Rester en couple, chacun chez soi", "Vous prenez votre temps et gardez deux budgets distincts.", { resolve: () => update(7) }),
      split));
  }

  if ((status === "together" || status === "pacs") && partner.strength >= 54 && week - partner.since >= 8 && !recent.includes("commitment")) {
    return stagedConversation(event("commitment", "Quel avenir à deux ?", name + " te propose de discuter du statut de votre couple. Vous partagez déjà les revenus et les charges du foyer.",
      ...(status === "together" ? [pay("Se pacser", 45, "Vous choisissez le Pacs dans la simulation.", { expense: "Organisation du Pacs", resolve: () => update(9, "pacs") })] : []),
      pay("Se marier avec une petite réception", 410, "Vous vous mariez. La réception apparaît dans le bilan.", { expense: "Réception de mariage", resolve: () => update(12, "married") }),
      decide(status === "pacs" ? "Rester pacsés" : "Rester en concubinage", "Vous conservez l’organisation qui vous convient aujourd’hui.", { resolve: () => update(6) }),
      split), person, status === "together"
      ? { text: "Je me verrais bien me pacser. On partage déjà un foyer et ça me convient d’avancer doucement, sans organiser une réception maintenant.", preferred: 0 }
      : { text: "Le Pacs me va très bien pour l’instant. Je préfère qu’on attende d’avoir vraiment envie d’un mariage tous les deux avant de fixer une date.", preferred: 1 });
  }

  const { activity, reset } = pickOuting(context.life, person, social.outingsSeen ?? [], context.draw(7531));
  const outing = (change: number) => ({ social: { ...update(change).social, outingsSeen: [...(reset ? [] : social.outingsSeen ?? []), activity.id] } });
  return withPerson(person, event("couple-outing", activity.name + " avec " + name,
    partner.strength < 35 ? name + " a l’impression que vous ne prenez plus de temps ensemble." : name + " propose de passer du temps ensemble cette semaine.",
    pay("Accepter · " + activity.name, activity.cost, "La sortie vous rapproche.", { exertion: activity.exertion, well: 5, resolve: () => outing(16 + Math.floor(score / 20)) }),
    decide("Prévoir du temps ensemble à la maison", "Vous discutez et passez un bon moment sans dépense.", { well: 3, resolve: () => outing(14) }),
    decide("Décliner et garder la soirée pour moi", "Tu prends du temps pour toi. La relation perd un peu de proximité.", {
      resolve: () => ({ social: { ...outing(0).social, partner: { ...partner, strength: Math.max(0, partner.strength - (score >= 75 ? 5 : 9)) } } }),
    }),
    decide("Répondre que ses envies n’ont aucune importance", "Ton partenaire se sent ignoré et vous vous disputez.", { karma: -5,
      ties: -9,
      resolve: () => ({ social: { ...outing(0).social, partner: reactToConflict(partner, week, -22, 2) } }),
    }), status === "married" ? divorce : split));
}

const relationshipScene = /^(romance|friend-romance|casual-meeting|courtship-.+|couple-.+|move-together|commitment|drama-intimacy|grief)$/u;

export function relationshipOpportunity(context: AdultContext) {
  const { life, state, draw } = context;
  const social = socialState(state.social);
  const partner = social.partner;
  const { week } = state;
  if (week < 3 || social.courtship || social.pendingApproach || social.pendingFlirt || social.affair) return;

  const last = life.journal.find(entry => entry.eventId && relationshipScene.test(entry.eventId));
  const gap = week - (last?.week ?? 0);
  const { goesOut } = socialTemperament(life.seed);
  if (gap < 3 || gap < (goesOut ? 6 : 8) && draw(84131) >= (goesOut ? .26 : .16)) return;

  const inCouple = Boolean(partner && partner.status !== "separated");
  const lastCasual = life.journal.find(entry => entry.eventId === "casual-meeting")?.week ?? 0;
  if (last?.eventId !== "casual-meeting" && (week - lastCasual >= (inCouple ? 28 : 16) || draw(84133) < (inCouple ? .19 : .38))) {
    const casual = casualMeeting(context);
    if (casual) return casual;
  }
  if (partner && partner.status !== "separated") return coupleEvent(context, social, partner);
  if (partner?.status === "separated") return casualMeeting(context);
  return friendRomance(context) ?? meeting(context, social, true);
}

export function socialEvent(context: AdultContext) {
  const { state, draw } = context;
  const social = socialState(state.social);
  const partner = social.partner;
  const friends = social.friends;
  const { week, recent } = state;
  const { sociable, goesOut } = socialTemperament(context.life.seed);
  if (week === 1 && !friends.length && (sociable || draw(84131) < .45)) return meeting(context, social, false);
  if (partner?.status === "separated" && !recent.slice(0, 3).includes("divorce")) return coupleEvent(context, social, partner);

  const firstRecent = recent[0];
  const canMeetFriend = friends.length < friendLimit && !recent.slice(0, 4).includes("friend-meeting")
    && (reentryPenalty(state) === 0 || draw(73711) < .32);
  const canGoOut = friends.length > 0 && !firstRecent?.startsWith("friend-outing");
  if (friends[0] && state.justice?.case?.stage !== "investigation") {
    const risky = draw(7319) < .96 - context.life.ties / 125 + Math.max(0, -(state.karma ?? 0)) / 250 ? riskyInvitation(context, social, friends[0]) : undefined;
    if (risky) return risky;
  }
  if (draw(9201) >= (partner || friends.length ? .38 : .16) + context.life.ties / 480 + (sociable ? .14 : 0) + (goesOut ? .06 : 0)) return;

  const conflict = conflictEvent(context, social);
  if (conflict) return conflict;

  if (partner && partner.status !== "separated" && draw(9203) < 0.55 && firstRecent !== "couple-outing") return coupleEvent(context, social, partner);
  const activity = draw(9205);
  if (canMeetFriend && !friends.length && context.life.ties <= 24 && draw(73621) < .45) {
    const contact = meetPerson(context, social, 69371);
    return withPerson(contact, event("uncertain-contact", "Une proposition qui te met le doute",
      contact.name + " promet de l’argent facile, sans expliquer clairement d’où viendrait le paiement.",
      decide("Écouter et garder le contact", "Tu as désormais une relation de plus, aux intentions incertaines.", {
        resolve: () => ({ social: { ...social, friends: [...friends, beginBond(contact, week)] } }),
      }),
      decide("Prendre mes distances", "Tu déclines la proposition.")));
  }
  if (canMeetFriend && (activity < 0.65 || !canGoOut)) return meeting(context, social, false);
  if (canGoOut) {
    const ordered = [...friends].sort((a, b) => a.lastTime - b.lastTime);
    return friendOuting(context, social, ordered[0]);
  }
}
