import type { AdultLife } from "./life-adult";
import { weeksPerMonth } from "./life-calendar";
import type { Life } from "./life-game";
import { endPartner, socialState, spendTime, type Bond, type Person, type SocialState } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

type Offense = { label: string; count: number };
export type Conviction = { week: number; offenses: Offense[]; fine: number; months: number };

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
  offenses?: Offense[];
  petOffense?: PetOffense;
};
export type Justice = {
  case?: JusticeCase;
  convictions?: number;
  record?: Conviction[];
  rehabilitation?: boolean;
  criminalPath?: boolean;
  restrictedUntil?: number;
  changedAt?: number;
  reentryUntil?: number;
  complaints?: { due: number; count: number; name: string }[];
  petCases?: { kind: PetOffense; due: number }[];
};

const proposals = [
  { title: "Un vol qui rapporte gros", act: "participer à un vol", label: "Vol", reward: 520, severity: 1 },
  { title: "Des objets volés à revendre", act: "revendre des objets volés", label: "Recel de biens volés", reward: 820, severity: 2 },
  { title: "Une proposition de trafic de cannabis", act: "participer à un trafic de cannabis", label: "Trafic de cannabis", reward: 1450, severity: 5 },
  { title: "Une proposition de trafic d’armes", act: "participer à un trafic d’armes", label: "Trafic d’armes", reward: 2300, severity: 10 },
  { title: "L’offre d’un réseau clandestin", act: "participer à un trafic d’organes", label: "Trafic d’organes", reward: 6200, severity: 25 },
  { title: "Un contrat criminel", act: "accepter un contrat d’assassinat", label: "Homicide volontaire rémunéré", reward: 12500, severity: 40 },
];

export function travelRestricted(state: AdultLife) {
  return (state.justice?.restrictedUntil ?? 0) > state.week;
}

export function inCustody(state: AdultLife) {
  return state.justice?.case?.stage === "custody";
}

export function reentryPenalty(state: AdultLife) {
  return state.week < (state.justice?.reentryUntil ?? 0) ? 0.19 : 0;
}

export function employmentRecordPenalty(state: AdultLife) {
  const justice = state.justice;
  if (!justice?.convictions) return reentryPenalty(state);
  const last = justice.record?.[0]?.week;
  const age = last === undefined ? 0 : state.week - last;
  const progress = justice.changedAt === undefined ? 0 : Math.min(.09, Math.max(0, state.week - justice.changedAt) / 400);
  const lasting = Math.max(.035, .20 + Math.min(.10, .025 * (justice.convictions - 1)) - Math.min(.09, age / 1600) - progress);
  return Math.max(reentryPenalty(state), lasting);
}

function addOffense(offenses: Offense[], label: string) {
  return offenses.some(item => item.label === label)
    ? offenses.map(item => item.label === label ? { ...item, count: item.count + 1 } : item)
    : [...offenses, { label, count: 1 }];
}

function endRiskyFriendship(social: SocialState, person: Person, week: number) {
  return {
    ...social, friends: social.friends.filter(friend => friend.person.seed !== person.seed),
    history: [{ name: person.name, outcome: "Amitié rompue après une proposition illégale", week }, ...social.history].slice(0, 12),
  };
}

