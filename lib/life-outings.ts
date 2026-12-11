import { hobbiesFor, type Person } from "./life-social";

const categories = [
  ["Plein air", 4, "Balade au bord de l’eau|Pique-nique au parc|Cueillette de fruits|Lever de soleil en forêt|Randonnée balisée|Observation des oiseaux|Balade botanique|Marche nocturne guidée|Jardin partagé|Promenade dans les dunes"],
  ["Cuisine", 9, "Soirée crêpes|Dîner à thème|Atelier de sushis|Concours de pizzas maison|Goûter aux pâtisseries|Découverte des épices|Marché gourmand|Atelier pain au levain|Brunch en terrasse|Soirée desserts à partager"],
  ["Musique", 15, "Karaoké|Concert acoustique|Jam session|Festival de jazz|Initiation aux percussions|Soirée vinyles|Récital en plein air|Cours de guitare à deux|Bal folk|Scène ouverte"],
  ["Sport", 14, "Escalade en salle|Badminton|Patinoire|Accrobranche|Bowling|Tennis de table|Cours de danse|Rollers au parc|Kayak en duo|Initiation à l’escrime"],
  ["Jeux", 11, "Escape game|Laser game|Quiz en équipe|Tournoi de cartes|Soirée jeux de plateau|Jeu de piste|Partie de billard|Mini-golf|Chasse au trésor|Compétition de fléchettes"],
  ["Création", 13, "Atelier de céramique|Croquis en plein air|Customisation de vêtements|Atelier de linogravure|Fabrication de carnets|Peinture sur bois|Construction d’un cerf-volant|Atelier de mosaïque|Fabrication de bougies|Atelier de collage"],
  ["Culture", 10, "Expo de sculpture|Visite guidée d’un château|Théâtre d’improvisation|Ciné-débat|Lecture publique|Parcours d’art de rue|Soirée au planétarium|Visite d’un moulin|Jeu de rôles au musée|Rencontre avec un auteur"],
  ["Voyage", 18, "Excursion en train|Brocante dans la ville voisine|Circuit des villages|Visite d’une réserve|Découverte d’un phare|Après-midi au port|Sortie à une ferme|Traversée en bac|Journée dans une ville thermale|Découverte d’un vieux quartier"],
  ["Photo", 7, "Safari photo urbain|Portraits en lumière naturelle|Chasse aux reflets|Atelier photo argentique|Découverte de la macro|Balade photo à l’aube|Mini-reportage au marché|Photos de nuit|Expériences avec les ombres|Tri et tirage de photos"],
  ["Solidarité", 0, "Coup de main à la ressourcerie|Jardinage associatif|Nettoyage d’un sentier|Cuisine pour une fête de quartier|Aide à un atelier vélo|Lecture à la bibliothèque|Collecte de fournitures|Accueil à une fête locale|Animation d’un club de jeux|Montage d’une expo associative"],
] as const;

const physicalOutings = new Set([0, 2, 3, 4, 6, 7, 8, 9, 28, 41, 44, 48, 61, 65, 73, 82, 85, 90, 91, 92, 99]);
export const outings = categories.flatMap(([hobby, price, activities], row) =>
  activities.split("|").map((name, index) => ({ id: row * 10 + index, name, hobby, cost: price ? price + (index % 5) * 5 : 0, exertion: hobby === "Sport" ? 9 : physicalOutings.has(row * 10 + index) ? 5 : 0 })));

export function pickOuting(player: Person, other: Person, seen: number[], roll: number) {
  const personal = hobbiesFor(player.seed);
  const theirs = hobbiesFor(other.seed);
  const remaining = outings.filter(item => !seen.includes(item.id));
  const options = remaining.length ? remaining : outings;
  const shared = options.filter(item => personal.includes(item.hobby) && theirs.includes(item.hobby));
  const pool = shared.length && roll < .5 ? shared : options;
  return { activity: pool[Math.floor((roll * 2917 % 1) * pool.length)], reset: !remaining.length };
}
