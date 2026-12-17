import { ahead, corridorContactRoom, corridorEvidenceRoom, discoveryRoom, doorBetween, gateRoom, mainViews, opposite, type Facing, type Movement } from "./life-exploration-map";
import { corridorEvidence, explorationInterviews } from "./life-exploration-dialogues";

type Pair = readonly [string, string];
type Chapter = {
  id: string;
  title: string;
  rooms: readonly [Pair, Pair, Pair, Pair, Pair, Pair, Pair, Pair, Pair, Pair];
  clue: Pair;
  fixtures: readonly [number, number];
  orderedFixtures?: boolean;
  record: Pair;
  object: { name: string; description: string; fixture: string; success: string };
  tool: { name: string; description: string; fixture: string; success: string };
  witness: { name: string; introduction: string; questions: readonly [Pair, Pair, Pair] };
  lock: string;
  symbols: readonly [string, string, string];
  solution: readonly [number, number, number];
  discovery: string;
};

export const explorations: readonly Chapter[] = [
  {
    id: "archives", title: "Les Archives inondées",
    rooms: [
      ["L’escalier des archives", "L’eau couvre les premières dalles. Une lampe éclaire l’entrée de la galerie."],
      ["La galerie des rayonnages", "Les rayonnages ont été relevés sur des caisses. Des couloirs partent de chaque côté."],
      ["La salle de lecture", "Un registre ouvert a été sauvé de l’eau."],
      ["Le dépôt des dossiers", "Une pièce en laiton repose sur la caisse du haut."],
      ["L’atelier de restauration", "Les outils attendent au sec. Un coffret contient une brosse encore utilisable."],
      ["Le treuil du niveau bas", "Le mécanisme est grippé par la boue. Un axe carré dépasse du bâti."],
      ["Le bureau des archives", "Nadia, l’archiviste, trie les dossiers sauvés de la montée des eaux."],
      ["L’alcôve des reliefs", "Une page séchée est coincée entre deux reliefs."],
      ["La grille aux trois sceaux", "Le boîtier de la grille répond à trois motifs de pierre."],
      ["Le coffret des actes", "Derrière la grille, un coffret contient le sceau des archives."],
    ],
    fixtures: [5, 5],
    clue: ["Le registre", "Dans la marge, trois dessins se suivent : une vague, une clé, un croissant de lune."],
    record: ["La page mise à sécher", "Le boîtier lit de gauche à droite l’ordre du registre. Il attend que le treuil soit débloqué."],
    object: { name: "Manivelle en laiton", description: "Son embout carré correspond à l’axe du treuil.", fixture: "Axe du treuil", success: "La manivelle est en place sur l’axe du treuil." },
    tool: { name: "Brosse de restauration", description: "Ses fibres rigides peuvent retirer la boue des engrenages.", fixture: "Engrenages encrassés", success: "Tu dégages les engrenages. Le treuil peut transmettre son mouvement." },
    witness: { name: "Nadia", introduction: "Les actes les plus anciens sont encore derrière la grille.", questions: [
      ["Que faut-il pour dégager la grille ?", "Le treuil a perdu sa manivelle et ses engrenages sont pleins de boue."],
      ["Où chercher les outils ?", "Le dépôt est à l’est de la galerie. L’atelier est du côté de la salle de lecture."],
      ["Comment lire les reliefs ?", "Regarde l’ordre dans lequel les motifs sont dessinés dans le registre. La page de l’alcôve explique le boîtier."],
    ] },
    lock: "Boîtier des trois sceaux", symbols: ["Lune", "Vague", "Clé"], solution: [1, 2, 0],
    discovery: "Tu remets le sceau des archives à l’abri.",
  },
  {
    id: "gare", title: "La Gare de minuit",
    rooms: [
      ["Le seuil de la gare", "La pluie martèle la verrière. Le dernier train attend derrière la grille."],
      ["Le hall de l’horloge", "Sous l’horloge, trois couloirs mènent aux services de nuit."],
      ["Le tableau des départs", "Une fiche volante dépasse du cadre des horaires."],
      ["Le quai de service", "Une clé plate est accrochée au tableau du personnel."],
      ["La cabine de contrôle", "Une fiche de liaison a été laissée sur la chaise."],
      ["Le bureau des consignes", "Un cadenas protège l’accès au relais des signaux."],
      ["Le bureau d’Inès", "La cheffe de gare relit des horaires annotés."],
      ["Le plan de circulation", "Un plan et un mémo sont punaisés près du second quai."],
      ["La barrière du dernier train", "Le dispositif de signalisation commande l’ouverture du quai."],
      ["Le wagon des bagages", "Un seul bagage porte l’étiquette correspondant à la fiche."],
    ],
    fixtures: [5, 5], orderedFixtures: true,
    clue: ["La fiche des départs", "Le dernier train suit d’abord le quai 4, puis le quai 2 et enfin le quai 7."],
    record: ["Mémo du relais", "Le relais doit être déverrouillé et raccordé pour recevoir les trois numéros."],
    object: { name: "Clé du relais", description: "Une clé plate marquée « Consignes ».", fixture: "Cadenas du relais", success: "Tu ouvres le couvercle du relais avec la clé." },
    tool: { name: "Fiche de liaison", description: "Un connecteur à trois broches pour le relais.", fixture: "Prise du relais", success: "Le connecteur rétablit la liaison avec la barrière." },
    witness: { name: "Inès", introduction: "On a signalé un bagage oublié à bord. Le quai reste verrouillé tant que le relais est coupé.", questions: [
      ["À quoi sert la clé ?", "Elle ouvre le boîtier des consignes. Tu peux ensuite brancher la fiche de liaison."],
      ["Pourquoi trois numéros ?", "Ils retracent l’itinéraire du dernier train. Le tableau des départs est le plus fiable."],
      ["Que contient le wagon ?", "Une valise oubliée. Son étiquette nous permettra de la rendre à sa propriétaire."],
    ] },
    lock: "Clavier des quais", symbols: ["Quai 2", "Quai 7", "Quai 4"], solution: [2, 0, 1],
    discovery: "Tu retrouves la valise et notes le numéro de son étiquette.",
  },
  {
    id: "theatre", title: "Le Violon des coulisses",
    rooms: [
      ["L’entrée des artistes", "L’affiche du soir est encore accrochée. La scène est fermée."],
      ["Le carrefour des coulisses", "Les cintres grincent au-dessus de trois allées étroites."],
      ["Le pupitre de répétition", "Une partition porte des ajouts à l’encre rouge."],
      ["La réserve des accessoires", "Un ruban rouge a été rangé près d’un étui vide."],
      ["L’atelier des décors", "Un petit contrepoids reste sur l’établi, à côté des tissus."],
      ["La commande des cintres", "Le mécanisme du rideau est ouvert. La boucle est accessible sous la poulie."],
      ["La régie de scène", "Léo, le régisseur, compare les repères de scène."],
      ["Le pupitre de régie", "Une note décrit la répétition. Le crochet du contrepoids descend derrière le pupitre."],
      ["Le rideau rouge", "Trois touches musicales verrouillent l’accès à la scène."],
      ["La scène éclairée", "Le violon a été laissé sur le siège du premier rang."],
    ],
    fixtures: [5, 7], orderedFixtures: true,
    clue: ["La partition du violon", "Trois notes sont entourées et numérotées : ① Mi, ② Sol, ③ Do."],
    record: ["Note du régisseur", "Les notes encerclées forment le code. Le ruban fixe la boucle avant la descente du contrepoids."],
    object: { name: "Ruban rouge", description: "Un ruban solide, noué autour de l’étui pendant la répétition.", fixture: "Boucle du rideau", success: "Tu attaches le ruban à la boucle du rideau." },
    tool: { name: "Contrepoids", description: "Une masse munie d’un crochet, adaptée à la poulie.", fixture: "Crochet du contrepoids", success: "Le contrepoids prend sa place et le cordage se tend." },
    witness: { name: "Léo", introduction: "Quelqu’un a fermé le rideau avant de ranger le violon.", questions: [
      ["Qu’est-ce qui tient le rideau ?", "Il faut régler la boucle et remettre le contrepoids sur son crochet."],
      ["Quel passage ouvre les touches ?", "La partition porte les notes dans l’ordre exact. Regarde les annotations rouges."],
      ["As-tu vu le violon ?", "La dernière personne à jouer l’a posé près du premier rang."],
    ] },
    lock: "Clavier musical", symbols: ["Do", "Mi", "Sol"], solution: [1, 2, 0],
    discovery: "Tu retrouves le violon et le places dans son étui.",
  },
  {
    id: "phare", title: "Le Signal du phare",
    rooms: [
      ["Le seuil du phare", "La mer cogne contre les rochers au pied du phare."],
      ["Le couloir circulaire", "Des portes s’ouvrent autour de l’escalier central."],
      ["La table des cartes", "Une carte indique le signal à envoyer au navire au large."],
      ["L’alcôve du matériel", "Une bague de réglage est posée entre des lanternes."],
      ["L’atelier optique", "Une lentille de rechange a été emballée dans de la toile."],
      ["La platine de la lanterne", "La couronne de fixation manque à la base de la lanterne."],
      ["Le poste de veille", "Malo, le gardien, observe les éclairs par le hublot."],
      ["Le palier des signaux", "Une consigne gravée rappelle la différence entre les trois signaux."],
      ["La porte de la lanterne", "Un pupitre à trois touches commande la porte. Juste à côté, le berceau de la lentille est vide."],
      ["La lanterne du phare", "Le faisceau balaie de nouveau la passe entre les rochers."],
    ],
    fixtures: [5, 8],
    clue: ["La carte des signaux", "Le tracé du navire est accompagné de trois marques : Long, Court, Pause."],
    record: ["Consigne de veille", "Une séquence se joue dans l’ordre de la carte. Les deux pièces optiques doivent être en place."],
    object: { name: "Bague de réglage", description: "Une couronne de cuivre rainurée.", fixture: "Support de la couronne", success: "Tu engages la bague sur le support." },
    tool: { name: "Lentille de rechange", description: "Une lentille épaisse, polie et intacte.", fixture: "Berceau de la lentille", success: "La lentille repose dans son berceau." },
    witness: { name: "Malo", introduction: "Le navire ne voit plus notre faisceau. Les pièces détachées sont en bas.", questions: [
      ["Qu’est-ce qui a lâché ?", "La lentille et sa bague se sont déplacées. Il y a des pièces de rechange dans l’atelier et l’alcôve."],
      ["Quel signal faut-il transmettre ?", "La carte indique la route du navire et les marques à exécuter."],
      ["Pourquoi ne peux-tu pas descendre ?", "Je dois suivre le navire au hublot pour vérifier que sa route est sûre."],
    ] },
    lock: "Pupitre des trois signaux", symbols: ["Pause", "Court", "Long"], solution: [2, 1, 0],
    discovery: "Le navire confirme avoir retrouvé le chenal éclairé.",
  },
  {
    id: "serre", title: "La Serre des graines rares",
    rooms: [
      ["Le vestibule de la serre", "Le jardin est fermé mais une lampe brûle près des vitres."],
      ["L’allée des verrières", "Au bout des trois allées, on entend des gouttes tomber dans la citerne."],
      ["La table botanique", "Un herbier décrit trois espèces cultivées sous la verrière."],
      ["La réserve des semences", "Un petit pot de graines attend sur la table de rempotage."],
      ["La remise d’arrosage", "Un raccord démonté est resté sur l’établi."],
      ["Le bac des semis", "Le bac est prêt, mais le robinet ne rejoint plus le tuyau."],
      ["Le jardin des boutures", "Aya, la jardinière, surveille les boutures fragiles."],
      ["L’observatoire des feuilles", "Un dessin scotché à la vitre indique où lire la succession des feuilles."],
      ["La porte du conservatoire", "Trois formes de feuilles actionnent la serrure de verre."],
      ["Le conservatoire des graines", "La fleur rare est intacte et sa fiche figure près du pot."],
    ],
    fixtures: [5, 5], orderedFixtures: true,
    clue: ["Le feuillet de l’herbier", "Les feuilles sont dessinées dans cet ordre : chêne, fougère, tilleul."],
    record: ["Repères des feuilles", "Le bouton chêne est lobé. Le tilleul est en cœur et la fougère a des petites feuilles de chaque côté."],
    object: { name: "Pot de graines", description: "Les semences fragiles doivent être déposées dans la terre du bac.", fixture: "Terre du bac", success: "Tu répartis les graines dans le sillon." },
    tool: { name: "Raccord d’arrosage", description: "Il permet de relier le tuyau au robinet.", fixture: "Robinet du bac", success: "Le raccord remet l’arrosage en service." },
    witness: { name: "Aya", introduction: "L’air se dessèche. On doit remettre les semis en route et vérifier la plante rare.", questions: [
      ["Où sont les graines ?", "Dans la réserve, près de la table de rempotage."],
      ["Comment remettre l’arrosage ?", "La remise contient un raccord compatible avec le robinet du bac."],
      ["Pourquoi trois formes sur la porte ?", "Elles correspondent aux feuilles de l’herbier. L’ordre de lecture est inscrit sur son feuillet."],
    ] },
    lock: "Verrou des feuilles", symbols: ["Tilleul", "Chêne", "Fougère"], solution: [1, 2, 0],
    discovery: "Tu identifies la fleur rare et mets de côté ses graines pour la prochaine saison.",
  },
];

