import { decide, event, type WeeklyChoice } from "./life-weekly-choice";

type Assignment = {
  id: string;
  title: string;
  story: string;
  choices: [WeeklyChoice, WeeklyChoice, WeeklyChoice];
  task: string;
};

function assignment(id: string, title: string, task: string, story: string,
  first: [string, string], second: [string, string], mistake: [string, string],
  effort = 0, late = false): Assignment {
  return { id, title, story, task, choices: [
    decide(first[0], first[1], { work: { merit: 11 }, skills: 2, exertion: effort }),
    decide(second[0], second[1], { work: { merit: 6 }, skills: 1 }),
    decide(mistake[0], mistake[1], { work: { merit: -11, ...(late ? { late: 1 } : { faults: 1 }) }, stress: 4 }),
  ] };
}

const bakery = [
  assignment("baker-dawn", "Le fournil ouvre à 4 h", "la mise en place de la première fournée",
    "À 3 h 10, ton réveil sonne. Tu as la première fournée à préparer avant l’ouverture et le trajet est plus compliqué à cette heure-là.",
    ["Partir à l’avance et préparer la première fournée", "La vitrine est prête à l’ouverture. L’équipe s’appuie sur ta régularité."],
    ["Prévenir le fournil et organiser le premier relais", "Un collègue lance la préparation. Tu reprends la suite quand tu arrives."],
    ["Me rendormir sans prévenir", "Les premiers clients attendent. Ton retard est relevé."], 4, true),
  assignment("baker-oven", "Le four ne chauffe plus", "la préparation des fournées du matin",
    "Les premiers pains sont prêts à enfourner, mais le four affiche une panne. Une commande doit partir à l’ouverture.",
    ["Suspendre la cuisson, signaler la panne et prévenir les clients", "Le responsable appelle la maintenance. Vous réorganisez les commandes."],
    ["Demander une place dans le four de secours", "Le responsable valide la solution. Tu traites les commandes prioritaires."],
    ["Cuire avec le four en panne et expédier les pains", "La fournée est perdue. Le responsable doit refaire la commande."]),
  assignment("baker-flour", "Le sac de farine pose problème", "le contrôle de la farine et des pâtons",
    "Le lot de farine livré est humide et dégage une odeur inhabituelle. La pâte des premières baguettes attend.",
    ["Écarter le lot et utiliser le stock de secours", "Le responsable contacte le fournisseur. Les baguettes sont préparées avec un lot contrôlé."],
    ["Arrêter la préparation et demander au chef de vérifier", "Le lot est mis de côté et le planning est revu."],
    ["Mélanger la farine douteuse au reste", "La pâte est inutilisable et le responsable la retire de la production."]),
  assignment("baker-dough", "La pâte prend du retard", "le suivi de la pousse du pain",
    "Les pâtons n’ont pas assez levé pour la fournée de 7 h. La responsable de la boutique te demande ce qu’elle peut annoncer.",
    ["Décaler la fournée et annoncer un nouvel horaire", "Le pain est prêt plus tard et la boutique informe les clients."],
    ["Mettre en avant les pains déjà prêts", "L’équipe de vente adapte l’offre en attendant la prochaine fournée."],
    ["Promettre les baguettes tout de suite", "La boutique prend des commandes qu’elle ne peut pas servir."]),
];

const police = [
  assignment("police-witness", "Deux témoignages qui divergent", "le suivi des témoignages",
    "Deux témoins donnent des heures différentes pour un incident. Ton équipe prépare le compte rendu.",
    ["Consigner séparément les deux versions", "Le dossier garde les deux versions et l’enquête peut vérifier leurs écarts."],
    ["Présenter l’écart au responsable du dossier", "L’équipe décide des vérifications à faire ensuite."],
    ["Écarter du rapport la version qui me déplaît", "Le compte rendu est incomplet. Ton chef demande une correction."]),
  assignment("police-found", "Un objet retrouvé au commissariat", "la remise des objets trouvés",
    "Deux personnes disent être propriétaires du même sac retrouvé. Il manque une description dans le registre.",
    ["Vérifier les déclarations avant toute remise", "La remise attend la vérification et le registre est complété."],
    ["Confier la vérification à la personne chargée du registre", "Le dossier est repris avec une trace de la passation."],
    ["Rendre le sac à la première personne arrivée", "La seconde réclame l’objet et ton équipe doit rouvrir le dossier."]),
  assignment("police-handover", "Une main courante incomplète", "la passation des signalements",
    "Un signalement reçu à la fin de ton service contient une adresse mais aucun rappel prévu.",
    ["Compléter le dossier et prévenir l’équipe de relève", "L’équipe sait à qui transmettre la suite et où retrouver les éléments."],
    ["Demander une vérification au responsable de service", "Les éléments manquants sont identifiés avant la passation."],
    ["Fermer le dossier et partir", "La relève ne retrouve pas les informations dont elle a besoin."]),
];

