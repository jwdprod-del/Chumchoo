import { decide, event, type AdultContext } from "./life-weekly-choice";
import type { FollowUp } from "./life-stories";

const stories = [
  {
    title: "Le karaoké sans micro",
    start: "La sono du camping tombe en panne en plein concours. L’animatrice te demande de tenir la scène cinq minutes.",
    action: "Improviser un karaoké avec le public", origin: "Tu fais chanter le camping sans micro. Quelqu’un filme ton grand final.",
    middle: "La gérante du camping a retrouvé ta vidéo. Elle te propose d’animer la soirée d’ouverture.",
    job: "Animer la soirée d’ouverture", amount: 110,
    end: "Ton ancien karaoké ressort au beau milieu d’une fête de quartier. Les gens ont appris le refrain. Tu découvres que tu en avais inventé la moitié.",
    embrace: "Reprendre le refrain avec tout le monde", discreet: "Envoyer la vidéo à tes proches et filer au buffet",
  },
  {
    title: "La table qui prenait l’eau",
    start: "À la brocante, une table bancale supporte tant bien que mal les cartons du vendeur. La pluie arrive.",
    action: "Aider le vendeur à remettre le stand d’aplomb", origin: "Tu sauves les cartons. Le vendeur prend une photo de ta cale improvisée en carton de calendrier.",
    middle: "Le vendeur de la brocante a ouvert un atelier de réemploi. Il cherche quelqu’un pour accueillir les premiers visiteurs.",
    job: "Donner un coup de main à l’atelier", amount: 95,
    end: "L’atelier expose la photo de ta table bancale sous le titre « Architecture d’urgence ». Des gens demandent si la cale est à vendre.",
    embrace: "Signer un exemplaire de la photo", discreet: "Remercier l’atelier et laisser la cale dans l’anonymat",
  },
  {
    title: "Le gâteau qui penchait",
    start: "Le gâteau de la fête du quartier s’est affaissé. Quelqu’un propose de le servir debout et de faire comme si c’était voulu.",
    action: "Transformer le gâteau en parts à partager", origin: "Tu sers des parts dans des tasses. Le jury invente un prix pour le dessert qui se mange à la cuillère.",
    middle: "Une personne du jury ouvre une petite cantine. Elle cherche quelqu’un pour tenir le stand des desserts lors de l’inauguration.",
    job: "Tenir le stand des desserts", amount: 85,
    end: "À la fête du quartier, le gâteau penché est devenu une tradition. Le gagnant de cette année l’a fait exprès et réclame des points d’acrobatie.",
    embrace: "Remettre le trophée à la cuillère", discreet: "Goûter en secret et rentrer avec une part",
  },
  {
    title: "Le défilé en pantoufles",
    start: "Le présentateur du vide-dressing annonce un défilé improvisé. Les seules chaussures à ta taille sont des pantoufles en forme de grenouille.",
    action: "Défiler avec les pantoufles grenouille", origin: "Tu traverses la salle en faisant couiner les deux grenouilles. Quelqu’un en fait l’affiche du défilé.",
    middle: "L’équipe du vide-dressing t’invite à présenter sa prochaine collecte. Les pantoufles ont leur propre mention sur l’affiche.",
    job: "Présenter la collecte", amount: 75,
    end: "Une nouvelle affiche du quartier te rend hommage. Elle reproduit tes pantoufles, mais te crédite comme « Responsable des amphibiens ».",
    embrace: "Réclamer un badge officiel des amphibiens", discreet: "Garder l’affiche pour toi",
  },
] as const;

export type EchoFollowUp = {
  type: "echo"; due: number; story: number; step: 1 | 2;
  origin: { title: string; age: number; week: number };
};

export function echoOpening({ life, state, draw }: AdultContext) {
  if (state.week < 4 || draw(58690) >= .055) return;
  const available = stories.map((story, index) => ({ story, index }))
    .filter(({ index }) => !life.journal.some(entry => entry.eventId === "echo-start-" + index));
  if (!available.length) return;
  const { story, index } = available[Math.floor(draw(58691) * available.length)];
  const next: EchoFollowUp = { type: "echo", story: index, step: 1,
    due: state.week + 24 + Math.floor(draw(58692) * 112),
    origin: { title: story.title, age: life.age, week: state.week } };
  return event("echo-start-" + index, story.title, story.start,
    decide(story.action, story.origin, { ties: 4, well: 3, resolve: () => ({ followUps: [...(state.followUps ?? []), next] }) }),
    decide("Rester dans le public", "Tu restes pour la scène improvisée. Le public a beaucoup d’imagination.", { well: 2 }));
}

export function echoFollowUp({ state, draw }: AdultContext, next: EchoFollowUp, remaining: FollowUp[]) {
  const story = stories[next.story];
  if (!story) return event("echo-archive", next.origin.title, "Ce souvenir refait surface.",
    decide("Refermer le souvenir", "Tu reprends ta semaine.", { resolve: () => ({ followUps: remaining }) }));
  let scene;
  if (next.step === 1) {
    const callback: EchoFollowUp = { ...next, step: 2, due: state.week + 44 + Math.floor(draw(58693) * 170) };
    const followUps = [...remaining, callback];
    scene = event("echo-return-" + next.story, "On se souvient de toi", story.middle,
      decide(story.job, "Cette petite histoire te rapporte une mission payée.", { income: story.amount, ties: 4,
        resolve: () => ({ followUps, taxableIncome: story.amount }) }),
      decide("Remercier et décliner", "Tu déclines. L’histoire a déjà fait le tour du quartier.", { resolve: () => ({ followUps }) }));
  } else {
    scene = event("echo-finale-" + next.story, "L’histoire revient encore", story.end,
      decide(story.embrace, "Tu assumes la légende de quartier. Elle va te survivre.", { well: 6, ties: 5, resolve: () => ({ followUps: remaining }) }),
      decide(story.discreet, "Tu gardes le souvenir et profites du reste de la soirée.", { well: 3, resolve: () => ({ followUps: remaining }) }));
  }
  return { ...scene, memory: next.origin };
}
