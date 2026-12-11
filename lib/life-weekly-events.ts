import { budgetSurprise } from "./life-budget-surprises";
import { earlyLifeEnding, storyFollowUp } from "./life-stories";
import { careerReply, searchJobs } from "./life-career";
import { availableParents, familyFor, livingParents, parentalHelp } from "./life-family";
import { longState, retirementAge } from "./life-long";
import { childArrival, longEvent } from "./life-long-events";
import { inCustody, justiceEvent, repeatRiskyInvitation } from "./life-justice";
import { luckEvent } from "./life-luck";
import type { AdultLife, Pet, Trip } from "./life-adult";
import { petCatalog, petFarewellCost, petKinds } from "./life-pets";
import { decide, event, pay, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";
import { socialEvent } from "./life-social-events";

const pass = decide("Garder mon argent", "Tu reportes la dépense et gardes de la marge pour la fin du mois.");
type Desire = [id: string, title: string, story: string, item: string, cost: number, cheaper: string, alternative: number];
const desires: Desire[] = [
  ["cake", "Une envie de gâteau", "La pâtisserie du quartier vient de sortir ton gâteau préféré.", "Acheter une part de gâteau", 6, "Préparer un gâteau maison", 3],
  ["sweets", "Des bonbons à la caisse", "Avant de régler les courses, tu repères un grand sachet de bonbons.", "Prendre le grand sachet", 7, "Choisir un petit paquet", 2],
  ["cinema", "Une séance de cinéma", "{companion} propose un film avec une boisson et du pop-corn.", "Prendre la séance et le menu", 23, "Choisir une séance à tarif réduit", 8],
  ["friends", "Une soirée entre amis", "{companion} invite la bande à sortir dîner et écouter un concert.", "Dîner dehors et aller au concert", 58, "Manger à la maison puis les rejoindre", 16],
  ["coffee", "Le café de la semaine", "Sur le trajet du travail, tu as pris l’habitude de t’arrêter devant un café.", "Prendre un café dehors toute la semaine", 19, "Préparer un thermos et prendre un café dehors", 4],
  ["delivery", "Plus envie de cuisiner", "Tu rentres tard et une appli te propose de livrer ton repas.", "Commander à manger", 27, "Préparer un repas rapide", 5],
  ["sneakers", "Les baskets en vitrine", "Une paire que tu regardes depuis longtemps est affichée en promotion.", "Acheter les baskets neuves", 94, "Chercher une paire d’occasion", 38],
  ["phone", "Un téléphone plus récent", "Ton téléphone fonctionne encore, mais la nouvelle gamme te tente.", "Changer de téléphone", 340, "Remplacer la batterie de l’ancien", 48],
  ["dinner", "Un anniversaire ce week-end", "Il faut trouver un cadeau pour l’anniversaire de {companion}.", "Acheter un cadeau et une bouteille sans alcool", 46, "Préparer un cadeau à plusieurs", 12],
  ["subscription", "Une nouvelle série", "La plateforme qui diffuse la série du moment propose une offre ce mois-ci.", "Payer un mois de service", 14, "Emprunter un coffret à la médiathèque", 0],
  ["sports", "Une sortie sportive", "Le groupe réserve une activité samedi.", "Choisir la formule avec repas", 49, "Prendre l’activité seule", 18],
  ["game", "Un jeu vient de sortir", "Tes amis commencent tous un nouveau jeu cette semaine.", "Acheter le jeu neuf", 65, "Attendre et essayer une démo", 0],
  ["plants", "Des plantes pour la maison", "Tu aimerais rendre ton logement plus agréable.", "Acheter trois grandes plantes", 45, "Échanger des boutures et acheter un pot", 8],
  ["hair", "Une nouvelle coupe", "Une occasion approche et tu veux changer de coupe.", "Prendre un rendez-vous en salon", 43, "Choisir le tarif d’une école de coiffure", 12],
  ["lunch", "Déjeuner avec les collègues", "Tes collègues proposent de manger dehors trois midis.", "Les accompagner trois fois", 51, "Apporter ton repas et les rejoindre une fois", 16],
  ["clothing", "Un mariage à préparer", "Tu as besoin d’une tenue pour le mariage d’un proche.", "Acheter une tenue complète", 120, "Emprunter une tenue et payer le pressing", 18],
  ["weekend", "Une journée hors de la ville", "Le soleil revient et tes amis proposent de prendre la route pour la journée.", "Faire l’aller-retour et manger dehors", 65, "Partager le transport et emporter le repas", 22],
  ["gifts", "Un cadeau spontané", "Tu as envie de faire plaisir à un proche avec un cadeau imprévu.", "Acheter le cadeau en boutique", 35, "Préparer un petit cadeau toi-même", 8],
];

const everyday = desires.map(([id, title, story, item, cost, cheaper, alternative], index) =>
  ({ ...event(id, title, story, pay(item, cost, "Tu t’offres ce plaisir et le montant apparaît dans ton bilan.", { well: 3 + index % 4 }),
    pay(cheaper, alternative, "Tu profites de l’occasion avec une dépense plus faible.", { well: 3, skills: 1 }), pass), autoChoice: 2 }));

const routine: WeeklyEvent = {
  ...event("routine", "Une semaine tranquille", "Tu suis ton rythme habituel. Aucun achat imprévu ne s’impose cette semaine.",
    decide("Continuer ma routine", "La semaine passe sans achat supplémentaire."),
    decide("Prendre du temps pour me reposer", "Tu souffles un peu et tu termines la semaine reposé.", { well: 3 })),
  autoChoice: 0,
};

const incidents: WeeklyEvent[] = [
  event("bike", "Le vélo tombe en panne", "Tu as besoin de te déplacer pour tes activités de la semaine.",
    pay("Faire réparer le vélo", 86, "Le vélo est réparé et tu retrouves ton trajet habituel.", { essential: true, well: 3 }),
    pay("Utiliser les transports cette semaine", 19, "Tu repousses la réparation et adaptes tes trajets.", { essential: true, skills: 2 })),
  event("washer", "La machine à laver lâche", "Ton linge s’accumule depuis plusieurs jours.",
    pay("Faire intervenir un réparateur", 145, "La machine est réparée.", { essential: true, well: 4 }),
    pay("Faire deux lessives à la laverie", 16, "Tu règles le besoin immédiat en reportant la réparation.", { essential: true })),
  event("invoice", "Un courrier inattendu", "Une ancienne régularisation de charges de 84 € arrive.",
    pay("Régler la régularisation", 84, "La facture est payée.", { essential: true }),
    pay("Régler la facture et refaire le budget du mois", 84, "Tu règles la facture et repères les achats que tu peux reporter.", { essential: true, skills: 4 })),
  event("glasses", "Les lunettes sont cassées", "Tu dois retrouver un équipement pour le quotidien.",
    pay("Remplacer la monture", 77, "La monture est remplacée.", { essential: true, well: 3 }),
    pay("Faire réparer la monture", 22, "La réparation permet de réutiliser tes lunettes.", { essential: true })),
  event("tablet", "Un ancien appareil au placard", "Un appareil dont tu ne te sers plus intéresse quelqu’un.",
    decide("Revendre l’appareil", "Tu fais de la place et récupères de l’argent.", { resolve: () => ({ income: 75, label: "Revente d’un appareil" }) }),
    decide("Donner l’appareil à un proche", "Ton ancien appareil rend service à un proche.", { ties: 5 })),
  event("help", "Un service rémunéré", "Un voisin cherche de l’aide pour vider une pièce.",
    decide("Accepter de donner un coup de main", "Le voisin te rémunère pour cette aide.", { resolve: () => ({ income: 45, label: "Service ponctuel", well: -2 }) }),
    decide("Garder du temps pour me reposer", "Tu gardes ton temps libre cette semaine.", { well: 5 })),
  event("discount", "Faire les courses autrement", "Tu peux cuisiner avec des amis et répartir le coût du repas.",
    pay("Partager les ingrédients", 10, "Vous partagez le repas et la dépense.", { ties: 5 }),
    decide("Utiliser ce que j’ai déjà", "Tu cuisines avec tes provisions.", { skills: 3 })),
  event("neighbor", "Un voisin a besoin d’aide", "Une personne de ton immeuble déménage ce week-end.",
    decide("Proposer un coup de main", "Tu renforces ton lien avec le voisinage.", { ties: 7 }),
    decide("Garder du temps pour moi", "Tu prends le temps de récupérer.", { well: 4 })),
  event("quiet", "Une soirée calme", "Ta semaine a été chargée et tu n’as rien de prévu ce soir.",
    decide("Me reposer à la maison", "Tu récupères sans engager de dépense.", { well: 6 }),
    pay("M’offrir un bon repas", 24, "Tu profites de ta soirée avec un repas qui te fait plaisir.", { well: 8 })),
];

const installation = event("install", "Les premiers achats du logement", "Ton emploi, ton loyer et tes charges sont fixés. Il manque quelques équipements dans le logement.",
  pay("Trouver l’essentiel d’occasion", 85, "Tu équipes le logement avec de l’occasion.", { skills: 4 }),
  pay("Tout acheter neuf", 310, "Tu t’installes rapidement. Tes premières dépenses pèsent sur ton solde.", { well: 7 }),
  decide("Emprunter le nécessaire", "Tes proches te prêtent de quoi passer le premier mois.", { ties: 4 }));

const drinks = event("night", "Comment rentrer de soirée ?", "Tu es venu en voiture. Tes amis proposent de boire de l’alcool. Tu peux choisir ta boisson et ton retour.",
  pay("Boire sans alcool et rentrer", 9, "Tu as prévu un trajet de retour et tu rentres sobre.", { ties: 4 }),
  pay("Boire et rentrer avec un chauffeur sobre", 38, "Tu règles la soirée et le trajet de retour.", { ties: 4 }),
  pay("Boire puis reprendre le volant", 22, "Tu as pris un risque grave au retour.", {
    resolve: ({ draw }) => {
      const outcome = draw(817);
      if (outcome < 0.06) return { ended: "accident", note: "Ton personnage est décédé dans un accident de la route. Sa partie prend fin.", well: -25 };
      if (outcome < 0.3) return { cost: 460, label: "Soirée et frais après l’accident", note: "Un accident a interrompu le trajet. Tu dois gérer des frais imprévus et prendre du temps pour récupérer.", well: -18 };
      return { note: "Tu es rentré cette fois. Conduire après avoir bu a exposé ton personnage et les autres à un danger." };
    },
  }),
  decide("Rentrer avec un ami sobre sans boire", "Tu gardes le budget de la soirée pour plus tard.", { ties: 2 }));

const jobLoss = event("job-loss", "Ton poste est supprimé", "Tu perds ton emploi. Les jours déjà travaillés compteront sur le bilan du mois. Ensuite, le simulateur peut verser une aide temporaire.",
  decide("Démarrer les démarches et revoir mes dépenses", "Tu ouvres une période de recherche et réduis la pression sur ton budget.", { resolve: () => ({ work: { status: "looking", weeksWithoutWork: 0 }, stress: -8 }) }),
  decide("Prendre quelques jours avant de candidater", "Tu prends le temps d’encaisser la nouvelle. La recherche reprendra ensuite.", { resolve: () => ({ work: { status: "looking", weeksWithoutWork: 0 }, well: 3 }) }));

const debt = event("debt", "Le découvert s’accumule", "Ton solde est négatif. Au-delà de la limite simulée, les achats de plaisir sont refusés. Les factures essentielles restent dues.",
  decide("Mettre les achats facultatifs en pause", "Tu évites de nouvelles dépenses cette semaine et reprends ton budget.", { skills: 4, resolve: () => ({ stress: -7 }) }),
  pay("Demander à un proche de regarder les dépenses avec moi", 0, "Vous repérez quelques dépenses à différer et tu te sens moins seul.", { ties: 5, resolve: () => ({ stress: -9 }) }),
  decide("Faire une mission ponctuelle", "Tu récupères un peu de trésorerie.", { resolve: () => ({ income: 85, label: "Mission de dépannage", well: -3 }) }));

function mentalHealth(state: AdultLife) {
  if (state.health === "stable") return event("health", "Le moral ne remonte pas", "Le stress dure depuis plusieurs semaines. Ton personnage se sent isolé et a du mal à retrouver de l’énergie.",
    pay("Consulter et parler de mon état", 28, "Un professionnel évalue la situation et propose un suivi adapté à des symptômes dépressifs.", { essential: true, resolve: () => ({ health: "support", stress: -18, well: 6, label: "Consultation" }) }),
    decide("Demander à un proche de m’accompagner", "Un proche t’aide à préparer un rendez-vous.", { ties: 7, resolve: () => ({ health: "support", stress: -10 }) }),
    decide("Reporter les démarches", "Les difficultés persistent. Tu pourras demander de l’aide plus tard.", { resolve: () => ({ stress: 4, well: -4 }) }));
  return event("follow-up", "Le suivi de santé continue", "Un rendez-vous de suivi est proposé. Si un traitement a été prescrit, sa préparation à la pharmacie peut aussi entraîner un frais simulé.",
    pay("Faire le suivi et récupérer le traitement prescrit en pharmacie", 24, "Tu poursuis le suivi. L’amélioration se fait dans le temps.", { essential: true, resolve: () => ({ health: "recovery", stress: -18, well: 8, label: "Suivi et pharmacie" }) }),
    pay("Garder le rendez-vous et parler du coût du traitement", 12, "Tu gardes le contact avec ton professionnel de santé et discutes des options.", { essential: true, resolve: () => ({ health: "recovery", stress: -12, well: 5, label: "Suivi de santé" }) }));
}

const adoption = event("adopt", "Accueillir un animal ?", "Choisis ton animal. Le montant affiché comprend l’adoption et l’installation. L’alimentation et l’entretien reviennent chaque mois.",
  ...petKinds.map(kind => {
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
  if (pet.health > 60) return event("pet-routine", pet.name ? "Les soins de " + pet.name : "Les soins de ton animal", "Ton animal a besoin de temps, d’entretien et d’une visite de prévention de temps en temps.",
    pay("Prévoir une visite de prévention", 55, "La visite maintient ton animal en bonne santé.", { essential: true, resolve: () => ({ pet: { ...pet, health: 98 }, label: "Vétérinaire · prévention" }) }),
    decide("M’occuper de lui et garder un œil sur son état", "Tu fais les soins courants cette semaine.", { resolve: () => ({ pet: { ...pet, health: draw(31) < 0.15 ? 52 : Math.min(95, pet.health + 2) } }) }),
    decide("Reporter les soins", "Son état se fragilise quand ses besoins sont reportés.", { resolve: () => ({ pet: { ...pet, health: pet.health - 26 } }) }));
  return event("pet-sick", (pet.name ?? "Ton animal") + " est malade", "Ton animal est moins actif et son état s’est dégradé.",
    pay("Consulter le vétérinaire et payer les soins", 128, "Ton animal reçoit des soins et récupère progressivement.", { essential: true, resolve: () => ({ pet: { ...pet, health: 82 }, label: "Vétérinaire · soins" }) }),
    pay("Prendre une consultation de base", 76, "Le vétérinaire assure les premiers soins et te propose de surveiller son état.", { essential: true, resolve: () => ({ pet: { ...pet, health: 68 }, label: "Vétérinaire · consultation" }) }),
    decide("Attendre sans faire soigner l’animal", "L’état de ton animal continue de se dégrader.", {
      resolve: () => pet.health <= 28
        ? { pet: null, cost: petFarewellCost(pet.kind), label: "Derniers soins et adieu", note: "Ton animal n’a pas survécu. Les frais liés à son départ sont inscrits dans le budget.", well: -16 }
        : { pet: { ...pet, health: pet.health - 28 }, well: -5 },
    }));
}

const holidayPlans = [
  { name: "Chez mes parents · train", transport: 82, stay: 0, other: 70 },
  { name: "Maison de vacances familiale · voiture", transport: 110, stay: 0, other: 115 },
  { name: "Location partagée · train", transport: 108, stay: 185, other: 125 },
  { name: "Hôtel · train", transport: 142, stay: 320, other: 135 },
  { name: "Excursion en Norvège", transport: 230, stay: 195, other: 128 },
  { name: "Hôtel · avion", transport: 295, stay: 390, other: 165 },
];

function holidays(month: number, canVisitFamily: boolean) {
  const available = canVisitFamily ? holidayPlans : holidayPlans.slice(2);
  return event("holiday", "Préparer des vacances", "Compare le trajet, le logement et les dépenses sur place. Si tu prévois un voyage, il sera payé au bilan dans deux mois.",
    ...available.map(plan => decide(plan.name + " · " + (plan.transport + plan.stay + plan.other) + " €",
      "Le voyage est prévu. Son transport, son hébergement et ses dépenses sur place seront détaillés au bilan.", {
        detail: "Transport " + plan.transport + " € · Hébergement " + plan.stay + " € · Sur place " + plan.other + " €",
        resolve: () => ({ trip: { ...plan, due: month + 2 } }),
      })),
    decide("Passer les vacances près de chez moi", "Tu gardes ton budget libre et tu prévois des activités à proximité.", { well: 4 }));
}

function travelReview(trip: Trip) {
  const total = trip.transport + trip.stay + trip.other;
  return event("travel-review", "Ton voyage approche", trip.name + ". Il reste " + total + " € à prévoir dans le budget du mois.",
    decide("Maintenir le projet", "Tu gardes les vacances prévues. Le coût reste réservé dans tes prévisions."),
    decide("Réduire le coût en logeant chez un proche", "Tu gardes le voyage et réduis les frais d’hébergement.", { resolve: () => ({ trip: { ...trip, name: "Chez un proche", stay: 0, other: Math.min(trip.other, 80) } }) }),
    decide("Annuler avant le paiement", "Le voyage est retiré du bilan à venir.", { resolve: () => ({ trip: null }) }));
}

const promotion = event("promotion", "Un poste se libère", "Tu peux prendre davantage de responsabilités contre une hausse de salaire.",
  decide("Accepter la promotion", "Ton salaire augmente à partir de la semaine prochaine.", { skills: 4, resolve: ({ life }) => ({ pay: life.pay + 95, stress: 12 }) }),
  decide("Rester à mon poste", "Tu gardes ton rythme de travail et ton salaire.", { well: 5 }));

const housing = event("housing", "Un logement partagé se libère", "{companion} a repéré une colocation. Emménager coûte de l’argent, puis le loyer mensuel diminue.",
  pay("Déménager et réduire le loyer de 75 € par mois", 190, "Ton nouveau logement réduit le loyer à venir.", { resolve: ({ life }) => ({ rent: Math.max(265, life.rent - 75), label: "Frais de déménagement" }) }),
  decide("Garder mon logement actuel", "Tu conserves ton logement et ton loyer.", { well: 3 }));

function parentsEvent(context: AdultContext) {
  const { life } = context;
  const family = familyFor(life);
  const parents = livingParents(life, family);
  const names = parents.map(parent => parent.name).join(" et ");
  const alone = parents.length === 1;
  const help = parentalHelp(life, family) && life.cash < 0;
  const amount = family.means === "veryAffluent" ? 440 : family.means === "affluent" ? 220 : family.means === "middle" ? 75 : 20;
  return event("family-contact", "Des nouvelles de la famille", names + (alone ? " prend" : " prennent") + " de tes nouvelles. Tu peux entretenir le lien ou parler de ton budget.",
    decide("Prendre le temps de discuter", "Vous échangez et le lien familial se renforce.", { resolve: () => ({ family: { ...family, bond: Math.min(100, family.bond + 9) } }) }),
    ...(help ? [decide("Demander un coup de pouce", "Tu reçois " + amount + " € pour ce mois-ci.", {
      resolve: () => ({ income: amount, label: "Aide ponctuelle des parents" }),
    })] : []),
    decide("Remettre la conversation à plus tard", "Tu gardes ton temps cette semaine. Le lien familial se relâche un peu.", {
      resolve: () => ({ family: { ...family, bond: Math.max(0, family.bond - 3) } }),
    }));
}

export function adultEvents(context: AdultContext): WeeklyEvent {
  const { life, state, month, draw } = context;
  const { week, recent, work, pet, trip } = state;
  if (week === 0) return installation;
  if (inCustody(state) && state.long?.arrival !== undefined && state.long.arrival <= week) return childArrival(context);
  const judicial = justiceEvent(context);
  if (judicial) return judicial;
  const unexpected = earlyLifeEnding(context);
  if (unexpected) return unexpected;
  const interrupt = longEvent(context, true);
  if (interrupt) return interrupt;
  const proposal = repeatRiskyInvitation(context);
  if (proposal) return proposal;
  const reply = careerReply(context);
  if (reply) return reply;
  const continuation = storyFollowUp(context);
  if (continuation) return continuation;
  const retired = life.age >= retirementAge;
  if (trip?.due === month && week % 4 === 1) return travelReview(trip);
  const surprise = budgetSurprise(context);
  if (surprise) return surprise;
  const luckyBreak = luckEvent(context);
  if (luckyBreak) return luckyBreak;
  if (!retired && work.status === "looking" && !recent.slice(0, 1).includes("job-search") && draw(15) < 0.62) return searchJobs(context);
  if (!retired && work.status === "working" && !recent.includes("job-loss") && draw(53) < 0.019) return jobLoss;
  if (pet && pet.health <= 60 && !recent.slice(0, 1).includes("pet-sick")) return animalCare(pet, context);
  if (pet && week % 5 === 3 && !recent.slice(0, 2).includes("pet-routine")) return animalCare(pet, context);
  if (state.health === "support" && !recent.slice(0, 2).includes("health")) return mentalHealth(state);
  if (state.stress >= (state.health === "recovery" ? 85 : 65) && !recent.includes("health") && !recent.includes("follow-up") && draw(58) < 0.37) {
    return mentalHealth({ ...state, health: "stable" });
  }
  if (life.cash < -130 && !recent.includes("debt") && draw(29) < 0.45) return debt;
  const extended = longEvent(context);
  if (extended) return extended;
  if (week > 5 && !recent.includes("family-contact") && draw(7867) < 0.075 && livingParents(life).length > 0) return parentsEvent(context);
  const relationship = socialEvent(context);
  if (relationship) return relationship;
  const pool = [...everyday, ...incidents, routine, drinks];
  if (!longState(state.long).home && longState(state.long).care !== "residence") pool.push(housing);
  if (!trip) pool.push(holidays(month, availableParents(life).length > 0));
  if (!pet) pool.push(adoption);
  if (!retired && work.status === "working") pool.push(promotion);
  const candidates = pool.filter(item => !recent.includes(item.id));
  return candidates[Math.floor(draw(1) * candidates.length)];
}
