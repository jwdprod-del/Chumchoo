import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { needsFor } from "./life-needs";

type Choice = { label: string; next: string };
type Chapter = { art: number; title: string; text: string; choices: Choice[] };
type Mission = {
  id: string; genre: string; title: string; brief: string; goal: string; art: number;
  pay: number; artifact: string; stat: "food" | "sleep" | "energy" | "stress"; points: number;
  chapters: Record<string, Chapter>; success: string; failure: string;
};

function chapter(art: number, title: string, text: string, ...choices: [label: string, next: string][]): Chapter {
  return { art, title, text, choices: choices.map(([label, next]) => ({ label, next })) };
}

export const mysteryMissions: readonly Mission[] = [
  {
    id: "last-platform", genre: "Espionnage", title: "Le quai de minuit", art: 0, pay: 850, artifact: "Montre du dernier quai", stat: "sleep", points: 15,
    brief: "Une horloge en retard, une gare presque vide et deux inconnus qui prétendent t’attendre.",
    goal: "Remettre une lettre à la bonne personne avant le dernier train.",
    chapters: {
      start: chapter(0, "Une minute de retard", "Le contact a écrit « Le train de demain ». Sur le quai, une femme récite les horaires à l’envers. Un homme t’appelle par ton prénom.",
        ["Demander à la femme le nom du premier train de demain", "clock"], ["Écouter l’homme depuis le hall", "hall"]),
      hall: chapter(1, "Un prénom de trop", "L’homme lit sur une fiche les prénoms de tous les voyageurs. La contrôleuse te glisse que personne ne connaît ton rendez-vous, sauf la personne qui a réglé l’horloge.",
        ["Aller près de l’horloge", "clock"], ["Donner la lettre à l’homme", "fail"]),
      clock: chapter(2, "L’heure juste", "La femme répond « Le train de demain n’a pas de quai ». Elle montre une enveloppe identique à la tienne dont le sceau représente une horloge.",
        ["Échanger les deux lettres", "success"], ["Confier la lettre au voyageur qui connaît mon prénom", "fail"]),
    },
    success: "La femme part avec la lettre. Son enveloppe contient ta rémunération et une montre qu’elle règle avec soin comme celles de la gare.",
    failure: "La lettre disparaît dans le dernier train avec la mauvaise personne. Le contact met fin au rendez-vous.",
  },
  {
    id: "flooded-archive", genre: "Détective privé", title: "L’archive sous l’eau", art: 1, pay: 650, artifact: "Carnet étanche", stat: "stress", points: 15,
    brief: "Une archiviste accuse la pluie d’avoir volé un dossier. Elle n’a peut-être qu’à moitié tort.",
    goal: "Retrouver l’original du registre avant la fermeture du bâtiment.",
    chapters: {
      start: chapter(0, "La ligne manquante", "Dans le registre des prêts, la ligne recherchée porte deux initiales et la mention « sorti avant l’averse ».",
        ["Interroger l’archiviste sur les initiales", "desk"], ["Fouiller la salle inondée malgré l’évacuation", "fail"], ["Consulter les dossiers à restituer", "cart"]),
      desk: chapter(1, "Le dossier fantôme", "Les initiales correspondent à la relieuse. Elle a laissé un dossier sec sur le chariot, avec une étiquette à deux dates. L’original porte la date la plus ancienne.",
        ["Examiner le chariot", "cart"], ["Remettre la copie qui est sur le bureau", "fail"]),
      cart: chapter(2, "Deux dates", "Un dossier daté de 1981 porte un cachet original. Celui de 1996 indique « reproduction » à l’encre bleue.",
        ["Prendre le dossier de 1981", "success"], ["Prendre le dossier de 1996", "fail"]),
    },
    success: "L’archiviste reconnaît son registre et paie la mission. Elle t’offre un carnet qui a survécu à trois inondations.",
    failure: "Le bâtiment est fermé sans que tu aies remis l’original. La commande est annulée.",
  },
  {
    id: "greenhouse-dawn", genre: "Apocalypse zombie", title: "La serre de l’aube", art: 2, pay: 1200, artifact: "Bouture de l’aube", stat: "food", points: 25,
    brief: "Dans cette ville déserte, les plantes de la serre ont gardé une étrange habitude : elles s’écartent au lever du jour.",
    goal: "Rapporter une bouture et sortir en vie.",
    chapters: {
      start: chapter(0, "Ça bouge derrière les vitres", "Les morts-vivants encerclent l’entrée vitrée. Dans le cabanon, une lampe verte clignote au rythme de la porte du toit.",
        ["Rejoindre le cabanon", "shed"], ["Traverser l’entrée vitrée", "fail"]),
      shed: chapter(1, "Le jardinier", "Un jardinier s’est réfugié ici. Il sait où pousse la bouture. Il te demande d’attendre l’aube, quand les lianes libèrent l’accès au toit.",
        ["Attendre avec lui et écouter ses consignes", "roof"], ["Cueillir une plante au hasard et partir par le hall", "fail"]),
      roof: chapter(2, "Le premier rayon", "La passerelle est dégagée. Le jardinier te tend un pot sec. Des cris résonnent encore sous les vitres.",
        ["Prendre le pot et partir avec le jardinier par la passerelle", "success"], ["Revenir par le hall pour chercher un deuxième pot", "fail"]),
    },
    success: "Vous vous éloignez par les toits. La bouture est livrée et le jardinier t’en donne un rejet avant de repartir.",
    failure: "Les vitres cèdent. Ton personnage ne survit pas dans la serre.",
  },
  {
    id: "orbit-echo", genre: "Science-fiction", title: "Un écho en orbite", art: 3, pay: 1550, artifact: "Cristal de veille", stat: "energy", points: 30,
    brief: "L’observatoire capte le même message toutes les onze secondes, avec une voix différente à chaque passage.",
    goal: "Identifier le signal utilisable et l’envoyer à l’équipe de secours.",
    chapters: {
      start: chapter(0, "Les voix jumelles", "Une voix demande de suivre le signal bleu. Sur le journal de bord, les couleurs des balises ont été remplacées par une suite de fréquences.",
        ["Lire les entrées du journal", "log"], ["Valider immédiatement le signal bleu", "fail"]),
      log: chapter(1, "Onze secondes", "La vraie balise laisse volontairement un silence à la fin de chaque boucle. L’autre signal comble ce silence avec ton propre prénom.",
        ["Écouter un cycle complet à la console", "console"], ["Suivre la voix qui me reconnaît", "fail"]),
      console: chapter(2, "Le signal discret", "La fréquence basse se tait à la dernière seconde. La fréquence haute répète ton prénom sans arrêt.",
        ["Relayer la fréquence basse", "success"], ["Relayer la fréquence haute", "fail"]),
    },
    success: "L’équipe retrouve l’équipage. À son retour, une technicienne te confie le cristal qui stabilisait la balise.",
    failure: "Le mauvais signal attire le secours vers une zone vide. Le contact interrompt la transmission et clôt le contrat.",
  },
  {
    id: "theater-case", genre: "Enquête policière", title: "Le troisième rappel", art: 4, pay: 950, artifact: "Médaillon des coulisses", stat: "stress", points: 20,
    brief: "Le violon a disparu à la fin du concert. Un seul témoin a vu ce qui est arrivé avant le troisième rappel.",
    goal: "Retrouver l’instrument et remettre des éléments vérifiables à l’inspectrice.",
    chapters: {
      start: chapter(0, "L’étui vide", "Un spectateur accuse le machiniste. La régisseuse, elle, se souvient que l’instrument de secours était prêt dès l’entracte.",
        ["Demander à la régisseuse de préciser", "witness"], ["Accuser le machiniste sans attendre", "fail"], ["Examiner la liste des accessoires", "props"]),
      witness: chapter(1, "Le détail du ruban", "Pour l’identifier, la musicienne a noué un ruban rouge autour de la poignée de son étui. La régisseuse l’a vu passer avec les accessoires à la fin du concert.",
        ["Vérifier la liste des accessoires", "props"], ["Prendre le premier étui venu", "fail"]),
      props: chapter(2, "Les caisses du décor", "Le registre note le rangement de deux étuis. Celui au ruban rouge est coté avec les décors, l’autre est marqué « accessoire vide ».",
        ["Indiquer l’emplacement exact de l’étui rouge à l’inspectrice", "success"], ["Faire chercher l’étui vide", "fail"]),
    },
    success: "La musicienne retrouve son violon. Elle t’offre un médaillon de scène et l’inspectrice valide ta mission.",
    failure: "L’inspectrice clôt l’intervention faute d’élément fiable. Tu ne touches aucune prime.",
  },
  {
    id: "storm-lighthouse", genre: "Sauvetage", title: "Le phare dans la tempête", art: 5, pay: 1800, artifact: "Lanterne du cap", stat: "energy", points: 20,
    brief: "Le phare se rallume à chaque éclair. Au large, une embarcation dévie vers les rochers.",
    goal: "Aider l’équipe de secours à localiser l’embarcation.",
    chapters: {
      start: chapter(0, "Un point sur l’eau", "Depuis la salle du phare, tu vois deux lumières. L’une balaie la mer, l’autre clignote de façon irrégulière.",
        ["Comparer les observations avec la gardienne", "watch"], ["Courir sur la jetée malgré la houle", "fail"]),
      watch: chapter(1, "La bouée et le bateau", "La gardienne reconnaît le feu régulier de la bouée. Elle te demande de suivre la lumière irrégulière et de lui dire devant quel repère elle passe.",
        ["Attendre une éclaircie près de la carte", "map"], ["Indiquer la bouée comme position du bateau", "fail"]),
      map: chapter(2, "Entre deux éclairs", "Le feu irrégulier dépasse le cap, tandis que le feu régulier reste au large. L’équipe attend ta dernière observation avant de partir.",
        ["Signaler le feu irrégulier au niveau du cap", "success"], ["Donner la position du feu immobile", "fail"]),
    },
    success: "L’équipe ramène l’équipage. La gardienne te donne sa petite lanterne de quart en souvenir.",
    failure: "La tempête coupe la liaison. Ton intervention se termine sans prime.",
  },
];