const fire = [
  assignment("fire-gear", "Un équipement manque au départ", "la vérification du véhicule de secours",
    "Au contrôle de début de garde, un équipement manque dans le véhicule. L’équipe doit confirmer qu’elle est disponible.",
    ["Signaler le manque au chef d’agrès", "Le chef vérifie le matériel et adapte la disponibilité de l’équipe."],
    ["Faire contrôler le véhicule de réserve", "Le chef de garde confirme que le véhicule de remplacement est prêt."],
    ["Cocher le contrôle sans vérifier", "L’écart est découvert ensuite. Ton responsable inscrit le manquement."]),
  assignment("fire-alarm", "Un appel pour une alarme", "la passation des interventions de garde",
    "Une alarme se déclenche dans un immeuble. Les informations qui arrivent à la caserne sur les personnes présentes divergent.",
    ["Transmettre les informations contradictoires au chef", "Le chef peut préparer l’intervention avec les renseignements disponibles."],
    ["Faire confirmer les informations par le centre d’alerte", "L’équipe reçoit une mise à jour avant la prise en charge."],
    ["Présenter une version incertaine comme confirmée", "Le chef doit revoir l’organisation quand l’écart est découvert."]),
];

const ambulance = [
  assignment("ambulance-address", "Le nom du patient se ressemble", "la feuille de route des transports",
    "Deux transports sont prévus avec des noms proches. Les rendez-vous se tiennent dans deux services différents.",
    ["Vérifier l’identité et le service avant le départ", "Les deux transports sont orientés vers les bons services."],
    ["Faire confirmer le rendez-vous par la régulation", "La régulation corrige le dossier avant la prise en charge."],
    ["Partir avec le premier dossier sans vérification", "Le patient est attendu dans un autre service. Le trajet doit être réorganisé."]),
  assignment("ambulance-delay", "Les admissions prennent du retard", "le relais entre ambulance et service d’accueil",
    "Le service tarde à recevoir le patient que tu accompagnes. Ta prochaine mission est déjà au planning.",
    ["Prévenir la régulation et attendre la relève", "La mission suivante est réattribuée et le service reçoit le patient."],
    ["Demander au service un point sur l’admission", "Tu donnes une estimation fiable à la régulation."],
    ["Partir avant la transmission sans avertir", "La prise en charge est désorganisée et ton responsable te rappelle les procédures."]),
];

const hospital = [
  assignment("hospital-room", "Une chambre annoncée libre ne l’est pas", "la préparation des chambres du service",
    "Le planning indique une chambre libre, mais la personne qui l’occupe est encore sur place. Une arrivée est prévue.",
    ["Prévenir l’équipe et vérifier la disponibilité", "Le service trouve un autre accueil et évite de déplacer la personne inutilement."],
    ["Décaler la préparation et tenir l’accueil au courant", "L’accueil peut expliquer le délai à la personne attendue."],
    ["Marquer la chambre prête sans vérifier", "L’arrivée doit être réorientée dans l’urgence."]),
  assignment("hospital-relay", "Un changement d’équipe en plein afflux", "les transmissions entre les équipes du service",
    "Le service est très chargé. Deux demandes arrivent à la fin de ton horaire et la relève n’en a pas entendu parler.",
    ["Transmettre les demandes et identifier le relais", "Le service sait qui reprend chacune des demandes."],
    ["Demander au référent de répartir les demandes", "Le référent assigne les demandes avant ton départ."],
    ["Partir en laissant les demandes dans ma liste", "Les personnes attendent, et la relève découvre le retard plus tard."]),
];

