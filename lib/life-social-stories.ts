import { reentryPenalty } from "./life-justice";
import type { Life } from "./life-game";
import type { AdultLife } from "./life-adult";
import { beginBond, createPerson, friendLimit, hash, reactToConflict, separatePartners, socialState, spendTime } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export function proposeFlirt(life: Life, state: AdultLife, friendSeed: number) {
  const social = socialState(state.social);
  const friend = social.friends.find(bond => bond.person.seed === friendSeed);
  if (!friend || !social.partner || social.partner.status === "separated" || social.pendingFlirt || social.affair
    || state.ended || state.justice?.case?.stage === "custody" || state.recent.includes("affair-offer")) return life;
  return { ...life, adult: { ...state, social: { ...social, pendingFlirt: friend.person } } };
}

export function socialStory(context: AdultContext) {
  const { life, state, draw } = context;
  const { week, recent } = state;
  const social = socialState(state.social);
  const partner = social.partner?.status === "separated" ? undefined : social.partner;
  const person = () => createPerson(hash(life.seed ^ Math.imul(week + 1, 7273)),
    [life.name, social.partner?.person.name ?? "", ...social.friends.map(friend => friend.person.name)], life.areaNames);
  if (social.affair && week >= social.affair.due) {
    const affair = social.affair;
    if (!partner) return event("affair-result", "Mettre fin à une histoire en suspens",
      "Ta relation a changé depuis cette aventure.", decide("Tourner la page", "Tu reprends ton quotidien.", {
        resolve: () => ({ social: { ...social, affair: undefined } }),
      }));
    return event("affair-result", "Ton partenaire découvre l’aventure",
      affair.person.name + " et toi avez gardé un secret. Ton partenaire te demande une explication.",
      decide("En parler franchement", "La confiance baisse et vous décidez d’en reparler.", {
        resolve: () => ({ social: { ...social, affair: undefined, partner: reactToConflict(partner, week, -28, 2) }, stress: 10 }),
      }),
      decide("Mettre fin à ma relation", "Vous vous séparez et devez réorganiser votre quotidien.", {
        resolve: () => ({ social: { ...separatePartners(social, "Séparation après une aventure", week), affair: undefined }, well: -9 }),
      }));
  }
  if (social.pendingFlirt && !partner) return event("affair-result", "Une relation qui a changé",
    "Ton ancien projet de faire des avances est en suspens.", decide("Continuer", "Tu laisses passer l’occasion.", {
      resolve: () => ({ social: { ...social, pendingFlirt: undefined } }),
    }));
  const candidate = social.pendingFlirt;
  if (partner && !social.affair && (candidate || week >= 10 && !recent.includes("affair-offer") && draw(7441) < .024)) {
    const contact = candidate ?? person();
    const clean = { ...social, pendingFlirt: undefined };
    return { ...event("affair-offer", candidate ? "Faire des avances à " + contact.name + " ?" : "Une proposition qui te fait hésiter",
      candidate ? "Tu as envie de proposer un rendez-vous à " + contact.name + " alors que tu es déjà en couple."
        : contact.name + " te propose un rendez-vous romantique en sachant que tu es en couple.",
      decide(candidate ? "Proposer le rendez-vous" : "Accepter le rendez-vous", "Ton choix peut changer ta relation.", {
        resolve: () => candidate && draw(7443) > .67
          ? { social: { ...clean, friends: clean.friends.map(friend => friend.person.seed === contact.seed ? reactToConflict(friend, week, -13, 1) : friend) },
            note: contact.name + " refuse, et votre amitié devient plus distante.", well: -3 }
          : { social: { ...clean, affair: { person: contact, due: week + 3 + Math.floor(draw(7447) * 9) } },
            note: "Tu passes du temps avec " + contact.name + ". Cette aventure peut refaire surface.", well: 4, stress: 7 },
      }),
      decide(candidate ? "Ne pas faire d’avances" : "Refuser la proposition", "Tu poses une limite et prends du temps pour ton couple.", {
        resolve: () => ({ social: { ...clean, partner: spendTime(partner, week, 5) }, well: 2 }),
      })), person: contact };
  }
  if (week >= 9 && !recent.includes("social-boundaries") && draw(7451) < .025) {
    const contact = person();
    const scenes = [
      "Quelqu’un te surveille régulièrement en sortant du travail et insiste pour connaître tes horaires.",
      "Une connaissance recommence à t’écrire alors que tu as déjà demandé de garder tes distances.",
      "Des rumeurs sur ta vie privée circulent. Une personne insiste pour que tu lui racontes tout.",
    ];
    return { ...event("social-boundaries", "Des limites à faire respecter", scenes[Math.floor(draw(7453) * scenes.length)],
      decide("Poser une limite et en parler à une personne de confiance", "Tu clarifies ce qui te met mal à l’aise et cherches du soutien.", { ties: 5, resolve: () => ({ stress: -8 }) }),
      decide("Garder mes distances", "Tu limites les contacts. La situation continue de te préoccuper.", { resolve: () => ({ stress: 5 }) })), person: contact };
  }
  if (state.work.status === "working" && week >= 6 && social.friends.length < friendLimit && !recent.includes("work-friend") && draw(7463) < (reentryPenalty(state) ? .02 : .065)) {
    const colleague = person();
    return { ...event("work-friend", "Un lien se crée au travail",
      colleague.name + " te propose de prendre le déjeuner ensemble après une matinée animée.",
      decide("Déjeuner ensemble", "Tu te fais un ami au travail.", {
        ties: 4, resolve: () => ({ social: { ...social, friends: [...social.friends, { ...beginBond(colleague, week), source: "work" }] } }),
      }),
      decide("Décliner poliment", "Les rapports restent professionnels.")), person: colleague };
  }
}
