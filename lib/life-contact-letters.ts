import { availableParents, familyFor, livingParents, parentalHelp } from "./life-family";
import { socialState, spendTime } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export function contactLetter({ life, state, draw }: AdultContext) {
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
  const letter = draw(7871) < .43;
  const place = letter ? "Une lettre de " : "Un appel de ";
  const reason = sender.kind === "friend" ? " Vous avez laissé passer quelques semaines depuis votre dernière discussion."
    : sender.kind === "sibling" ? " Il y a du nouveau dans la famille et tu lui manques."
      : " Entre deux nouvelles de la famille, cette personne te demande comment se passe ton quotidien.";
  const help = sender.kind === "parent" && life.cash < 0 && parentalHelp(life, family)
    && availableParents(life, family).includes(sender.person);
  const response = (points: number) => sender.kind === "friend"
    ? { social: { ...social, friends: social.friends.map(friend => friend === sender.person ? spendTime(friend, state.week, points) : friend) } }
    : { family: { ...family, bond: Math.max(0, Math.min(100, family.bond + points)) } };
  const entry = letter ? sender.name + " t’a écrit pour prendre de tes nouvelles." : sender.name + " appelle pour savoir comment tu vas.";
  const amount = family.means === "veryAffluent" ? 440 : family.means === "affluent" ? 220 : family.means === "middle" ? 75 : 20;
  return event("close-contact", place + sender.name,
    entry + reason + (help ? " Cette personne peut aussi te donner un coup de pouce si tu lui expliques tes difficultés." : ""),
    decide(letter ? "Écrire une réponse" : "Décrocher et discuter",
      letter ? "Tu donnes de tes nouvelles par écrit. Votre lien se renforce." : "Vous prenez le temps de discuter et de reprendre contact.",
      { ties: 3, resolve: () => response(9) }),
    ...(help ? [decide("Répondre et expliquer mes difficultés", "Tu reçois " + amount + " € pour ce mois-ci.", {
      resolve: () => ({ ...response(5), income: amount, label: "Aide ponctuelle d’un parent" }),
    })] : []),
    decide(letter ? "Laisser la lettre sans réponse" : "Laisser sonner le téléphone",
      letter ? "La lettre reste sans réponse et vous échangez un peu moins." : "L’appel reste sans réponse et vous échangez un peu moins.",
      { resolve: () => response(-3) }));
}