export const mysteryRetryDelay = 60 * 60 * 1000;
export type MysteryProgress = {
  active?: { id: string; chapter: string };
  retryAt?: Record<string, number>;
  completed?: string[];
};

export const missionFor = (id: string | undefined) => mysteryMissions.find(mission => mission.id === id);
export const missionArtifactEffect = (mission: Mission) => {
  const stat = { food: "santé", sleep: "sommeil", energy: "énergie", stress: "stress" }[mission.stat];
  return (mission.stat === "stress" ? "−" : "+") + mission.points + " " + stat;
};

export function canPlayMystery(state: AdultLife) {
  return !state.ended && !state.adventure && !state.investigation && (state.trip?.returns === undefined || state.trip.returns <= state.week)
    && state.justice?.case?.stage !== "custody";
}

export function startMysteryMission(life: Life, state: AdultLife, id: string, now: number): Life {
  const progress = state.mystery;
  if (!canPlayMystery(state) || !missionFor(id) || progress?.active || progress?.completed?.includes(id) || (progress?.retryAt?.[id] ?? 0) > now) return life;
  return { ...life, adult: { ...state, mystery: { ...progress, active: { id, chapter: "start" } } } };
}

export function answerMysteryMission(life: Life, state: AdultLife, index: number, now: number): Life {
  const progress = state.mystery;
  const active = progress?.active;
  const mission = missionFor(active?.id);
  if (!active || !mission || !canPlayMystery(state) || progress?.completed?.includes(active.id)) return life;
  const choice = index === -1 ? { label: "Abandonner la mission", next: "fail" } : mission.chapters[active.chapter]?.choices[index];
  if (!choice) return life;
  const { next } = choice;
  if (next !== "success" && next !== "fail") {
    return { ...life, adult: { ...state, mystery: { ...progress, active: { ...active, chapter: next } } } };
  }
  const won = next === "success";
  const reward = won ? mission.pay : 0;
  const note = won ? mission.success : index === -1 ? "Tu as interrompu la mission." : mission.failure;
  const needs = needsFor(state);
  return {
    ...life, cash: life.cash + reward,
    adult: {
      ...state, debtHandledWeek: state.week,
      needs: won && mission.stat !== "stress" ? { ...needs, [mission.stat]: Math.min(100, needs[mission.stat] + mission.points) } : state.needs,
      stress: won && mission.stat === "stress" ? Math.max(0, state.stress - mission.points) : state.stress,
      spend: won ? [...state.spend, { label: "Mission · " + mission.title, amount: reward }] : state.spend,
      mystery: { ...progress, active: undefined,
        completed: won ? [...(progress?.completed ?? []), mission.id] : progress?.completed,
        retryAt: won ? progress?.retryAt : { ...progress?.retryAt, [mission.id]: now + mysteryRetryDelay },
      },
    },
    journal: [{ week: state.week, age: life.age, eventId: "mystery-" + mission.id, event: mission.title, note, change: reward, choice: choice.label, pivotal: true }, ...life.journal],
  };
}