export function stopRiskyPath(life: Life, state: AdultLife): Life {
  const file = state.justice?.case;
  if (file?.stage !== "investigation" || !file.contact || state.week >= file.due) return life;
  const social = socialState(state.social);
  const contact = file.contact ?? social.friends[0]?.person;
  return { ...life, adult: { ...state, justice: { ...state.justice, case: file.severity >= 25 ? { ...file, contact: undefined } : undefined, criminalPath: false },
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
  if (!continuing && !justice?.criminalPath && elapsed % 12 !== 6 && draw(87911) >= (pending ? .32 : .13 + (state.riskySkill ?? 0) / 1100)) return;
  const count = (pending?.count ?? 0) + 1;
  const roll = draw(87913);
  const proposal = proposals[justice?.criminalPath && roll >= .994 ? 5 : count >= 3 && roll >= .96 ? 4 : roll < .43 ? 0 : roll < .72 ? 1 : roll < .91 ? 2 : 3];
  const reward = Math.max(proposal.reward + Math.min(7, count - 1) * 450, (pending?.lastReward ?? 0) + 350);
  const name = contact.person.name;
  const combined = decide("M’engager dans une vie criminelle", "Les offres clandestines deviennent plus fréquentes.", {
    karma: -6, stress: 8, resolve: () => ({ justice: { ...justice, criminalPath: true, rehabilitation: false } }),
  });
  return { ...event("justice-offer", proposal.title,
    name + " te propose de " + proposal.act + " en échange de " + reward + " €. Tu peux refuser ou prendre tes distances.",
    decide("Refuser la proposition", "Tu poses tes limites et gardes le contact.", {
      resolve: () => ({ social: { ...social, friends: social.friends.map(friend => friend.person.seed === contact.person.seed ? spendTime(friend, week, -3) : friend) } }),
    }),
    decide("Accepter la proposition", "Tu prends part à l’infraction.", {
      income: reward, stress: 9, karma: -12, expense: "Gain lié à une infraction", risk: "Risque de conséquences plus tard",
      resolve: () => {
        const severity = (pending?.severity ?? 0) + proposal.severity;
        const exposure = Math.floor((state.riskySkill ?? 0) / 14);
        const due = pending ? Math.min(pending.due, week + Math.max(3, 15 - count * 2 - exposure)) : week + 19 + Math.floor(draw(87919) * 19) - exposure;
        const nextCase: JusticeCase = {
          count, severity, stage: "investigation", due, contact: contact.person, lastAct: week, lastReward: reward,
          offenses: addOffense(pending?.offenses ?? (pending?.count ? [{ label: "Infraction antérieure (détail indisponible)", count: pending.count }] : []), proposal.label),
        };
        return {
          justice: { ...justice, case: nextCase, rehabilitation: false, changedAt: undefined },
          riskySkill: 8,
          note: "Tu touches la somme promise. Ton choix peut avoir des conséquences plus tard.",
        };
      },
    }),
    ...(count >= 3 && !justice?.criminalPath ? [combined] : []),
    decide("Prendre mes distances", "Tu refuses et mets fin à cette amitié.", {
      resolve: () => ({
        social: endRiskyFriendship(social, contact.person, week),
        justice: pending ? { ...justice, case: pending.severity >= 25 ? { ...pending, contact: undefined } : undefined, criminalPath: false } : undefined,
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

export function justiceEvent(context: AdultContext) {
  const { state, draw } = context;
  const { week, justice } = state;
  const animalCases = justice?.petCases ?? [];
  const complaint = !justice?.case ? justice?.complaints?.filter(item => item.due <= week).sort((a, b) => a.due - b.due)[0] : undefined;
  const animalCase = !justice?.case && !complaint ? animalCases.filter(entry => entry.due <= week).sort((a, b) => a.due - b.due)[0] : undefined;
  const file: JusticeCase | undefined = justice?.case ?? (complaint ? {
    stage: "investigation", due: complaint.due, count: complaint.count, severity: 3,
    offenses: [{ label: "Harcèlement après refus répétés", count: complaint.count }],
  } : animalCase && {
    stage: "investigation", due: animalCase.due, count: 1, severity: animalCase.kind === "kill" ? 8 : 5, petOffense: animalCase.kind,
  });
  if (!file && week > 14 && context.life.jobId === "public-military" && draw(87969) < .012 && !state.recent.includes("military-report")) {
    return event("military-report", "Retour de mission", "Un décès est survenu lors d’une mission. Une enquête interne examine les circonstances. L’unité te demande un compte rendu.",
      decide("Remettre mon compte rendu", "Tu rends ton témoignage. Le service d’accompagnement reste disponible.", { stress: 10, well: -8 }),
      decide("Demander d’abord un accompagnement", "Tu obtiens un entretien, puis tu rends ton témoignage.", { stress: -6, well: -3 }));
  }
  if (!file && week > 24 && draw(87971) < .0008 && !state.recent.includes("accidental-death")) {
    return event("accidental-death", "Une altercation qui dégénère", "Une personne est décédée dans une altercation à laquelle tu as été mêlé. Le tribunal déterminera ton rôle dans cet accident.",
      decide("Répondre à la convocation", "Une procédure pour homicide involontaire s’ouvre.", { stress: 23, well: -13,
        resolve: () => ({ justice: { ...justice, case: { stage: "court", due: week + 2, count: 1, severity: 8,
          offenses: [{ label: "Homicide involontaire", count: 1 }] } } }) }));
  }
  if (!file && justice?.convictions && !justice.rehabilitation && !state.recent.includes("justice-rebuild") && draw(87953) < .05) {
    return event("justice-rebuild", "Changer de cap", "Une structure de réinsertion te propose un accompagnement pour reconstruire ton quotidien et reprendre une activité.",
      decide("M’engager dans le parcours", "Tu commences à reconstruire ton parcours et prends du recul sur tes anciennes fréquentations.", {
        skills: 4, karma: 13, stress: -10, resolve: () => ({ justice: { ...justice, rehabilitation: true, changedAt: week }, riskySkill: -20 }),
      }),
      decide("Reporter cette démarche", "Tu gardes la possibilité d’y revenir plus tard."));
  }
  if (!file || file.stage !== "custody" && file.due > week) return;
  if (file.stage === "investigation") {
    return event("justice-police", "La police t’interpelle",
      (complaint ? complaint.name + " a signalé tes sollicitations répétées après avoir refusé tes avances." : file.petOffense ? file.petOffense === "abandon" ? "La police enquête sur l’abandon de ton animal." : "La police enquête sur la mort de ton animal."
        : "Une enquête a relié ton personnage à " + (file.count === 1 ? "l’infraction" : file.count + " infractions") + ".") + " Tu es convoqué au tribunal.",
      decide("Prendre connaissance de la convocation", "Le tribunal examinera le dossier dans deux semaines.", {
        stress: 22,
        resolve: () => ({ justice: { ...justice, case: { ...file, stage: "court", due: week + 2 },
          petCases: animalCase ? animalCases.filter(entry => entry !== animalCase) : justice?.petCases,
          complaints: complaint ? justice?.complaints?.filter(entry => entry !== complaint) : justice?.complaints } }),
      }));
  }
  if (file.stage === "court") {
    const convictions = (justice?.convictions ?? 0) + 1;
    const severity = file.severity + Math.min(3, convictions - 1);
    const fine = 120 + 110 * severity + 65 * (file.count - 1);
    const prison = severity >= 5 || file.count >= 3;
    const months = severity >= 40 ? 240 : severity >= 25 ? 120 : severity >= 16 ? 60 : severity >= 12 ? 48 : severity >= 10 ? 24 : severity >= 7 ? 18 : 6;
    const monitoring = !prison && severity >= 3 && draw(87963) < .65 ? 16 : 0;
    const duration = months * weeksPerMonth;
    const offenses = file.offenses ?? [{ label: file.petOffense === "abandon" ? "Abandon d’un animal"
      : file.petOffense === "kill" ? "Mort d’un animal causée volontairement" : "Infraction (détail indisponible)", count: file.count }];
    const record = [{ week, offenses, fine, months: prison ? months : 0 }, ...(justice?.record ?? [])];
    const formerSocial = socialState(state.social);
    const lostSocial = { ...endPartner(formerSocial, "Rupture à l’entrée en prison", week), friends: [], courtship: undefined, pendingFlirt: undefined, pendingApproach: undefined, affair: undefined };
    return event("justice-court", "Le tribunal rend son jugement",
      "Le jugement prévoit une amende simulée de " + fine + " €" + (prison ? " et " + months + " mois de prison." : monitoring ? " et quatre mois sous bracelet électronique. Les départs en vacances sont suspendus." : "."),
      decide("Prendre connaissance du jugement", "Tu prends connaissance des conséquences.", {
        stress: prison ? 38 : 17, well: prison ? -20 : -8,
        resolve: () => ({
          justice: { ...justice, convictions, record, criminalPath: false, restrictedUntil: monitoring ? week + monitoring : undefined, case: prison ? { ...file, stage: "custody", started: week + 1, due: week + 1 + duration } : undefined },
          cost: fine, label: "Amende du tribunal",
          ...(prison ? {
            work: { status: "looking" as const, weeksWithoutWork: 0 },
            career: state.career && { ...state.career, training: undefined, application: undefined },
            social: lostSocial,
          } : {}),
          note: prison ? "La prison commence la semaine prochaine. Le compte est gelé après l’amende. Ton couple et tes amitiés prennent fin et les visites aux enfants sont suspendues."
            : "L’amende apparaît dans ton budget et le dossier est clos.",
        }),
      }));
  }
  if (week >= file.due) {
    const finish = (support: boolean) => ({
      justice: { ...justice, case: undefined, reentryUntil: week + 1 + (support ? 20 : 36), rehabilitation: support || undefined, changedAt: support ? week : undefined },
      riskySkill: support ? -20 : 0,
    });
    return event("justice-release", "Sortie de prison",
      "Ton compte est débloqué, ainsi que l’accès à ta famille. Il faudra du temps pour retrouver un emploi et reconstruire ton entourage.",
      decide("Me faire accompagner pour retrouver un emploi", "L’accompagnement facilite progressivement ton retour vers l’emploi.", { karma: 13, stress: -20, resolve: () => finish(true) }),
      decide("Reprendre mes démarches à mon rythme", "Tu choisis de relancer tes candidatures puis de reconstruire ton quotidien.", { stress: -6, resolve: () => finish(false) }));
  }
  return event("justice-custody", "Une semaine en prison", "Il te reste " + sentenceLength(file.due - week) + " à purger. Ton compte reste gelé.",
    decide("Écrire à ma famille", "Tu donnes des nouvelles à ta famille."),
    decide("Préparer mon retour", "Tu réfléchis aux démarches et aux candidatures que tu pourras faire à la sortie."));
}
