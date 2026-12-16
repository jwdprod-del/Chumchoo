import { retirementAge } from "./life-long";
import { localContact, meetPerson, socialTemperament } from "./life-meetings";
import { reentryPenalty } from "./life-justice";
import { beginBond, friendLimit, reactToConflict, separatePartners, socialState, spendTime } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export function socialStory(context: AdultContext) {
  const { life, state, draw } = context;
  const { week, recent } = state;
  const social = socialState(state.social);
  const partner = social.partner?.status === "separated" ? undefined : social.partner;
  const temperament = socialTemperament(life.seed);
  if (social.affair && !social.affair.revealed && week >= social.affair.due) {
    const affair = social.affair;
    if (!partner) return event("affair-result", "Mettre fin à une histoire en suspens",
      "Ta relation a changé depuis cette aventure.", decide("Tourner la page", "Tu reprends ton quotidien.", {
        resolve: () => ({ social: { ...social, affair: undefined } }),
      }));
    return event("affair-result", "Ton partenaire découvre l’aventure",
      affair.person.name + " et toi avez gardé un secret. Ton partenaire te demande une explication.",
      decide("En parler franchement", "La confiance baisse et vous décidez d’en reparler.", {
        stress: 10, resolve: () => ({ social: { ...social, affair: { ...affair, revealed: true }, partner: reactToConflict(partner, week, -28, 2) } }),
      }),
      decide("Mettre fin à l’aventure et rester en couple", "L’aventure se termine. La confiance reste à reconstruire.", {
        resolve: () => ({ social: { ...social, affair: undefined, partner: reactToConflict(partner, week, -16, 1) } }),
      }),
      decide("Mettre fin à ma relation", "Vous vous séparez et devez réorganiser votre quotidien.", {
        well: -9, resolve: () => ({ social: { ...separatePartners(social, "Séparation après une aventure", week), affair: undefined } }),
      }));
  }
  if (social.pendingFlirt && !partner) return event("affair-result", "Une relation qui a changé",
    "Ton ancien projet de faire des avances est en suspens.", decide("Continuer", "Tu laisses passer l’occasion.", {
      resolve: () => ({ social: { ...social, pendingFlirt: undefined } }),
    }));
  const candidate = social.pendingFlirt;
  if (partner && !social.affair && (candidate || week >= 10 && !recent.includes("affair-offer") && draw(7441) < .024)) {
    const contact = candidate ?? meetPerson(context, social, 7273, true);
    const clean = { ...social, pendingFlirt: undefined };
    return { ...event("affair-offer", candidate ? "Faire des avances à " + contact.name + " ?" : "Une proposition qui te fait hésiter",
      candidate ? "Tu as envie de proposer un rendez-vous à " + contact.name + " alors que tu es déjà en couple."
        : contact.name + " te propose un rendez-vous romantique en sachant que tu es en couple.",
      decide(candidate ? "Proposer le rendez-vous" : "Accepter le rendez-vous", "Ton choix peut changer ta relation.", {
        resolve: () => candidate && draw(7443) > .67
          ? { social: { ...clean, friends: clean.friends.map(friend => friend.person.seed === contact.seed ? reactToConflict(friend, week, -13, 1) : friend) },
            note: contact.name + " refuse, et votre amitié devient plus distante.", well: -3 }
          : { social: { ...clean, affair: { person: contact, due: week + 3 + Math.floor(draw(7447) * 9) } },
            note: "Tu commences une liaison avec " + contact.name + ". Ton couple garde son statut.", well: 4, stress: 7 },
      }),
      decide(candidate ? "Ne pas faire d’avances" : "Refuser la proposition", "Tu poses une limite et prends du temps pour ton couple.", {
        well: 2, resolve: () => ({ social: { ...clean, partner: spendTime(partner, week, 5) } }),
      })), person: contact };
  }
  if (week >= 9 && !recent.includes("social-boundaries") && draw(7451) < .025) {
    const contact = meetPerson(context, social, 7273);
    const scenes = [
      "Quelqu’un te surveille régulièrement en sortant du travail et insiste pour connaître tes horaires.",
      "Une connaissance recommence à t’écrire alors que tu as déjà demandé de garder tes distances.",
      "Des rumeurs sur ta vie privée circulent. Une personne insiste pour que tu lui racontes tout.",
    ];
    return { ...event("social-boundaries", "Des limites à faire respecter", scenes[Math.floor(draw(7453) * scenes.length)],
      decide("Poser une limite et en parler à une personne de confiance", "Tu clarifies ce qui te met mal à l’aise et cherches du soutien.", { ties: 5, stress: -8 }),
      decide("Garder mes distances", "Tu limites les contacts. La situation continue de te préoccuper.", { stress: 5 })), person: contact };
  }
  if (life.age < retirementAge && state.work.status === "working" && week >= 6 && social.friends.length < friendLimit && !recent.includes("work-friend") && draw(7463) < (reentryPenalty(state) ? .02 : temperament.goesOut ? .03 : .075)) {
    const { person: colleague, remaining, remembered } = localContact(context, social, "work", 7273);
    return { ...event("work-friend", "Un lien se crée au travail",
      colleague.name + " te propose de déjeuner ensemble après une matinée chargée.",
      decide("Déjeuner ensemble", "Tu te fais un ami au travail.", {
        ties: 4, resolve: () => ({ social: { ...social, acquaintances: remaining, friends: [...social.friends, { ...beginBond(colleague, week), source: "work" }] } }),
      }),
      decide("Décliner poliment", "Les rapports restent professionnels.", {
        resolve: () => ({ social: { ...social, acquaintances: remembered } }),
      })), person: colleague };
  }
}
