import type { AdultLife } from "./life-adult";
import { weeksPerMonth } from "./life-calendar";
import type { Life } from "./life-game";
import { separatePartners, socialState, spendTime, type Bond, type Person, type SocialState } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

type PetOffense = "abandon" | "kill";
type JusticeCase = {
  stage: "investigation" | "court" | "custody";
  due: number;
  count: number;
  severity: number;
  started?: number;
  contact?: Person;
  lastAct?: number;
  lastReward?: number;
  petOffense?: PetOffense;
};
export type Justice = {
  case?: JusticeCase;
  convictions?: number;
  reentryUntil?: number;
  petCases?: { kind: PetOffense; due: number }[];
};

const proposals = [
  { title: "Un vol qui rapporte gros", act: "participer à un vol", reward: 520, severity: 1 },
  { title: "Des objets volés à revendre", act: "revendre des objets volés", reward: 820, severity: 2 },
  { title: "Une proposition de trafic de cannabis", act: "participer à un trafic de cannabis", reward: 1450, severity: 3 },
  { title: "Une proposition de trafic d’armes", act: "participer à un trafic d’armes", reward: 2300, severity: 5 },
];

export function inCustody(state: AdultLife) {
  return state.justice?.case?.stage === "custody";
}

export function reentryPenalty(state: AdultLife) {
  return state.week < (state.justice?.reentryUntil ?? 0) ? 0.19 : 0;
}

function endRiskyFriendship(social: SocialState, person: Person, week: number) {
  return {
    ...social, friends: social.friends.filter(friend => friend.person.seed !== person.seed),
    history: [{ name: person.name, outcome: "Amitié rompue après une proposition illégale", week }, ...social.history].slice(0, 12),
  };
}

export function stopRiskyPath(life: Life, state: AdultLife): Life {
  const file = state.justice?.case;
  if (file?.stage !== "investigation" || state.week >= file.due) return life;
  const social = socialState(state.social);
  const contact = file.contact ?? social.friends[0]?.person;
  return { ...life, adult: { ...state, justice: { ...state.justice, case: undefined },
    social: contact ? endRiskyFriendship(social, contact, state.week) : social } };
}

export function riskyInvitation(context: AdultContext, social: SocialState, contact: Bond) {
  const { state, draw } = context;
  const { week, recent, justice } = state;
  const pending = justice?.case;
  const elapsed = week - contact.since;
  if (elapsed < 4 || pending && pending.stage !== "investigation" || recent.slice(0, 2).includes("justice-offer")) return;
  if (pending?.contact && contact.person.seed !== pending.contact.seed) return;
  const continuing = pending && week - (pending.lastAct ?? week - 5) >= 5;
  if (!continuing && elapsed % 12 !== 6 && draw(87911) >= (pending ? .32 : .13)) return;
  const count = (pending?.count ?? 0) + 1;
  const roll = draw(87913);
  const proposal = proposals[roll < .43 ? 0 : roll < .72 ? 1 : roll < .92 ? 2 : 3];
  const reward = Math.max(proposal.reward + Math.min(7, count - 1) * 450, (pending?.lastReward ?? 0) + 350);
  const name = contact.person.name;
  return { ...event("justice-offer", proposal.title,
    name + " te propose de " + proposal.act + " en échange de " + reward + " €. Tu peux refuser ou prendre tes distances.",
    decide("Refuser la proposition", "Tu poses tes limites et gardes le contact.", {
      resolve: () => ({ social: { ...social, friends: social.friends.map(friend => friend.person.seed === contact.person.seed ? spendTime(friend, week, -3) : friend) } }),
    }),
    decide("Accepter la proposition", "Tu prends part à l’infraction.", {
      resolve: () => {
        const severity = (pending?.severity ?? 0) + proposal.severity;
        const due = pending ? Math.min(pending.due, week + Math.max(3, 15 - count * 2)) : week + 19 + Math.floor(draw(87919) * 19);
        const nextCase: JusticeCase = {
          count, severity, stage: "investigation", due, contact: contact.person, lastAct: week, lastReward: reward,
        };
        return {
          justice: { ...justice, case: nextCase },
          income: reward, label: "Gain lié à une infraction", stress: 9,
          note: "Tu touches la somme promise. Ton choix peut avoir des conséquences plus tard.",
        };
      },
    }),
    decide("Prendre mes distances", "Tu refuses et mets fin à cette amitié.", {
      resolve: () => ({
        social: endRiskyFriendship(social, contact.person, week),
        justice: pending ? { ...justice, case: undefined } : undefined,
      }),
    })), person: contact.person };
}

export function repeatRiskyInvitation(context: AdultContext) {
  const file = context.state.justice?.case;
  if (file?.stage !== "investigation" || context.state.week >= file.due) return;
  const social = socialState(context.state.social);
  const contact = social.friends.find(friend => friend.person.seed === file.contact?.seed) ?? (!file.contact ? social.friends[0] : undefined);
  if (contact) return riskyInvitation(context, social, contact);
}