export type ObjectKey = "object" | "tool";
export const objectKeys = ["object", "tool"] as const;
export type PointKey = ObjectKey | "record" | "clue" | "witness" | "lock" | "discover" | "fixture-object" | "fixture-tool" | "door" | "interview-0" | "interview-1" | "corridor-clue";
type ItemLocation = number | "bag" | "used";
export type Exploration = {
  chapter: number; room: number; facing: Facing; items: Record<ObjectKey, ItemLocation>;
  selected?: ObjectKey; notes: { key: string; title: string; text: string }[];
  symbols: number[]; unlocked: boolean; completed: boolean;
  doors?: Record<string, boolean>;
  interviews?: Partial<Record<0 | 1, number>>;
  failure?: string;
};

export function startExploration(chapter = 0, notes: Exploration["notes"] = []): Exploration {
  return { chapter, room: 0, facing: 0, items: { object: 3, tool: 4 }, notes, symbols: [], unlocked: false, completed: false };
}

export function inspectPassage(state: Exploration, facing = state.facing) {
  const room = ahead(state.room, facing);
  const door = doorBetween(state.room, room);
  const locked = Boolean(door?.gate && !state.unlocked);
  const open = !door || !locked && (state.doors?.[door.id] ?? door.gate);
  return { room, door, open, locked };
}

