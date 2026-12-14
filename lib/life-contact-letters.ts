import { containsProfanity } from "./life-custom-name";
import { buildConversation } from "./life-conversations";
import { availableParents, familyFor, livingParents, parentalHelp } from "./life-family";
import { socialState, spendTime } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export const letterLimit = 800;

export function checkLetter(input: string) {
  const text = input.normalize("NFC").trim();
  if (!/[\p{L}\p{N}]/u.test(text)) return { error: "Écris un message avant de l’envoyer." };
  if (text.length > letterLimit) return { error: "Ta lettre peut faire jusqu’à " + letterLimit + " caractères." };
  if (containsProfanity(text)) return { error: "Reformule les insultes ou les expressions interdites avant d’envoyer ta lettre." };
  return { text };
}

export function replyIntent(text: string) {
  const plain = text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  if (/\b(ne m['’]ecris plus|laisse[- ]moi tranquille|couper les ponts|ne veux plus|arrete de m['’]ecrire|je t['’]en veux)\b/u.test(plain)) return "distance";
  if (/\b(difficulte[s]?|decouvert|budget|souci[s]? d['’]argent|besoin d['’]aide|coup de pouce)\b/u.test(plain)) return "help";
  if (/\b(merci|tu me manques|desole[e]?|je pense a toi|on se voit|rendez-vous|a bientot|je t['’]embrasse)\b/u.test(plain)) return "warm";
  return "neutral";
}

export function contactLetter({ life, state, draw, month }: AdultContext) {
  if (state.week < 5 || state.recent.slice(0, 4).includes("close-contact") || draw(7867) >= .14) return;
  const family = familyFor(life);
  const social = socialState(state.social);
  const contacts = [
    ...livingParents(life, family).map(parent => ({ kind: "parent" as const, name: parent.name, person: parent })),
    ...family.background.siblings.map(sibling => ({ kind: "sibling" as const, name: sibling.name, person: sibling })),
    ...social.friends.map(friend => ({ kind: "friend" as const, name: friend.person.name, person: friend })),
  ];
  if (!contacts.length) return;
  const sender = contacts[Math.floor(draw(7869) * contacts.length)];
  const letter = draw(7871) < .43 || state.recent.slice(0, 3).some(id => id.startsWith("discussion-"));
  const bySms = letter && draw(7873) < .55;
  const title = bySms ? "SMS de " + sender.name : "Une lettre de " + sender.name;
  const reason = sender.kind === "friend" ? " Vous avez laissé passer quelques semaines depuis votre dernière discussion."
    : sender.kind === "sibling" ? " Il y a du nouveau dans la famille et tu lui manques."
      : " Entre deux nouvelles de la famille, cette personne te demande comment se passe ton quotidien.";
  const help = sender.kind === "parent" && life.cash < 0 && parentalHelp(life, family)
    && availableParents(life, family).includes(sender.person);
  const response = (points: number) => sender.kind === "friend"
    ? { social: { ...social, friends: social.friends.map(friend => friend === sender.person ? spendTime(friend, state.week, points) : friend) } }
    : { family: { ...family, bond: Math.max(0, Math.min(100, family.bond + points)) } };
  const entry = sender.name + " t’a écrit pour prendre de tes nouvelles.";
  const amount = family.means === "veryAffluent" ? 440 : family.means === "affluent" ? 220 : family.means === "middle" ? 75 : 20;
  const financialHelp = help ? [decide("Répondre et expliquer mes difficultés", "Tu reçois " + amount + " € pour ce mois-ci.", {
    resolve: () => ({ ...response(5), income: amount, label: "Aide ponctuelle d’un parent" }),
  })] : [];
  if (!letter) {
    return buildConversation({ life, state, draw, month }, {
      name: sender.name, circle: sender.kind === "friend" ? "friendship" : "family",
      role: sender.kind === "friend" ? "une personne de ton cercle d’amis" : sender.kind === "parent"
        ? sender.person.role === "mother" ? "ta mère" : "ton père" : sender.person.role === "brother" ? "ton frère" : "ta sœur",
      person: sender.kind === "friend" ? sender.person.person : undefined,
    }, financialHelp);
  }
  function writtenReply(input: string) {
    const intent = replyIntent(input);
    const points = { distance: -10, help: 4, warm: 9, neutral: 3 }[intent];
    const supported = intent === "help" && help;
    const note = intent === "distance" ? sender.name + " comprend que tu veux prendre tes distances. Votre lien se refroidit."
      : supported ? sender.name + " comprend ta situation et t’envoie " + amount + " €."
      : intent === "help" ? sender.name + " prend tes difficultés au sérieux et t’offre une oreille attentive."
      : intent === "warm" ? "Tes mots touchent " + sender.name + ". Vous vous rapprochez."
      : sender.name + " reçoit de tes nouvelles. Vous gardez le contact.";
    return { ...response(points), note, ties: Math.sign(points) * 2,
      correspondence: { id: "close-contact", title, week: state.week, note, reply: input },
      ...(supported ? { income: amount, label: "Aide ponctuelle d’un parent" } : {}),
    };
  }
  const ignored = bySms ? "Le SMS reste sans réponse." : "La lettre reste sans réponse.";
  return {
    ...event("close-contact", title,
      entry + reason + (help ? " Cette personne peut aussi te donner un coup de pouce si tu lui expliques tes difficultés." : ""),
      decide("Écrire une réponse", "Tu donnes de tes nouvelles par écrit.", {
        letterPrompt: sender.name, resolve: (_context, input) => writtenReply(input),
      }),
      decide("Ne pas répondre", ignored + " Vous échangez un peu moins.", { resolve: () => ({
        ...response(-3), correspondence: { id: "close-contact", title, week: state.week, note: entry + " " + ignored },
      }) })),
    incomingMessage: bySms ? { channel: "SMS", sender: sender.name, subject: "Prendre de tes nouvelles" } as const : undefined,
  };
}