export function sentenceLength(weeks: number) {
  const months = Math.floor(weeks / weeksPerMonth);
  return [months ? months + " mois" : "", weeks % weeksPerMonth ? weeks % weeksPerMonth + " sem." : ""].filter(Boolean).join(" ") || "0 sem.";
}

export function justiceEvent({ state, draw }: AdultContext) {
  const { week, justice } = state;
  const animalCases = justice?.petCases ?? [];
  const animalCase = !justice?.case ? animalCases.filter(entry => entry.due <= week).sort((a, b) => a.due - b.due)[0] : undefined;
  const file: JusticeCase | undefined = justice?.case ?? (animalCase && {
    stage: "investigation", due: animalCase.due, count: 1, severity: animalCase.kind === "kill" ? 8 : 5, petOffense: animalCase.kind,
  });
  if (!file || file.stage !== "custody" && file.due > week) return;
  if (file.stage === "investigation") {
    return event("justice-police", "La police t’interpelle",
      (file.petOffense ? file.petOffense === "abandon" ? "La police enquête sur l’abandon de ton animal." : "La police enquête sur la mort de ton animal."
        : "Une enquête a relié ton personnage à " + (file.count === 1 ? "l’infraction" : file.count + " infractions") + ".") + " Tu es convoqué au tribunal.",
      decide("Prendre connaissance de la convocation", "Le tribunal examinera le dossier dans deux semaines.", {
        resolve: () => ({ justice: { ...justice, case: { ...file, stage: "court", due: week + 2 },
          petCases: animalCase ? animalCases.filter(entry => entry !== animalCase) : justice?.petCases }, stress: 22 }),
      }));
  }
  if (file.stage === "court") {
    const convictions = (justice?.convictions ?? 0) + 1;
    const severity = file.severity + Math.min(3, convictions - 1);
    const fine = 120 + 110 * severity + 65 * (file.count - 1);
    const prison = severity >= 5 || file.count >= 3;
    const months = severity >= 16 ? 60 : severity >= 11 ? 48 : severity >= 7 ? 18 : 6;
    const duration = months * weeksPerMonth;
    return event("justice-court", "Le tribunal rend son jugement",
      "Le jugement prévoit une amende simulée de " + fine + " €" + (prison ? " et " + months + " mois de prison." : "."),
      decide("Prendre connaissance du jugement", "Tu prends connaissance des conséquences.", {
        resolve: () => ({
          justice: { ...justice, convictions, case: prison ? { ...file, stage: "custody", started: week + 1, due: week + 1 + duration } : undefined },
          cost: fine, label: "Amende du tribunal",
          ...(prison ? {
            work: { status: "looking" as const, weeksWithoutWork: 0 },
            career: state.career && { ...state.career, training: undefined, application: undefined },
          } : {}),
          stress: prison ? 38 : 17, well: prison ? -20 : -8,
          note: prison ? "La prison commence la semaine prochaine. Ton emploi et tes démarches professionnelles sont interrompus."
            : "L’amende apparaît dans ton budget et le dossier est clos.",
        }),
      }));
  }
  if (week >= file.due) {
    const finish = (support: boolean) => ({
      justice: { ...justice, case: undefined, reentryUntil: week + 1 + (support ? 20 : 36) },
      stress: support ? -20 : -6,
    });
    return event("justice-release", "Sortie de prison",
      "Tu reprends ta vie dehors. Si tu cherches du travail, les réponses positives sont plus rares au début de la réinsertion.",
      decide("Me faire accompagner pour retrouver un emploi", "L’accompagnement facilite progressivement ton retour vers l’emploi.", { resolve: () => finish(true) }),
      decide("Reprendre mes démarches à mon rythme", "Tu choisis de relancer tes candidatures puis de reconstruire ton quotidien.", { resolve: () => finish(false) }));
  }
  const social = socialState(state.social);
  const partner = social.partner;
  if (week === file.started && partner && partner.status !== "separated"
    && draw(87937) < (partner.strength < 65 ? .76 : .40)) {
    return event("justice-separation", "Une séparation pendant ta peine",
      partner.person.name + " annonce la fin de votre vie de couple. Vos revenus et dépenses du foyer seront séparés.",
      decide("Encaisser la nouvelle", "La séparation apparaît dans ton historique.", {
        resolve: () => ({ social: separatePartners(social, "Séparation pendant l’incarcération", week), well: -14 }),
      }));
  }
  return event("justice-custody", "Une semaine en prison", "Il te reste " + sentenceLength(file.due - week) + " à purger. Ton personnage ne touche aucun salaire cette semaine.",
    decide("Écrire à mes proches", "Tu reprends contact avec ton entourage.", {
      ties: 3, resolve: () => ({ social: {
        ...social, friends: social.friends.map(friend => spendTime(friend, week, 3)),
        partner: partner && partner.status !== "separated" ? spendTime(partner, week, 4) : partner,
      } }),
    }),
    decide("Préparer mon retour", "Tu réfléchis aux démarches et aux candidatures que tu pourras faire à la sortie."));
}