export function toggleDoor(state: Exploration): Exploration {
  const { door, open, locked } = inspectPassage(state);
  if (!door || locked || state.failure) return state;
  return { ...state, doors: { ...state.doors, [door.id]: !open } };
}

export function go(state: Exploration, movement: Movement): Exploration {
  if (state.failure) return state;
  if (movement === "advance" || movement === "reverse") {
    const { room, open } = inspectPassage(state, movement === "reverse" ? opposite(state.facing) : state.facing);
    return room < 0 || !open ? state : { ...state, room };
  }
  const turn = movement === "right" ? 1 : movement === "left" ? 3 : 2;
  return { ...state, facing: ((state.facing + turn) % 4) as Facing };
}

export function authorizedToOpen(state: Exploration) {
  return state.unlocked || explorationInterviews[state.chapter].some((interview, index) => {
    const response = state.interviews?.[index as 0 | 1];
    return response !== undefined && interview.choices[response]?.outcome === "lead";
  });
}

export function interviewChoice(state: Exploration, contact: 0 | 1, response: number): Exploration {
  if (state.failure || state.interviews?.[contact] !== undefined || !pointsFor(state).some(point => point.key === `interview-${contact}`)) return state;
  const person = explorationInterviews[state.chapter][contact];
  const choice = person.choices[response];
  if (!choice) return state;
  const next = rememberExplorationNote(state, "interview-" + contact, person.name + " · " + choice.label, choice.answer);
  const interviews = { ...state.interviews, [contact]: response };
  const lostLeads = explorationInterviews[state.chapter].every((interview, i) => {
    const selected = interviews[i as 0 | 1];
    return selected !== undefined && interview.choices[selected].outcome === "refused";
  });
  const failure = choice.outcome === "failed" ? choice.answer
    : lostLeads && !state.unlocked ? "Les deux contacts se retirent. Le passage reste sous contrôle et l’enquête s’arrête." : undefined;
  return { ...next, interviews, failure };
}

