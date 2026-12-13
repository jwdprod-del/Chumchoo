import { childhoodPlacement, familyFor } from "./life-family";
import type { Life } from "./life-game";
import { hash } from "./life-social";

const memories = [
  "À 5 ans, ton endroit préféré était le rayon jeunesse de la médiathèque.",
  "À 7 ans, tu dessinais ton futur logement au dos de tes cahiers.",
  "À 8 ans, tu as monté un club secret dont le mot de passe changeait toutes les heures.",
  "À 6 ans, tu avais une collection de cailloux et un inventaire plus sérieux que celui d’un musée.",
  "À 9 ans, une personne du quartier t’a appris à réparer un vélo.",
  "À 10 ans, tu as pris le bus dans le mauvais sens et découvert une autre partie de ta ville.",
  "À 8 ans, une carte du monde punaisée au mur te donnait envie de tout explorer.",
  "À 7 ans, tu as élevé un escargot pendant trois jours avant qu’il ne s’évade.",
  "À 11 ans, tu as tenu des semaines un journal dont chaque titre commençait par « breaking news ».",
  "À 9 ans, tu connaissais tous les horaires du terrain de sport près de chez toi.",
  "À 10 ans, tu as présenté à l’école un exposé sur le métier de tes rêves.",
  "À 6 ans, tu faisais signer une carte à chaque personne qui passait pour les anniversaires.",
  "À 11 ans, tu as réussi à faire pousser des tomates dans un pot récupéré.",
  "À 9 ans, tu as gagné le concours du quartier avec un costume fait de cartons.",
  "À 10 ans, tu as découvert le théâtre à l’école.",
  "À 8 ans, tu as lancé une chasse au trésor avec une carte si précise que tout le monde s’est perdu.",
];
const teenageYears = [
  "À 13 ans, tu as appris à cuisiner deux plats simples. Depuis, tu sais au moins quoi faire d’un paquet de riz.",
  "À 14 ans, tu as découvert les ateliers gratuits du quartier et pris l’habitude d’y passer après les cours.",
  "À 15 ans, tu as pris goût aux projets en équipe en organisant une collecte avec ta classe.",
  "À 16 ans, tu as mis de côté tes premières économies en rendant des services dans le quartier.",
  "À 17 ans, un stage t’a surtout appris ce que tu ne voulais pas faire tous les jours.",
  "À 14 ans, un changement d’école tu as dû te refaire des repères après un changement d’école.",
  "À 15 ans, tu as commencé à tenir tes comptes sur un cahier. Les centimes avaient leur propre colonne.",
  "À 17 ans, tu as appris à lire un bail en aidant quelqu’un de ton entourage à déménager.",
  "À 16 ans, un projet scolaire t’a fait découvrir la satisfaction de finir quelque chose de tes mains.",
  "À 13 ans, tu as réparé ton premier objet, puis entrepris de « réparer » tout ce qui marchait déjà.",
  "À 17 ans, tu as préparé tes premiers entretiens avec une personne qui croyait en toi.",
  "À 15 ans, tu as rejoint le journal de l’école après avoir écrit une chronique sur la cantine.",
  "À 16 ans, tu as tenu un stand à une brocante et compris que le prix affiché était parfois le début de la conversation.",
  "À 14 ans, tu as monté un spectacle dont le décor est tombé juste avant les applaudissements.",
  "À 17 ans, tu as griffonné le plan de ton premier studio, avec une place pour une vraie table.",
  "À 16 ans, tu as passé un été à aider une association et découvert que tu aimais qu’on compte sur toi.",
];
const departures = [
  "Tes horaires de travail commencent bien avant le premier bus depuis ton ancien quartier.",
  "Le logement où tu vivais était provisoire. Sa mise à disposition se termine cette semaine.",
  "Ton ancien logement va subir de gros travaux. Il faut libérer les pièces avant la fin du mois.",
  "Le trajet depuis ton ancien quartier ne colle plus avec les horaires de ton poste.",
  "Ton ancien logement est trop petit pour tes nouveaux horaires et ceux des personnes qui y vivent.",
  "L’hébergement qu’on t’avait trouvé pour finir tes études prend fin avec la remise des diplômes.",
  "Le foyer déménage. Ton emploi est ici et tu as choisi de rester.",
  "Tu commences tôt et finis parfois tard. Après avoir raté plusieurs correspondances pendant tes entretiens, tu as cherché une adresse plus proche.",
  "Le bail de ton ancien logement arrive à son terme. C’est le moment de chercher une adresse à ton nom.",
  "Une chambre te dépannait le temps de trouver ton premier poste. Maintenant que tu l’as signé, la chambre doit être rendue.",
  "Tes horaires irréguliers et les trajets à rallonge te poussent à trouver un studio près du travail.",
  "Il te faut une adresse stable pour commencer à travailler. Le studio est le premier logement disponible qui rentre dans ton budget.",
  "La personne qui sous-louait ta chambre reprend les clés. Ton premier contrat tombe au bon moment.",
  "Le logement de fonction où tu as grandi doit être rendu. Tu gardes ton emploi et tu poses tes cartons plus près du centre.",
  "Un chantier coupe ton trajet habituel pendant des mois. Même en cumulant deux bus, tu ne peux plus arriver à l’heure.",
  "La colocation de fin d’études se disperse. Tu es la seule personne du groupe à commencer à travailler en ville.",
  "En visite pour un premier contrat, tu pensais faire l’aller-retour. Une embauche immédiate t’oblige à chercher une adresse sur place.",
  "Le propriétaire récupère ton ancienne chambre pour loger sa famille. Tu as deux semaines pour trouver un autre toit.",
  "Ta chambre chez l’habitant était réservée aux élèves. Avec ton contrat en poche, tu dois rendre les clés.",
  "Le logement où tu as grandi devient trop cher à partager. Tu calcules qu’un petit loyer près du travail te coûtera moins que les trajets.",
  "L’ancien immeuble est racheté pour devenir un escape game. Le bail se termine avant l’arrivée des cadenas et des fausses toiles d’araignée.",
  "Tu as déjà oublié trois fois les clés de la chambre qu’on te prêtait. Cette semaine, on te demande de les rendre pour de bon : la chambre est réservée à quelqu’un d’autre.",
  "Tu commences ta vie active et l’adresse que tu utilisais jusque-là était celle d’un hébergement saisonnier.",
  "Le logement transitoire qui te dépannait se libère pour quelqu’un d’autre. Ton contrat te donne enfin de quoi prendre le relais.",

];
const fosterHomes = [
  "Une famille d’accueil t’a donné un toit jusqu’à ta majorité. Tu peux toujours appeler pour prendre des nouvelles.",
  "Tu as grandi dans un foyer et gardé ton premier jeu de clés en souvenir, même s’il n’ouvrait plus aucune porte.",
  "Après plusieurs hébergements, tu as trouvé tes repères dans un petit foyer où chacun préparait le dîner à tour de rôle.",
  "Une place en résidence éducative t’a permis de finir ta scolarité près de personnes de confiance.",
  "Une famille d’accueil t’a offert une chambre dans un quartier où tu as vite trouvé ta place à l’école.",
  "Tu as fini ton adolescence dans une résidence accompagnée. On t’y a appris à gérer une liste de courses et un budget.",
];
const homes = {
  modest: "À la maison, on surveillait les dépenses et on faisait souvent durer les objets en les réparant.",
  middle: "Le foyer pouvait payer l’essentiel et mettre de côté pour quelques projets, à condition de les prévoir.",
  affluent: "Le budget familial te donnait de la marge pour essayer des activités et poursuivre tes études.",
  veryAffluent: "Tu as grandi dans un foyer aisé, avec des possibilités que tout le monde n’avait pas.",
};

