import { characterConsequence, characterScene } from "./life-character-development";
import { nightShift } from "./life-side-jobs";
import { localOuting } from "./life-everyday-variants";
import { workEvent } from "./life-work-performance";
import { weeksPerYear } from "./life-calendar";
import { hash } from "./life-social";
import { outingReminder, plannedOutingEvent } from "./life-planned-outing";
import { expenseIncident } from "./life-expense-incidents";
import { echoOpening } from "./life-echoes";
import { npcProjectOpening } from "./life-npc-projects";
import { improvisedEvent } from "./life-improvised";
import { menuTiers } from "./life-menu-catalog";
import { stressEvent } from "./life-stress";
import { furnitureAfterPurchase, furnitureCatalog, furnitureCredit, shoppingItems, shoppingLevel } from "./life-furniture";
import { conversationEvent } from "./life-conversations";
import { commuteEvent } from "./life-commute";
import { sharedRental } from "./life-housing";
import { adventureEvent } from "./life-adventure";
import { investigationEvent } from "./life-investigations";
import { gossipEvent, relationshipDrama } from "./life-gossip";
import { mailEvent } from "./life-mail";
import { courtshipEvent } from "./life-courtship";
import { contactLetter } from "./life-contact-letters";
import { habitScene } from "./life-habits";
import { lotteryOffer, lotteryResult } from "./life-lottery";
import { approachEvent, unexpectedChildEvent } from "./life-approaches";
import { karmaEvent } from "./life-karma";
import { envelopeEvent } from "./life-found-property";
import { budgetSurprise } from "./life-budget-surprises";
import { earlyLifeEnding, storyFollowUp } from "./life-stories";
import { careerReply, searchJobs } from "./life-career";
import { longState, retirementAge } from "./life-long";
import { childArrival, longEvent } from "./life-long-events";
import { inCustody, justiceEvent, repeatRiskyInvitation } from "./life-justice";
import { luckEvent } from "./life-luck";
import { holidayEvent, holidays } from "./life-holidays";
import { familySupportEvent } from "./life-support";
import { licenseResult } from "./life-vehicles";
import { socialStory } from "./life-social-stories";
import { birthdayEvent, relativeEvent } from "./life-relatives";
import { drivingEvent } from "./life-driving";
import { rentalTaxEvent } from "./life-rentals";
import type { AdultLife, Pet } from "./life-adult";
import { fantasyPets, isFantasyPet, ordinaryPetKinds, petCatalog, petFarewellCost } from "./life-pets";
import { fantasyPetGift } from "./life-fantasy-pets";
import { decide, event, pay, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";
import { relationshipOpportunity, socialEvent } from "./life-social-events";

const everydayDecisions = [
  ["park", "Le jardin en partage", "Le jardin du quartier manque de bénévoles samedi. Ton après-midi est déjà libre.", "Donner un coup de main une heure", "Tu apprends à semer et tu fais connaissance avec une voisine.", "Garder cet après-midi pour souffler", "Tu récupères un peu d’énergie."],
  ["noise", "Du bruit dans l’escalier", "Des cartons encombrent le palier. On ne sait pas à qui ils appartiennent.", "Demander calmement au voisinage", "Vous trouvez la bonne personne et dégagez le passage.", "Laisser un mot dans le hall", "Tu signales le souci en évitant d’accuser quiconque."],
  ["exam", "Réviser ensemble", "Une personne de ton entourage prépare un examen et cherche quelqu’un pour l’interroger.", "Préparer quelques questions", "Vous repérez les points à retravailler. Tu découvres aussi une nouvelle méthode de révision.", "Proposer de relire une seule fiche", "Tu aides sans bousculer ton programme."],
  ["photo", "La photo du groupe", "Un ami veut publier une photo prise sans prévenir. Une personne dessus n’a pas donné son accord.", "Demander l’accord de tout le monde", "Le groupe choisit ensemble la photo qu’il veut partager.", "Proposer une autre photo", "Vous trouvez un souvenir à publier sans exposer la personne."],
  ["password", "Une pause sans écran", "En fin de journée, les notifications s’accumulent au moment où tu voulais te reposer.", "Couper les notifications jusqu’à demain", "Tu retrouves un moment au calme.", "Répondre d’abord aux deux messages urgents", "Tu limites les réponses et le reste attend demain."],
  ["stairs", "Le meuble dans la cage d’escalier", "Une personne qui emménage essaie de faire passer une commode dans un virage étroit.", "L’aider à mesurer le passage", "Vous trouvez le bon angle avant de déplacer le meuble.", "Tenir la porte et appeler du renfort", "Deux voisins se relaient pour donner un coup de main."],
  ["library", "Un livre que tu n’aurais jamais choisi", "La médiathèque propose un échange de recommandations entre personnes qui lisent des choses différentes.", "Échanger une recommandation", "Tu repars avec une idée de lecture et un nouveau contact.", "Écouter les autres pour te faire une idée", "Tu notes un titre pour plus tard."],
  ["club", "Une place dans une équipe", "Un club cherche quelqu’un pour compléter son équipe à la prochaine séance d’essai gratuite.", "Essayer avec eux", "L’équipe t’explique ses habitudes et tu te découvres une nouvelle activité.", "Venir regarder une séance", "Tu observes l’ambiance avant de te décider."],
  ["party", "Deux invitations le même jour", "Deux proches t’invitent le même jour. Les horaires se chevauchent.", "Expliquer le conflit et proposer un autre moment", "Vous trouvez un deuxième créneau qui convient à tout le monde.", "Passer une courte visite aux deux", "Tu vois tout le monde, avec moins de temps pour discuter."],
  ["weather", "Une balade sous la pluie", "Le temps change à la dernière minute, pendant que ton groupe s’apprête à partir marcher.", "Chercher un endroit couvert accessible à tous", "Le groupe trouve une solution et maintient son rendez-vous.", "Reporter la balade et prendre un moment pour toi", "La sortie attendra le retour du soleil."],
  ["team", "Un désaccord chez les bénévoles", "Deux personnes veulent organiser la fête de quartier à des heures différentes.", "Faire expliquer les contraintes de chacun", "Le groupe trouve un horaire qui tient compte des deux avis.", "Prendre une petite tâche à part", "Tu contribues pendant que la discussion se poursuit."],
  ["skill", "Une heure pour apprendre", "Un proche propose de t’apprendre quelque chose qu’il pratique depuis des années.", "Lui demander de te montrer une technique", "Tu essaies avec ses conseils et gagnes en confiance.", "Échanger une astuce chacun", "Vous repartez tous les deux avec une idée à essayer."],
] as const;

const decisions = everydayDecisions.map(([id, title, story, first, firstNote, second, secondNote], index) =>
  event("daily-choice-" + id, title, story,
    decide(first, firstNote, { ties: 2 + index % 4, skills: index % 3, exertion: index % 3 }),
    decide(second, secondNote, { well: 3, stress: -2 })));

const pass = decide("Garder mon argent", "Tu reportes la dépense et gardes de la marge pour la fin du mois.");
type Desire = [id: string, title: string, story: string, item: string, cost: number, cheaper: string, alternative: number];
const desires: Desire[] = [
  ["cake", "Une envie de gâteau", "La pâtisserie du quartier vient de sortir ton gâteau préféré.", "Acheter une part de gâteau", 6, "Préparer un gâteau maison", 3],
  ["sweets", "Des bonbons à la caisse", "Avant de régler les courses, tu repères un grand sachet de bonbons.", "Prendre le grand sachet", 7, "Choisir un petit paquet", 2],
  ["cinema", "Une séance de cinéma", "{companion} propose un film avec une boisson et du pop-corn.", "Prendre la séance et le menu", 23, "Choisir une séance à tarif réduit", 8],
  ["friends", "Une soirée entre amis", "{companion} invite la bande à sortir dîner et écouter un concert.", "Dîner dehors et aller au concert", 58, "Manger à la maison puis les rejoindre", 16],
  ["coffee", "Le café de la semaine", "Sur le trajet du travail, tu as pris l’habitude de t’arrêter devant un café.", "Prendre un café dehors toute la semaine", 19, "Préparer un thermos et prendre un café dehors", 4],
  ["delivery", "Plus envie de cuisiner", "Tu rentres tard et une appli te propose de livrer ton repas.", "Commander à manger", 27, "Préparer un repas rapide", 5],
  ["sneakers", "Les baskets en vitrine", "Une paire que tu regardes depuis longtemps est affichée en promotion.", "Acheter les baskets neuves", 72, "Chercher une paire d’occasion", 38],
  ["phone", "Un téléphone plus récent", "Ton téléphone fonctionne encore, mais la nouvelle gamme te tente.", "Prendre un téléphone reconditionné", 85, "Remplacer la batterie de l’ancien", 35],
  ["dinner", "Un anniversaire ce week-end", "Il faut trouver un cadeau pour l’anniversaire de {companion}.", "Acheter un cadeau et une bouteille sans alcool", 46, "Préparer un cadeau à plusieurs", 12],
  ["subscription", "Une nouvelle série", "La plateforme qui diffuse la série du moment propose une offre ce mois-ci.", "Payer un mois de service", 14, "Emprunter un coffret à la médiathèque", 0],
  ["sports", "Une sortie sportive", "Le groupe réserve une activité samedi.", "Choisir la formule avec repas", 49, "Prendre l’activité seule", 18],
  ["game", "Un jeu vient de sortir", "Tes amis commencent tous un nouveau jeu cette semaine.", "Acheter le jeu neuf", 65, "Attendre et essayer une démo", 0],
  ["plants", "Des plantes pour la maison", "Tu aimerais rendre ton logement plus agréable.", "Acheter trois grandes plantes", 45, "Échanger des boutures et acheter un pot", 8],
  ["hair", "Une nouvelle coupe", "Une occasion approche et tu veux changer de coupe.", "Prendre un rendez-vous en salon", 43, "Choisir le tarif d’une école de coiffure", 12],
  ["lunch", "Déjeuner avec les collègues", "Tes collègues proposent de manger dehors trois midis.", "Les accompagner trois fois", 51, "Apporter ton repas et les rejoindre une fois", 16],
  ["clothing", "Un mariage à préparer", "Tu as besoin d’une tenue pour le mariage d’un proche.", "Trouver une tenue d’occasion", 65, "Emprunter une tenue et payer le pressing", 18],
  ["weekend", "Une journée hors de la ville", "Le soleil revient et tes amis proposent de prendre la route pour la journée.", "Faire l’aller-retour et manger dehors", 65, "Partager le transport et emporter le repas", 22],
  ["gifts", "Un cadeau spontané", "Tu as envie de faire plaisir à un proche avec un cadeau imprévu.", "Acheter le cadeau en boutique", 35, "Préparer un petit cadeau toi-même", 8],
];

const meals = new Set(["delivery", "lunch", "friends", "weekend"]);

const everyday = desires.map(([id, title, story, item, cost, cheaper, alternative], index) =>
  ({ ...event(id, title, story, pay(item, cost, "Tu t’offres ce plaisir et le montant apparaît dans ton bilan.", { well: 3 + index % 4, healthPoints: id === "sweets" ? menuTiers.junk.health : undefined, exertion: id === "sports" ? 8 : undefined, care: meals.has(id) ? "eat" : undefined }),
    pay(cheaper, alternative, "Tu profites de l’occasion avec une dépense plus faible.", { well: 3, skills: 1, healthPoints: id === "sweets" ? menuTiers.junk.health : undefined, exertion: id === "sports" ? 8 : undefined, care: meals.has(id) ? "eat" : undefined }), pass), autoChoice: 2 }));

const routine: WeeklyEvent = {
  ...event("routine", "Une semaine tranquille", "Tu suis ton rythme habituel. Aucun achat imprévu ne s’impose cette semaine.",
    decide("Continuer ma routine", "La semaine passe sans achat supplémentaire."),
    decide("Prendre du temps pour me reposer", "Tu dors davantage. Ton énergie remonte à 100.", { well: 3, care: "rest" })),
  autoChoice: 0,
};

const incidents: WeeklyEvent[] = [
  event("burger-break", "Un burger après une longue journée", "Une odeur de frites te donne envie de changer le menu prévu.",
    pay("Prendre un burger et des frites", 11.5, "L’achat s’ajoute à tes dépenses du mois.", { expense: "Repas hors planning · burger", well: 3, healthPoints: menuTiers.junk.health }),
    decide("Manger ce que j’ai prévu", "Tu gardes ton planning et ton budget.")),
  event("tablet", "Un ancien appareil au placard", "Un appareil dont tu ne te sers plus intéresse quelqu’un.",
    decide("Revendre l’appareil", "Tu fais de la place et récupères de l’argent.", { income: 75, expense: "Revente d’un appareil" }),
    decide("Donner l’appareil à un proche", "Ton ancien appareil rend service à un proche.", { ties: 5, karma: 5 })),
  event("help", "Un service rémunéré", "Un voisin cherche de l’aide pour vider une pièce.",
    decide("Accepter de donner un coup de main", "Le voisin te rémunère pour cette aide.", { exertion: 7, karma: 3, income: 45, well: -2, expense: "Service ponctuel" }),
    decide("Garder du temps pour me reposer", "Tu gardes du temps pour dormir et souffler.", { well: 5, care: "rest" })),
  event("discount", "Faire les courses autrement", "Tu peux cuisiner avec des amis et répartir le coût du repas.",
    pay("Partager les ingrédients", 10, "Vous partagez le repas et la dépense.", { ties: 5, care: "eat" }),
    decide("Utiliser ce que j’ai déjà", "Tu cuisines avec tes provisions.", { skills: 3, care: "eat" })),
  event("neighbor", "Un voisin a besoin d’aide", "Une personne de ton immeuble déménage ce week-end.",
    decide("Proposer un coup de main", "Tu renforces ton lien avec le voisinage.", { exertion: 8, ties: 7, karma: 5 }),
    decide("Garder du temps pour moi", "Tu laisses le voisin se débrouiller et prends le temps de récupérer.", { well: 4, karma: -2 })),
  event("extra-change", "Un billet de trop",
    "En te rendant la monnaie, le caissier te donne 20 € de trop. Derrière toi, la file s’allonge.",
    decide("Signaler l’erreur", "Le caissier reprend le billet et te remercie. Il évite un trou dans sa caisse.", { karma: 5 }),
    decide("Garder les 20 €", "Tu gardes le billet. Le caissier devra expliquer l’écart en fin de journée.",
      { income: 20, karma: -5, stress: 3, expense: "Monnaie gardée" })),
  event("quiet", "Une soirée calme", "Ta semaine a été chargée et tu n’as rien de prévu ce soir.",
    decide("Me reposer à la maison", "Tu récupères sans engager de dépense.", { well: 6, care: "rest" }),
    pay("M’offrir un bon repas", 24, "Tu profites de ta soirée avec un repas qui te fait plaisir.", { well: 8, care: "eat" })),
];

const installation = event("install", "Équiper ton premier logement", "Tu viens d’emménager. Le logement est à toi pour la durée du bail, mais il te manque de quoi cuisiner et t’installer. Avec ton salaire et ton loyer déjà fixés, à toi de choisir comment t’équiper.",
  pay("Trouver l’essentiel d’occasion", furnitureCatalog[0].price, "Tu équipes le logement avec de l’occasion.", { skills: 4, resolve: ({ state }) => ({ long: { furniture: [...new Set([...(state.long?.furniture ?? []), 0])] } }) }),
  pay("Tout acheter neuf", furnitureCatalog[1].price, "Tu t’installes rapidement. Tes premières dépenses pèsent sur ton solde.", { well: 7, resolve: ({ state }) => ({ long: { furniture: furnitureAfterPurchase(state.long?.furniture ?? [], 1), packInstalled: true } }) }),
  decide("Emprunter le nécessaire", "Tes proches te prêtent de quoi passer le premier mois.", { ties: 4 }));

const drawLayoffTiming = (seed: number, start: number) => hash(seed ^ Math.imul(start + 1, 28759)) / 4294967296;

const jobLoss = event("job-loss", "Ton poste est supprimé", "Tu perds ton emploi. Les jours déjà travaillés compteront sur le bilan du mois. Ensuite, le simulateur peut verser une aide temporaire.",
  decide("Démarrer les démarches et revoir mes dépenses", "Tu ouvres une période de recherche et réduis la pression sur ton budget.", { stress: -8, resolve: () => ({ work: { status: "looking", weeksWithoutWork: 0 } }) }),
  decide("Prendre quelques jours avant de candidater", "Tu prends le temps d’encaisser la nouvelle. La recherche reprendra ensuite.", { well: 3, resolve: () => ({ work: { status: "looking", weeksWithoutWork: 0 } }) }));

const debt = event("debt", "Le découvert s’accumule", "Ton solde est négatif. Chaque achat creuse le découvert. Si le déficit persiste, des agios et des relances peuvent s’ajouter aux factures.",
  decide("Gérer mon budget", "Tu reprends tes dépenses une par une."),
  decide("Faire optimiser mon budget par un proche", "Tu demandes un coup de main sur tes dépenses."),
  decide("Chercher une mission", "Après une nuit de travail de 21 h à 5 h, tu touches ta paie et tu rentres à plat.", {
    expense: "Mission de nuit", income: nightShift.pay, stress: nightShift.stress,
    resolve: () => ({ needsCap: nightShift.cap, taxableIncome: nightShift.pay }),
  }));

function mentalHealth(state: AdultLife) {
  if (state.health === "stable") return event("health", "Le moral ne remonte pas", "Le stress dure depuis plusieurs semaines. Ton personnage se sent isolé et a du mal à retrouver de l’énergie.",
    pay("Consulter et parler de mon état", 28, "Un professionnel évalue la situation et propose un suivi adapté à des symptômes dépressifs.", { essential: true, stress: -18, well: 6, expense: "Consultation", resolve: () => ({ health: "support" }) }),
    decide("Demander à un proche de m’accompagner", "Un proche t’aide à préparer un rendez-vous.", { ties: 7, stress: -10, resolve: () => ({ health: "support" }) }),
    decide("Reporter les démarches", "Les difficultés persistent. Tu pourras demander de l’aide plus tard.", { stress: 4, well: -4 }));
  return event("follow-up", "Le suivi de santé continue", "Un rendez-vous de suivi est proposé. Si un traitement a été prescrit, sa préparation à la pharmacie peut aussi entraîner un frais simulé.",
    pay("Faire le suivi et récupérer le traitement prescrit en pharmacie", 24, "Tu poursuis le suivi. L’amélioration se fait dans le temps.", { essential: true, stress: -18, well: 8, expense: "Suivi et pharmacie", resolve: () => ({ health: "recovery" }) }),
    pay("Garder le rendez-vous et parler du coût du traitement", 12, "Tu gardes le contact avec ton professionnel de santé et discutes des options.", { essential: true, stress: -12, well: 5, expense: "Suivi de santé", resolve: () => ({ health: "recovery" }) }));
}

const adoption = event("adopt", "Accueillir un animal ?", "Ton foyer peut accueillir un animal à la fois. Le montant affiché comprend l’adoption et l’installation. L’alimentation et l’entretien reviennent chaque mois.",
  ...ordinaryPetKinds.map(kind => {
    const { article, label, adoption, setup, equipment, monthly } = petCatalog[kind];
    return pay("Adopter " + article + " " + label.toLowerCase(), adoption + setup, "Ton animal rejoint ton foyer.", {
      well: 6, namePrompt: kind,
      detail: (setup ? "Adoption " + adoption + " € · " + equipment + " " + setup + " €" : equipment + " compris dans l’adoption") + " · Entretien " + monthly + " €/mois",
      resolve: ({ state }, petName) => ({
        pet: { kind, name: petName, health: 85, portraitSeed: state.week },
        spendEntries: [
          { label: "Adoption · " + petName, amount: -adoption },
          ...(setup ? [{ label: equipment + " · " + petName, amount: -setup }] : []),
        ],
        note: petName + " rejoint ton foyer. Son entretien apparaît chaque mois.",
      }),
    });
  }),
  decide("Attendre d’avoir plus de marge", "Tu prends en compte les coûts futurs avant d’adopter."));

function animalCare(pet: Pet, context: AdultContext) {
  const { draw } = context;
  const specialist = isFantasyPet(pet.kind) ? fantasyPets[pet.kind] : undefined;
  const routineCost = specialist?.checkup ?? 55;
  const treatment = specialist?.treatment ?? 128;
  const consultation = specialist ? Math.round(treatment * .45) : 76;
  if (pet.health > 60) return event("pet-routine", pet.name ? "Les soins de " + pet.name : "Les soins de ton animal", "Ton animal a besoin de temps, d’entretien et d’une visite de prévention de temps en temps.",
    pay("Prévoir une visite de prévention", routineCost, "La visite maintient ton animal en bonne santé.", { karma: 3, essential: true, resolve: () => ({ pet: { ...pet, health: 98 }, label: "Vétérinaire · prévention" }) }),
    decide("M’occuper de lui et garder un œil sur son état", "Tu fais les soins courants cette semaine.", { karma: 2, resolve: () => ({ pet: { ...pet, health: draw(31) < 0.15 ? 52 : Math.min(95, pet.health + 2) } }) }),
    decide("Reporter les soins", "Son état se fragilise quand ses besoins sont reportés.", { karma: -3, resolve: () => ({ pet: { ...pet, health: pet.health - 26 } }) }));
  return event("pet-sick", (pet.name ?? "Ton animal") + " est malade", "Ton animal est moins actif et son état s’est dégradé.",
    pay("Consulter le vétérinaire et payer les soins", treatment, "Ton animal reçoit des soins et récupère progressivement.", { karma: 5, essential: true, resolve: () => ({ pet: { ...pet, health: 82 }, label: "Vétérinaire · soins" }) }),
    pay("Prendre une consultation de base", consultation, "Le vétérinaire assure les premiers soins et te propose de surveiller son état.", { karma: 3, essential: true, resolve: () => ({ pet: { ...pet, health: 68 }, label: "Vétérinaire · consultation" }) }),
    decide("Attendre sans faire soigner l’animal", "L’état de ton animal continue de se dégrader.", { karma: -8,
      resolve: () => pet.health <= 28
        ? { pet: null, cost: petFarewellCost(pet.kind), label: "Derniers soins et adieu", note: "Ton animal n’a pas survécu. Les frais liés à son départ sont inscrits dans le budget.", well: -16 }
        : { pet: { ...pet, health: pet.health - 28 }, well: -5 },
    }));
}

const housing = event("housing", "Un logement partagé se libère", "{companion} a repéré une colocation. Emménager coûte de l’argent, puis le loyer mensuel diminue.",
  pay("Déménager et réduire le loyer de 75 € par mois", 190, "Ton nouveau logement réduit le loyer à venir.", { resolve: ({ life }) => ({ rent: Math.max(265, life.rent - 75), long: { rental: sharedRental }, label: "Frais de déménagement" }) }),
  decide("Garder mon logement actuel", "Tu conserves ton logement et ton loyer.", { well: 3 }));

export function adultEvents(context: AdultContext): WeeklyEvent {
  const { life, state, month, draw } = context;
  const { week, recent, work, pet, trip } = state;
  if (week === 0) {
    const owned = state.long?.furniture ?? [];
    const loans = state.long?.personalLoans ?? [];
    const credit = owned.includes(1) ? undefined : furnitureCredit(1, loans);
    return {
      ...installation,
      story: life.startsAtMotel ? "Il y a un coin cuisine, de la lumière et tes cartons. Comment vas-tu équiper ton studio ?" : installation.story,
      options: [
        ...(owned.length ? [decide("Terminer l’installation avec mes achats", "Ton équipement est installé dans ton logement.")] : []),
        ...installation.options.filter((_, index) => !owned.includes(index) || index >= 2),
        ...(credit ? [decide("Financer le pack complet à 1 500 €", "Le pack complet est installé. La mensualité apparaît dans ton budget.", {
          detail: credit.payment + " €/mois maximum sur " + credit.remaining + " mois · sans apport",
          resolve: () => ({ long: { furniture: furnitureAfterPurchase(owned, 1), packInstalled: true, personalLoans: [...loans, credit] } }),
        })] : []),
      ],
    };
  }
  if (state.adventure) return adventureEvent(context)!;
  if ((inCustody(state) || trip?.returns !== undefined) && state.long?.arrival !== undefined && state.long.arrival <= week) return childArrival(context);
  const judicial = justiceEvent(context);
  if (judicial) return judicial;
  const winningNumbers = lotteryResult(context);
  if (winningNumbers) return winningNumbers;
  if (trip && (trip.returns !== undefined || trip.departWeek !== undefined)) {
    const departure = holidayEvent(context);
    if (departure) return departure;
  }
  const reply = careerReply(context);
  if (reply) return reply;
  const commute = commuteEvent(context);
  if (commute) return commute;
  const behaviorConsequence = characterConsequence(context);
  if (behaviorConsequence) return behaviorConsequence;
  const performanceReview = workEvent(context, true);
  if (performanceReview) return performanceReview;
  const mission = investigationEvent(context);
  if (state.investigation && mission) return mission;
  const adventure = adventureEvent(context);
  if (adventure) return adventure;
  const unexpected = earlyLifeEnding(context);
  if (unexpected) return unexpected;
  const child = unexpectedChildEvent(context);
  if (child) return child;
  const forcedExpense = expenseIncident(context);
  if (forcedExpense) return forcedExpense;
  const celebration = birthdayEvent(context);
  if (celebration) return celebration;
  const plannedOuting = plannedOutingEvent(context);
  if (plannedOuting) return plannedOuting;
  const approach = approachEvent(context);
  if (approach) return approach;
  const interrupt = longEvent(context, true);
  if (interrupt) return interrupt;
  const date = courtshipEvent(context);
  if (date) return date;
  if (state.social?.pendingFlirt || state.social?.affair && !state.social.affair.revealed && state.social.affair.due <= week) {
    const revelation = socialStory(context);
    if (revelation) return revelation;
  }

  if (life.well <= 5 && !recent.slice(0, 1).some(id => id === "health" || id === "follow-up")) {
    return mentalHealth({ ...state, health: state.health === "support" ? "support" : "stable" });
  }
  const pressure = stressEvent(context);
  if (pressure) return pressure;
  const finances = rentalTaxEvent(context);
  if (finances) return finances;
  const relatives = relativeEvent(context);
  if (relatives) return relatives;
  const driving = drivingEvent(context);
  if (driving) return driving;
  const support = familySupportEvent(context);
  if (support) return support;
  const exam = licenseResult(context);
  if (exam) return exam;
  const proposal = repeatRiskyInvitation(context);
  if (proposal) return proposal;
  if (work.status === "looking" && life.age < retirementAge && work.weeksWithoutWork <= 1
    && !state.career?.application && !recent.slice(0, 1).includes("job-search")) return searchJobs(context);
  if (mission) return mission;
  const continuation = storyFollowUp(context);
  if (continuation) return continuation;
  const retired = life.age >= retirementAge;
  if (pet && pet.health <= 60 && !recent.slice(0, 1).includes("pet-sick")) return animalCare(pet, context);
  const vacation = holidayEvent(context);
  if (vacation) return vacation;
  if (!trip && week > 7 && !recent.includes("holiday") && draw(13109) < .035) return holidays(context);

  const surprise = budgetSurprise(context);
  if (surprise) return surprise;
  const shopping = state.long?.shopping ?? 0;
  if (!recent.slice(0, 3).includes("shopping-urge") && draw(31920) < .027 + shopping * .0024) {
    const owned = state.long?.furniture ?? [];
    const stock = shoppingItems.filter(item => !owned.includes(item.id));
    const item = stock[Math.floor(draw(31921) * stock.length)];
    if (item) return event("shopping-urge", "Une envie de shopping", item.name + " te fait de l’œil. Ton envie de shopping est à " + shopping + "/100.",
      pay("Acheter · " + item.name, item.price, "Tu ranges ton achat dans l’inventaire du logement.", {
        well: 3, resolve: () => ({ long: { furniture: furnitureAfterPurchase(owned, item.id), shopping: shoppingLevel(shopping + 14) } }),
      }),
      decide("Passer mon tour", "L’envie retombe. Tu gardes ton argent.", { resolve: () => ({ long: { shopping: shoppingLevel(shopping - 9) } }) }));
  }
  const luckyBreak = luckEvent(context);
  if (luckyBreak) return luckyBreak;
  if (week > 6 && !recent.includes("positive-network") && (life.ties >= 87 || life.well >= 80) && draw(74591) < .045 + life.ties / 1800) {
    const opportunities = [
      ["Un projet près de chez toi", "Un contact te propose une mission payée pour préparer un festival de quartier.", 135, 2, 5],
      ["Un atelier offert", "Quelqu’un te prête une place pour une journée d’initiation avec une personne du métier.", 0, 5, 3],
      ["Une idée qui plaît", "Un contact a vu ton travail et te propose une première commande rémunérée.", 190, 3, 2],
      ["Le comité des fêtes recrute", "Une voisine te présente des bénévoles qui préparent une soirée pour le quartier.", 0, 2, 8],
    ] as const;
    const [title, story, income, skills, ties] = opportunities[Math.floor(draw(74593) * opportunities.length)];
    return event("positive-network", title, story,
      decide("Accepter l’invitation", "Tu profites de cette occasion et tu élargis ton cercle.", {
        well: 7, ties, skills, income, expense: "Mission proposée par ton réseau", resolve: income ? () => ({ taxableIncome: income }) : undefined,
      }),
      decide("Conserver mon temps libre", "Tu remercies le contact pour la proposition.", { well: 3 }));
  }
  if (!retired && work.status === "looking" && !recent.slice(0, 1).includes("job-search") && draw(15) < 0.62) return searchJobs(context);
  const previousLayoff = life.journal.find(entry => entry.eventId === "job-loss")?.week ?? 0;
  const jobStart = Math.max(state.jobStartedWeek ?? 0, previousLayoff);
  const layoffAfter = (5 + Math.floor(drawLayoffTiming(life.seed, jobStart) * 6)) * weeksPerYear;
  if (!retired && (state.jobChanges ?? 0) > 0 && work.status === "working" && week - jobStart >= layoffAfter && draw(53) < .04) return jobLoss;
  if (pet && week % (isFantasyPet(pet.kind) ? 17 : 5) === 3 && !recent.slice(0, 2).includes("pet-routine")) return animalCare(pet, context);
  if (state.health === "support" && !recent.slice(0, 2).includes("health")) return mentalHealth(state);
  if (state.stress >= (state.health === "recovery" ? 85 : 65) && !recent.includes("health") && !recent.includes("follow-up") && draw(58) < 0.37) {
    return mentalHealth({ ...state, health: "stable" });
  }
  if (life.cash < -130 && state.debtHandledWeek !== week && !recent.includes("debt") && draw(29) < 0.45) return debt;
  const professionalScene = workEvent(context);
  if (professionalScene) return professionalScene;
  const surprisePet = !pet && week > 10 && !recent.some(id => id.startsWith("fantasy-pet-")) && draw(13139) < .024
    ? fantasyPetGift(context, draw(13143) < .5 ? "coquille" : "braisillon") : undefined;
  if (surprisePet) return surprisePet;
  const reminder = outingReminder(context);
  if (reminder) return reminder;
  const rotation = [
    characterScene(context),
    longEvent(context),
    echoOpening(context) ?? npcProjectOpening(context) ?? improvisedEvent(context),
    conversationEvent(context),
    mailEvent(context),
    gossipEvent(context),
    relationshipDrama(context),
    contactLetter(context),
    socialStory(context) ?? socialEvent(context),
    relationshipOpportunity(context),
    habitScene(context, longState(state.long)),
    lotteryOffer(context),
    karmaEvent(context),
  ].filter((item): item is WeeklyEvent => Boolean(item));
  const pool = [...everyday, ...decisions, ...incidents, routine, localOuting(context)];
  if (week >= 4 && !state.followUps?.some(item => item.type === "found-property")) pool.push(envelopeEvent(context));
  if (!longState(state.long).home && longState(state.long).care !== "residence") pool.push(housing);
  if (!trip) pool.push(holidays(context));
  if (!pet) pool.push(adoption);

  const history = life.journal.slice(0, 24);
  const recentTitles = new Set(history.slice(0, 8).map(entry => entry.event));
  const candidates = [...new Map([...pool, ...rotation].map(item => [item.id, item])).values()]
    .filter(item => !recent.includes(item.id));
  const fresh = candidates.filter(item => !recentTitles.has(item.title));
  const group = fresh.length ? fresh : candidates;
  const specialist = new Set(rotation.map(item => item.id));
  const weighted = group.map(item => {
    const seen = history.findIndex(entry => entry.eventId === item.id);
    const novelty = seen < 0 ? 1 : .25 + seen / 32;
    return { item, weight: novelty * (specialist.has(item.id) ? 5 : 1) };
  });
  let ticket = draw(1) * weighted.reduce((sum, { weight }) => sum + weight, 0);
  for (const { item, weight } of weighted) {
    ticket -= weight;
    if (ticket < 0) return item;
  }
  return routine;
}
