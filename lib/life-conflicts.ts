import { affinity, hasActiveRelationships, reactToConflict, type Bond, type Partner, type SocialState } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

type Reaction = [strength: number, tension: number];

const repair: Reaction = [14, -2];
const pause: Reaction = [-2, 0];
const hostile: Reaction = [-24, 2];

function conflictBetween(context: AdultContext, state: SocialState, friend: Bond, partner: Partner) {
  const friendName = friend.person.name;
  const partnerName = partner.person.name;
  const week = context.state.week;
  const react = (friendResponse: Reaction, partnerResponse: Reaction) => ({
    social: {
      ...state,
      friends: state.friends.map(bond => bond.person.seed === friend.person.seed ? reactToConflict(bond, week, ...friendResponse) : bond),
      partner: reactToConflict(partner, week, ...partnerResponse),
    },
  });
  return { ...event("group-conflict", "La soirée tourne à la dispute",
    friendName + " et " + partnerName + " se sont disputés après une remarque mal prise. Les deux te demandent comment tu as vécu la soirée.",
    decide("Écouter les deux et proposer d’en reparler au calme", "La discussion reprend plus calmement et tes deux liens se renforcent.", { ties: 5, resolve: () => react([10, -2], [10, -2]) }),
    decide("Prendre parti et reprocher la soirée à " + friendName, "La remarque blesse " + friendName + " et votre amitié se fragilise.", { ties: -8, resolve: () => react(hostile, [2, 0]) }),
    decide("Répondre sèchement à " + partnerName + " devant tout le monde", "La dispute reprend. Ton partenaire et ton ami prennent leurs distances.", { ties: -13, resolve: () => react([-11, 1], hostile) }),
    decide("Quitter la soirée et laisser retomber la tension", "La soirée se termine. Le désaccord reste à régler.", { ties: -2, resolve: () => react(pause, pause) })),
  person: partner.person };
}

function directConflict(context: AdultContext, state: SocialState, bond: Bond, partner?: Partner) {
  const { person } = bond;
  const { name } = person;
  const week = context.state.week;
  const react = (response: Reaction) => ({
    social: partner
      ? { ...state, partner: reactToConflict(partner, week, ...response) }
      : { ...state, friends: state.friends.map(friend => friend.person.seed === person.seed ? reactToConflict(friend, week, ...response) : friend) },
  });
  const tense = (bond.tension ?? 0) >= 2;
  const stories = partner
    ? [name + " trouve que vous ne vous répartissez pas les tâches comme prévu.", name + " a mal pris le ton de votre dernière conversation.", "Tu avais promis de libérer ta soirée. " + name + " découvre que tu as fait d’autres projets."]
    : ["Vous aviez prévu de vous retrouver devant le cinéma. " + name + " a attendu devant l’entrée sans savoir que tu avais changé de programme.", "Dans votre groupe de discussion, tu as plaisanté sur un sujet sensible pour " + name + ". Cette personne aimerait t’expliquer ce qui l’a blessée.", "Vous aviez prévu de déjeuner ensemble. Tu as déplacé le rendez-vous au dernier moment et " + name + " avait déjà réservé sa pause."];
  return { ...event(partner ? "couple-conflict" : "friend-conflict",
    tense ? "Un conflit à désamorcer avec " + name : "Un désaccord avec " + name,
    tense ? "Le ton est monté la dernière fois. " + name + " veut savoir si vous pouvez repartir sur de meilleures bases."
      : stories[Math.floor(context.draw(5201) * stories.length)],
    decide(tense ? "Présenter mes excuses et écouter sa version" : "Expliquer mon point de vue et écouter sa version",
      "Vous prenez le temps de vous expliquer. La tension diminue.", { ties: 4, resolve: () => react(repair) }),
    decide("Proposer de reparler quand nous serons plus calmes", "Vous prenez une pause. Il faudra encore aborder le désaccord.", { resolve: () => react(pause) }),
    decide("Rejeter toute la faute sur " + name, "Le ton monte et votre lien se fragilise.", { ties: -9, resolve: () => react(hostile) }),
    decide("Se moquer et couper court à la discussion", "La réponse blesse " + name + ", qui prend ses distances.", { ties: -13, resolve: () => react([-32, 3]) })),
  person };
}

export function conflictEvent(context: AdultContext, state: SocialState) {
  if (!hasActiveRelationships(state) || context.state.recent.slice(0, 3).some(id => id.endsWith("-conflict"))) return;
  const partner = state.partner?.status === "separated" ? undefined : state.partner;
  const friend = [...state.friends].sort((a, b) => (b.tension ?? 0) - (a.tension ?? 0) || a.lastTime - b.lastTime)[0];
  const tension = Math.max(partner?.tension ?? 0, friend?.tension ?? 0);
  if (context.draw(5243) >= (tension >= 2 ? 0.34 : 0.19)) return;
  const kind = context.draw(5249);
  const coupleConflict = partner && context.draw(5251) < 1 - affinity(context.life.seed, partner.person.seed).score / 145;
  if (friend && partner && coupleConflict && kind < 0.28) return conflictBetween(context, state, friend, partner);
  if (partner && coupleConflict && (!friend || kind < 0.64)) return directConflict(context, state, partner, partner);
  if (friend) return directConflict(context, state, friend);
}