export function retryExploration(state: Exploration) {
  return startExploration(state.chapter, state.notes.filter(note => !note.key.startsWith(state.chapter + "-")));
}

export function chooseItem(state: Exploration, item: ObjectKey): Exploration {
  if (state.items[item] !== "bag") return state;
  return { ...state, selected: state.selected === item ? undefined : item };
}

export function putDown(state: Exploration, item: ObjectKey): Exploration {
  if (state.items[item] !== "bag") return state;
  return { ...state, items: { ...state.items, [item]: state.room }, selected: state.selected === item ? undefined : state.selected };
}

export function pointsFor(state: Exploration): { key: PointKey; label: string }[] {
  if (state.failure) return [];
  const chapter = explorations[state.chapter];
  const points: { key: PointKey; label: string }[] = objectKeys.filter(key => state.items[key] === state.room)
    .map(key => ({ key, label: "Ramasser · " + chapter[key].name }));
  const passage = inspectPassage(state);
  if (passage.door && !passage.locked) points.push({ key: "door", label: passage.open ? "Fermer la porte" : "Ouvrir la porte" });
  if (state.room === 1 && state.facing === 1) points.push({ key: "interview-0", label: "Parler avec " + explorationInterviews[state.chapter][0].name });
  if (state.room === corridorContactRoom && state.facing === 3) points.push({ key: "interview-1", label: "Parler avec " + explorationInterviews[state.chapter][1].name });
  if (state.room === corridorEvidenceRoom && state.facing === 3) points.push({ key: "corridor-clue", label: "Lire · " + corridorEvidence[state.chapter][0] });
  if (state.facing !== mainViews[state.room]) return points;
  if (state.room === 2) points.push({ key: "clue", label: "Lire · " + chapter.clue[0] });
  if (state.room === 7) points.push({ key: "record", label: "Lire · " + chapter.record[0] });
  for (const [index, key] of objectKeys.entries()) {
    if (state.room === chapter.fixtures[index] && state.items[key] !== "used") {
      points.push({ key: `fixture-${key}`, label: chapter[key].fixture });
    }
  }
  if (state.room === 6) points.push({ key: "witness", label: "Parler avec " + chapter.witness.name });
  if (state.room === gateRoom && !state.unlocked) points.push({ key: "lock", label: chapter.lock });
  if (state.room === discoveryRoom && !state.completed) points.push({ key: "discover", label: "Faire la découverte" });
  return points;
}

