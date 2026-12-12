import { decide, event, pay, type AdultContext, type WeeklyChoice } from "./life-weekly-choice";
import type { Discipline } from "./life-training";
import { disciplines, skillLevels } from "./life-training";
import { spendTime, socialState, type Bond } from "./life-social";

type Resource = ["skill", Discipline, number] | ["furniture", ...number[]] | ["bike"];
type Solution = [resource: Resource, label: string, note: string, cost: number, effort: number];

const situations = [
  {
    id: "fridge", title: "Dîner pour six, frigo en grève",
    story: "Ton frigo lâche le dimanche où tu as promis un dîner à six. Les invités arrivent dans deux heures.",
    options: [
      [["skill", "bricolage", 45], "Faire un diagnostic et arranger la panne simple", "Ton bricolage sauve le dîner. Quelqu’un propose d’apporter des glaçons, au cas où.", 9, 8],
      [["furniture", 27], "Préparer un repas avec les provisions du placard", "Ton équipement permet de servir un repas chaud avec ce qu’il te reste.", 0, 7],
      [["skill", "cuisine", 35], "Improviser un menu sans produits frais", "Tu sers un dîner de placard. Les invités réclament la recette.", 0, 6],
    ],
    favor: "Demander un coup de main pour recevoir ailleurs",
    fallback: ["Commander des pizzas", 54, "Les pizzas arrivent. Ton dîner devient une dégustation de croûtes."],
    leave: "Reporter le dîner",
  },
  {
    id: "ride", title: "Le bus a posé un lapin",
    story: "Le dernier bus est annulé. Ton groupe t’attend au départ d’une balade et l’organisateur commence à envoyer des points d’interrogation.",
    options: [
      [["bike"], "Rejoindre le groupe à vélo", "Tu arrives à temps et l’organisateur croit que le vélo faisait partie du programme.", 0, 12],
      [["skill", "sport", 35], "Prendre le chemin à pied", "Tu rejoins la balade à mi-parcours. Tu as déjà fait l’échauffement.", 0, 15],
      [["skill", "logistique", 35], "Organiser un trajet partagé", "Tu trouves une place dans un trajet partagé. Le groupe te nomme responsable des horaires.", 5, 2],
    ],
    favor: "Demander si quelqu’un peut venir te chercher",
    fallback: ["Partager un taxi", 24, "Tu arrives au départ avec quelques minutes de retard."],
    leave: "Renoncer à la balade",
  },
  {
    id: "game-night", title: "Le Wi-Fi a quitté la soirée",
    story: "Tout le monde est arrivé pour une soirée jeux. La connexion coupe, puis la seule personne qui connaît le mot de passe coupe aussi son téléphone.",
    options: [
      [["skill", "reseaux", 35], "Relancer le réseau local", "Tu récupères la partie. Les invités te demandent ensuite d’aider leur imprimante.", 0, 5],
      [["furniture", 20, 21, 22], "Sortir ta console pour jouer en local", "Tu lances une partie sur le canapé. La revanche dure plus longtemps que la panne.", 0, 3],
      [["furniture", 39, 40], "Sortir tes jeux de société", "Le jeu se termine par un débat très sérieux sur la façon de mélanger les cartes.", 0, 2],
    ],
    favor: "Demander à un proche d’apporter un jeu",
    fallback: ["Acheter un jeu de cartes au kiosque", 7, "Les règles changent trois fois, mais chacun gagne au moins une manche."],
    leave: "Raccourcir la soirée",
  },
  {
    id: "stall", title: "La brocante a oublié les tables",
    story: "Le comité t’a réservé une place. Il a oublié le petit détail qui sépare un stand d’un tas de cartons.",
    options: [
      [["furniture", 5], "Apporter ta table pliante", "La table tient toute la journée. On te demande si elle est en vente.", 0, 5],
      [["skill", "menuiserie", 35], "Monter un étal avec les tréteaux de la réserve", "Ton étal improvisé devient le point de rendez-vous de la brocante.", 0, 9],
      [["skill", "vente", 35], "Négocier un demi-stand avec le voisin", "Vous partagez l’espace. Il vend autant de trucs que toi, mais appelle ça une collaboration.", 6, 3],
    ],
    favor: "Demander à un proche de partager son stand",
    fallback: ["Louer une table sur place", 16, "Ton stand ouvre. Le prix de la table absorbe une partie de ta recette."],
    leave: "Remettre la brocante à plus tard",
  },
] satisfies { id: string; title: string; story: string; options: Solution[]; favor: string; fallback: [string, number, string]; leave: string }[];

export function improvisedEvent({ life, state, draw }: AdultContext) {
  if (state.week < 6 || (state.recent.some(id => id.startsWith("improv-")) || draw(58721) >= .085)) return;
  const owned = state.long?.furniture ?? [];
  const levels = skillLevels(life, state);
  const candidates = situations.filter(scene => scene.id !== "fridge" || owned.includes(26));
  const scene = candidates[Math.floor(draw(58723) * candidates.length)];
  const solutions: WeeklyChoice[] = scene.options.flatMap(([resource, label, note, cost, exertion]) => {
    const [kind] = resource;
    const available = kind === "skill" ? (levels[resource[1]] ?? 0) >= resource[2]
      : kind === "furniture" ? resource.slice(1).some(id => typeof id === "number" && owned.includes(id))
      : state.long?.transport?.kind === "bike";
    if (!available) return [];
    const detail = kind === "skill" ? disciplines[resource[1]].label + " · " + (levels[resource[1]] ?? 0) + " points"
      : kind === "furniture" ? "Grâce à ton équipement" : "Grâce à ton vélo";
    return [pay(label, cost, note, { detail, exertion, well: 3 })];
  });
  const social = socialState(state.social);
  const partner = social.partner?.status !== "separated" ? social.partner : undefined;
  const friend = social.friends.find(bond => bond.strength >= 45);
  const contact: Bond | undefined = friend ?? (partner && partner.strength >= 45 ? partner : undefined);
  if (contact) solutions.push(decide(scene.favor, contact.person.name + " te dépanne. À charge de revanche.", {
    detail: "Grâce à ton lien avec " + contact.person.name, ties: 3,
    resolve: () => ({ social: { ...social,
      friends: social.friends.map(bond => bond === contact ? spendTime(bond, state.week, 5) : bond),
      partner: partner === contact ? spendTime(partner, state.week, 5) : social.partner,
    } }),
  }));
  const [label, cost, note] = scene.fallback;
  return event("improv-" + scene.id, scene.title, scene.story,
    ...solutions, pay(label, cost, note, { well: 2 }),
    decide(scene.leave, "Tu préviens tout le monde et gardes ton argent.", { well: -2 }));
}
