import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

type LocalOffer = [name: string, place: string, price: number, effort: number];

const localOffers: LocalOffer[] = [
  ["une initiation à la céramique", "à l’atelier du quartier", 26, 4],
  ["une projection avec débat", "au cinéma associatif", 12, 0],
  ["une chasse aux indices", "à la médiathèque", 9, 6],
  ["une séance d’escalade", "dans une salle près de chez toi", 24, 12],
  ["un atelier de réparation d’objets", "au local de la recyclerie", 13, 5],
  ["une visite de jardins partagés", "dans le quartier voisin", 8, 6],
  ["une soirée jeux de plateau", "dans un café ludique", 17, 0],
  ["une répétition ouverte", "au théâtre municipal", 19, 0],
  ["une dégustation de desserts", "dans une petite pâtisserie", 16, 0],
  ["une séance de bowling", "au complexe de loisirs", 22, 7],
  ["un vide-dressing nocturne", "dans la halle du marché", 11, 3],
  ["une sortie photo", "sur les quais", 10, 7],
];

const invites = [
  ["Un message dans le groupe", "Quelqu’un dans la conversation de groupe propose", "À ton arrivée, tout le monde est déjà là. Tu passes un bon moment."],
  ["Une place de dernière minute", "Une personne se désiste pour", "Tu prends la place libérée et tu retrouves les inscrits sur place."],
  ["Une idée pour le week-end", "En rentrant, tu vois une affiche qui annonce", "Tu fais une vraie coupure avec la routine de la semaine."],
  ["À deux, c’est moins cher", "Une connaissance t’envoie une offre pour", "Vous profitez de l’offre et passez un moment ensemble."],
  ["Une idée autour d’un café", "En discutant avec une connaissance, vous tombez sur une annonce pour", "Vous trouvez de quoi raconter au prochain café."],
] as const;

export function localOuting({ life, draw }: AdultContext) {
  const recent = new Set(life.journal.slice(0, 24).flatMap(entry => entry.eventId?.startsWith("local-outing-")
    ? [entry.eventId.split(":")[0]] : []));
  const options = localOffers.map((offer, index) => ({ offer, id: "local-outing-" + index })).filter(item => !recent.has(item.id));
  const pool = options.length ? options : localOffers.map((offer, index) => ({ offer, id: "local-outing-" + index }));
  const { offer: [name, place, price, exertion], id } = pool[Math.floor(draw(58443) * pool.length)];
  const variant = Math.floor(draw(58444) * invites.length);
  const [title, intro, note] = invites[variant];
  const cost = Math.round(price * (variant === 3 ? .75 : 1));
  return event(id + ":" + variant, title, intro + " " + name + " " + place + ". La place est disponible cette semaine.",
    pay("Réserver · " + name, cost, note, { well: 6, ties: 3, exertion, expense: "Sortie locale · " + name }),
    decide("Garder du temps pour moi", "Tu passes ton tour et gardes ta soirée libre.", { well: 2 }));
}
