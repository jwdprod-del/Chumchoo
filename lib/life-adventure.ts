import { decide, event, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";

type Chapter = [place: string, scene: string, discovery: string];
type World = {
  title: string; character: string; arrival: string; haven: string; relic: string; chapters: Chapter[];
};
const worlds: World[] = [
  { title: "Après la grande vague", character: "Nour, une guide de montagne", arrival: "Une vague gagne la ville et coupe la route vers ton quartier. Quand le bruit retombe, les rues familières ont disparu sous l’eau.", haven: "le village des hauteurs", relic: "une carte des chemins de crête", chapters: [
    ["Le belvédère", "Des habitants déplient des draps pour signaler leur présence.", "Un repère rouge relie les collines encore accessibles."],
    ["La gare haute", "L’horloge tourne encore au-dessus d’une voie ensevelie.", "Un registre indique où les employés ont déplacé l’abri."],
    ["La bibliothèque des quais", "Des livres gonflés d’eau bloquent une porte de service.", "Une carte d’avant les travaux révèle un ancien chemin."],
    ["Le parking suspendu", "Quelqu’un échange des provisions contre du matériel utile.", "Une affiche indique quel étage reste accessible."],
    ["Le jardin des toits", "Des voisins se passent des paniers d’un toit à l’autre.", "Un carnet mentionne où se regroupent les familles."],
    ["Le village de craie", "La place a été transformée en infirmerie de fortune.", "Un message montre de quel côté attend l’équipe de secours."],
    ["Le relais du col", "L’ancien phare des randonneurs sert de repère pour les équipes.", "Un signal lumineux répond depuis les hauteurs."],
    ["Le chemin des crêtes", "Les derniers habitants attendent près d’une barrière emportée.", "Des marques de peinture dessinent un détour vers le refuge."],
  ] },
  { title: "Le quartier des pas perdus", character: "Sacha, spécialiste des plans de métro", arrival: "Dans toute la ville, des silhouettes sans mémoire répètent les mêmes trajets. La dernière navette quitte ta rue à vide.", haven: "la gare des survivants", relic: "un plan du métro condamné", chapters: [
    ["Le ciné-club", "L’écran continue à diffuser le même générique et une silhouette attend devant la caisse.", "Le projectionniste a noté les heures où les rues se vident."],
    ["Le dépôt des trams", "Des équipes de nuit avaient laissé les véhicules numérotés à la craie.", "Un tableau distingue les voies encore reliées à la gare."],
    ["La boulangerie muette", "Le four sonne encore. Quelqu’un répond en frappant trois fois.", "Un livreur a glissé un message dans le cahier de commandes."],
    ["Les halles", "Un marchand a rouvert entre deux rangées de rideaux fermés.", "Son étal porte le symbole du groupe qui garde la gare."],
    ["Les jardins ouvriers", "Une clôture délimite un potager où les mêmes pas repassent chaque soir.", "Un panneau signale l’ancien passage utilisé par les jardiniers."],
    ["Le studio radio", "Une voix énumère des rues sur une fréquence oubliée.", "Les rues annoncées dessinent en réalité un itinéraire."],
    ["Le pont des vélos", "Des lumières bougent au-delà du tablier et tu ignores qui les tient.", "Les lampes répondent selon le code de la gare."],
    ["La ville sous la ville", "Le métro paraît vide mais on entend un billet se froisser au bout du couloir.", "Le conducteur a laissé le numéro de la rame en service."],
  ] },
  { title: "Le ciel silencieux", character: "Inès, une ancienne présentatrice radio", arrival: "Une guerre nucléaire a interrompu les réseaux. Plusieurs semaines ont passé depuis la première alerte. Il reste quelques messages qui indiquent où la vie reprend.", haven: "l’enclave de la vallée", relic: "un récepteur communautaire", chapters: [
    ["L’école sans cloche", "Les familles utilisent les salles de classe comme lieu de rendez-vous.", "Un cahier de présence indique quand le prochain groupe repart."],
    ["Le studio de fortune", "Des opérateurs relaient les nouvelles venues des communes voisines.", "Un enregistrement donne le nom de la vallée où l’accueil s’organise."],
    ["La salle des fêtes", "Quelqu’un a accroché les listes des personnes retrouvées.", "Une note permet d’éviter une route que les autorités ont fermée."],
    ["Le marché couvert", "Un commerçant convertit sa réserve en dépôt de troc.", "Il reconnaît l’emblème dessiné sur les messages de la vallée."],
    ["Le vieux cinéma", "Des habitants projettent des films pour garder le moral.", "Le programme mentionne le groupe qui viendra pour les derniers spectateurs."],
    ["L’atelier des cordes", "Une équipe retape des instruments sauvés de la salle de concert.", "Dans l’étui d’un violoncelle, un billet donne une adresse de regroupement."],
    ["La ferme à l’horloge", "La nourriture du soir dépend de ce qui arrive par le chemin communal.", "La dernière page d’un registre indique l’heure du départ collectif."],
    ["La station de la vallée", "Deux groupes attendent des nouvelles sur le même quai.", "Le conducteur a laissé un signal convenu pour rassembler les voyageurs."],
  ] },
  { title: "Passager sans billet", character: "Pli, un interprète qui parle avec les coudes", arrival: "Sans comprendre comment, tu te réveilles à bord d’un vaisseau. Une voix annonce que les Terriens seront débarqués dans un secteur inconnu.", haven: "une navette en direction de la Terre", relic: "un traducteur de bord", chapters: [
    ["Le dortoir des invités", "Une borne répète une phrase qui ressemble à des excuses.", "Un passager a griffonné la différence entre « invité » et « cargaison »."],
    ["La serre sans gravité", "Des plantes poussent à l’intérieur de bulles qui suivent les visiteurs.", "Les racines se replient au passage des navettes."],
    ["Les archives en apesanteur", "Un gardien classe les planètes selon le goût de leur pluie.", "La Terre figure sous le nom de la Dernière Flotte Bleue."],
    ["Le marché orbital", "Un commerçant pourrait échanger du matériel contre un objet terrestre.", "Quelqu’un cherche le jouet que tu as vu dans le dortoir."],
    ["La salle des doubles", "Des copies de passagers s’entraînent à saluer comme toi.", "Ton double te désigne un sas qui n’apparaît sur aucun panneau."],
    ["Le planétarium", "Les étoiles s’éteignent à mesure que le vaisseau change de route.", "Une trajectoire s’arrête au voisinage d’une orbite familière."],
    ["La passerelle des interprètes", "L’équipage se dispute sur le sens du mot « retour ».", "Une traduction antique l’associe à un petit vaisseau pilote."],
    ["Le quai de départ", "Plusieurs navettes allument leurs feux. Une seule repart vers la Terre.", "Le nom exact de la Terre apparaît enfin sur une plaque."],
  ] },
  { title: "L’autre côté du mardi", character: "Malo, une personne que les miroirs ignorent", arrival: "Tu ouvres ta porte sur une ville où personne ne se souvient du lundi. Puis le reflet de ta rue disparaît.", haven: "une rue de ton monde d’origine", relic: "un miroir de poche à deux reflets", chapters: [
    ["La poste des jours fériés", "Des enveloppes portent des dates qui n’existent pas dans ton monde.", "Un facteur a trié une lettre qui porte ton écriture."],
    ["L’immeuble sans rez-de-chaussée", "Les habitants descendent vers des étages dont le numéro augmente.", "Une cage d’escalier porte un nom de rue de chez toi."],
    ["Le square de ton enfance", "Un jeu familier est installé à l’emplacement d’une fontaine inconnue.", "Deux bancs projettent une ombre de ton monde."],
    ["L’étal des choses perdues", "Un marchand expose les chaussettes échappées des machines à laver.", "Il a retrouvé une clef qui ouvre une porte de chez toi."],
    ["Le musée des doubles", "Des tableaux changent de contenu quand tu fermes les yeux.", "Un cadre montre un objet que tu pensais avoir perdu."],
    ["La gare des mardis", "Les trains partent à une heure que les horloges refusent d’afficher.", "Un vieux billet indique le seul départ qui mène vers l’extérieur."],
    ["L’imprimerie des ancêtres", "Les livres imprimés racontent ce qui aurait pu t’arriver.", "Un chapitre blanc est réservé au jour de ton retour."],
    ["Le carrefour des reflets", "Toutes les vitrines montrent un autre décor. L’une rend le tien.", "Les derniers détails que tu as relevés correspondent à une seule vitrine."],
  ] },
];

type Conditions = { label: string; situation: string; effort: number; supplies: number };
const conditions: Conditions[] = [
  { label: "Une halte ouverte", situation: "Un abri vient d’ouvrir et ses occupants offrent de quoi souffler.", effort: 5, supplies: 2 },
  { label: "Le message brouillé", situation: "Un signal intermittent laisse deviner la présence d’un groupe.", effort: 10, supplies: 0 },
  { label: "Un passage encombré", situation: "Des obstacles séparent deux accès. Le détour prend du temps.", effort: 17, supplies: 1 },
  { label: "Deux groupes en désaccord", situation: "Deux groupes se disputent les dernières réserves du lieu.", effort: 13, supplies: 3 },
  { label: "La cache intacte", situation: "Un signe presque effacé marque l’entrée d’une réserve fermée.", effort: 12, supplies: 4 },
];

export type Adventure = {
  world: number; chapter: number; vitality: number; supplies: number; items: string[]; clues: string[]; allies: number;
};

export function adventureName(adventure: Adventure) { return worlds[adventure.world].title; }
export function adventureLength(adventure: Adventure) { return worlds[adventure.world].chapters.length; }

function chapterEvent({ draw }: AdultContext, arc: Adventure) {
  const world = worlds[arc.world];
  const [place, scene, discovery] = world.chapters[arc.chapter];
  const variant = Math.floor(draw(96301) * conditions.length);
  const condition = conditions[variant];
  const id = "adventure-" + arc.world + "-" + arc.chapter + "-" + variant;
  const finalChapter = arc.chapter === world.chapters.length - 1;
  const advance = (label: string, note: string, changes: Partial<Adventure>, karma?: number) => decide(label, note, { karma,
    resolve: () => {
      const survival = { ...arc, ...changes, chapter: arc.chapter + 1 };
      const vitality = Math.min(100, Math.max(0, survival.vitality));
      const supplies = Math.min(12, Math.max(0, survival.supplies));
      const status = { ...survival, vitality, supplies };
      if (vitality === 0) return { adventure: status, ended: "adventure" as const, ending: "À " + place + ", tes forces s’épuisent. Ton aventure s’arrête ici", note };
      if (finalChapter) {
        const escaped = status.clues.length + status.allies >= 4 || status.items.includes(world.relic) && vitality >= 30;
        return { adventure: status, ended: "adventure" as const,
          ending: escaped ? "Tu as survécu et atteint " + world.haven + ". Tu commences une nouvelle vie"
            : "Le dernier passage se ferme. Tu survis encore quelque temps, sans parvenir à atteindre " + world.haven,
          note: note + (escaped ? " Tu atteins ton refuge." : " Tu rates le dernier passage.") };
      }
      return { adventure: status, note };
    },
  });
  const travelling = arc.vitality - condition.effort - (arc.supplies === 0 ? 6 : 0);
  const cache = variant === 4 ? "Fouiller la cache et prendre ce qui peut servir" : "Explorer les environs et chercher des indices";
  const explore = advance(cache, "Tu découvres un indice. " + discovery, { vitality: travelling - 4,
    supplies: arc.supplies - 1 + condition.supplies, clues: [...arc.clues, discovery],
    items: variant === 4 && !arc.items.includes(world.relic) ? [...arc.items, world.relic] : arc.items });
  const rest = advance(arc.supplies > 0 ? "Faire une pause et utiliser une provision" : "Continuer par le chemin le plus abrité",
    arc.supplies > 0 ? "Tu récupères pendant la halte et tu reprends la route." : "Tu t’économises, mais le détour te coûte des forces.",
    { supplies: arc.supplies - 1, vitality: arc.supplies > 0 ? arc.vitality + (variant === 0 ? 24 : 15) : travelling + 5 });
  const barter = arc.chapter === 3 || variant === 3;
  const carrying = arc.items.find(item => item !== world.relic);
  const trade = barter && carrying ? advance("Troquer " + carrying + " contre du matériel", "Tu négocies du matériel et de quoi manger. " + discovery, {
    vitality: travelling + 6, supplies: arc.supplies + 3, allies: arc.allies + 1, clues: [...arc.clues, discovery],
    items: [...arc.items.filter(item => item !== carrying), ...(arc.items.includes(world.relic) ? [] : [world.relic])],
  }) : advance("Rejoindre " + world.character.split(",")[0] + " et aider le groupe", world.character + ", te guide jusqu’au prochain lieu.", {
    vitality: travelling + 3, supplies: arc.supplies + (variant === 1 ? 0 : 1), allies: arc.allies + 1,
  }, 4);
  return event(id, place + " · " + condition.label, scene + " " + condition.situation, explore, rest, trade);
}

export function adventureEvent(context: AdultContext): WeeklyEvent | undefined {
  const { life, state, draw } = context;
  if (state.adventure) return chapterEvent(context, state.adventure);
  // One fixed deadline per eligible life. Events that legitimately take priority can defer it.
  const roll = Math.imul(life.seed ^ (life.seed >>> 16), 0x45d9f3b) >>> 0;
  if (state.week < 20 + roll % 250 || (roll >>> 16) % 100 >= 24) return;
  const arc: Adventure = { world: Math.floor(draw(96302) * worlds.length), chapter: 0, vitality: 85, supplies: 3, items: [], clues: [], allies: 0 };
  const world = worlds[arc.world];
  const firstStep = (label: string, note: string, changes: Partial<Adventure>) => decide(label, note, {
    resolve: () => ({ adventure: { ...arc, ...changes } }),
  });
  return event("adventure-start", world.title, world.arrival,
    firstStep("Partir avec les premières réserves", "Tu prépares un sac, puis tu pars chercher un endroit où te mettre à l’abri.", { supplies: 5, items: ["une lampe de poche"] }),
    firstStep("Suivre une personne qui connaît les lieux", world.character + ", te propose de faire route ensemble.", { allies: 1, items: ["une couverture"] }),
    firstStep("Observer avant de me mettre en route", "Tu prends le temps de repérer une direction et de noter ton premier indice.", { vitality: 95, clues: [world.arrival] }));
}