const seniorCare = [
  assignment("senior-visit", "Un rendez-vous oublié à la résidence", "les visites et activités des résidents",
    "Un résident attend une visite, mais l’horaire a changé sans qu’il en soit informé. Il pense qu’on l’a oublié.",
    ["Vérifier l’horaire avec lui et informer la famille", "Vous trouvez un nouveau créneau et le résident sait à quoi s’attendre."],
    ["Demander à l’accueil de confirmer le rendez-vous", "L’horaire est vérifié puis transmis à la personne."],
    ["Laisser la personne attendre sans information", "Le retard devient une réclamation auprès de la résidence."]),
  assignment("senior-routine", "Une matinée qui ne ressemble pas aux autres", "le suivi quotidien des personnes âgées",
    "Une personne habituellement ponctuelle ne rejoint pas l’activité prévue. Personne n’a de nouvelles.",
    ["Vérifier qu’elle va bien et transmettre à l’équipe", "Le référent se rend disponible et adapte l’organisation de la journée."],
    ["Demander au collègue de son secteur de prendre le relais", "Tu t’assures que le collègue a pris la demande en charge."],
    ["Supposer qu’elle a changé d’avis sans prévenir", "L’équipe s’aperçoit trop tard que la personne attendait un accompagnement."]),
];

const medicalOffice = [
  assignment("medical-agenda", "Deux patients pour le même créneau", "l’agenda du cabinet médical",
    "Deux personnes ont reçu une confirmation pour la même heure. La salle d’attente se remplit.",
    ["Vérifier les réservations et proposer deux créneaux", "Tu corriges le doublon et les deux personnes savent quand elles seront reçues."],
    ["Demander au praticien d’arbitrer l’ordre de passage", "Tu informes les patients avant que l’attente ne s’allonge."],
    ["Supprimer une réservation sans avertir la personne", "La personne arrive et ton responsable doit traiter la réclamation."]),
  assignment("medical-file", "Un dossier prêt pour le mauvais destinataire", "la préparation des dossiers du cabinet",
    "Un courrier est adressé à une personne qui porte le même nom qu’un autre patient.",
    ["Suspendre l’envoi et vérifier le destinataire", "Le cabinet corrige l’adresse avant diffusion du document."],
    ["Demander au référent du cabinet de confirmer le dossier", "Le document est retenu jusqu’à confirmation."],
    ["Envoyer le courrier sans vérifier", "Une erreur de destinataire est signalée au cabinet."]),
];

const software = [
  assignment("software-release", "Un bug avant la mise en ligne", "la préparation de la prochaine version du logiciel",
    "Un test de dernière minute montre que le formulaire perd les modifications de certains utilisateurs.",
    ["Suspendre la mise en ligne et prévenir l’équipe", "L’équipe corrige la perte de données avant de publier."],
    ["Isoler la fonctionnalité en cause avec l’équipe", "Vous livrez le reste après validation du correctif provisoire."],
    ["Publier sans signaler le test qui échoue", "Des utilisateurs perdent leur travail. Tu dois aider à gérer l’incident."]),
  assignment("software-incident", "Le tableau de bord vire au rouge", "le suivi des incidents de production",
    "Une modification récente ralentit le service. Le support demande si l’équipe technique a une explication.",
    ["Vérifier la chronologie et coordonner le retour à la version stable", "L’équipe rétablit le service et garde une trace de l’incident."],
    ["Prévenir l’astreinte et documenter les symptômes", "Le relais reçoit les informations utiles pour trouver la cause."],
    ["Fermer l’alerte sans suivi", "Le support reçoit de nouvelles plaintes et doit rouvrir l’incident."]),
];

const assignments: Record<string, Assignment[]> = {
  "food-e3": bakery, "food-q1": bakery,
  "public-police": police, "public-patrol": police, "public-fire": fire,
  "care-q3": ambulance, "care-paramedic": ambulance,
  "care-e0": hospital, "care-e3": hospital, "care-q0": hospital, "care-q5": hospital,
  "care-senior": seniorCare, "care-e2": seniorCare,
  "care-med-assistant": medicalOffice, "care-e1": medicalOffice, "care-q2": medicalOffice,
  "tech-q4": software, "tech-q0": software, "tech-e2": software, webmaster: software,
};

export function jobAssignments(jobId?: string) {
  return assignments[jobId ?? ""] ?? [];
}

export function assignmentEvent(item: Assignment) {
  return event("work-scene-" + item.id, item.title, item.story, ...item.choices);
}