export function rememberExplorationNote(state: Exploration, key: string, title: string, text: string): Exploration {
  const id = state.chapter + "-" + key;
  return state.notes.some(note => note.key === id) ? state : { ...state, notes: [...state.notes, { key: id, title, text }] };
}

export function pickUp(state: Exploration, item: ObjectKey): Exploration {
  return state.items[item] === state.room ? { ...state, items: { ...state.items, [item]: "bag" } } : state;
}

export function placeItem(state: Exploration, item: ObjectKey): Exploration {
  const chapter = explorations[state.chapter];
  if (state.room !== chapter.fixtures[objectKeys.indexOf(item)] || state.items[item] !== "bag" || state.selected !== item) return state;
  if (item === "tool" && chapter.orderedFixtures && state.items.object !== "used") return state;
  return { ...state, items: { ...state.items, [item]: "used" }, selected: undefined };
}

export function canUseLock(state: Exploration) {
  return state.room === gateRoom && state.facing === 0 && !state.failure && !state.unlocked && authorizedToOpen(state) && objectKeys.every(key => state.items[key] === "used");
}

export function tapSymbol(state: Exploration, symbol: number): Exploration {
  if (!canUseLock(state) || ![0, 1, 2].includes(symbol)) return state;
  const symbols = [...state.symbols, symbol];
  if (symbols.length < 3) return { ...state, symbols };
  const unlocked = explorations[state.chapter].solution.every((value, i) => value === symbols[i]);
  return { ...state, unlocked, symbols: [] };
}

export function discover(state: Exploration): Exploration {
  return state.room === discoveryRoom && state.unlocked && !state.completed ? { ...state, completed: true } : state;
}