export function lifeBackstory(life: Life) {
  const opening = life.opening ?? life;
  const family = familyFor({ ...life, ...opening });
  const { parents, siblings, situation } = family.background;
  const draw = (salt: number, length: number) => hash(opening.seed ^ salt) % length;
  const placement = childhoodPlacement(parents);
  const caravan = parents.length === 1 && parents[0].incarcerated && family.means === "modest" && draw(60073, 2) === 0;
  const labels = parents.map(parent => parent.name + " (" + (parent.role === "mother" ? "ta mère" : "ton père") + ", " + parent.occupation + ")");
  const losses = parents.filter(parent => parent.deceased);
  const prisoners = parents.filter(parent => parent.incarcerated && !parent.deceased);
  const household = labels.length ? "Dans ta famille d’origine, il y a " + labels.join(" et ") + "." : "";
  const fratrie = siblings.length ? "Dans ta fratrie, il y a " + siblings.map(child => child.name).join(", ") + "." : "";
  const familyEvents = [
    situation === "divorced" && "Tes parents ont divorcé pendant ton enfance.",
    caravan && "Avant le placement, tu vivais dans une caravane avec ton seul parent.",
    losses.length === 1 && losses[0].name + (losses[0].role === "mother" ? " est morte" : " est mort") + " pendant ton enfance.",
    losses.length > 1 && "Tes deux parents sont morts pendant ton enfance.",
    prisoners.length === 1 && prisoners[0].name + " est en prison à tes 18 ans. Tu ne connais pas encore la date de sortie.",
    prisoners.length > 1 && "Tes deux parents sont encore en prison. Tu ne connais pas leurs dates de sortie.",
    placement && ("Les services sociaux ont organisé ton placement. " + fosterHomes[draw(61147, fosterHomes.length)]),
  ].filter(Boolean);
  return [
    ["Tu t’appelles " + opening.name + ". Ton histoire commence à ta naissance, à " + opening.city + ".", household, fratrie,
      !placement && homes[family.means], ...familyEvents].filter(Boolean).join(" "),
    memories[draw(61091, memories.length)] + " " + teenageYears[draw(62401, teenageYears.length)],
    "À 18 ans, ton premier travail, c’est « " + opening.job + " ». " + (placement
      ? "Avec la fin de cet hébergement, tu cherches ton premier appart pour commencer à travailler."
      : departures[draw(63197, departures.length)]),
  ];
}
