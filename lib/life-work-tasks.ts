const tasks: Record<string, [string, string]> = {
  food: ["la préparation des ingrédients|la prise des commandes|la mise en place du comptoir|la pesée de la farine|la préparation des portions",
    "la préparation des plats du jour|la fabrication du pain|le dressage des pâtisseries|la préparation d’un buffet|le plan de salle|le conditionnement des chocolats"],
  build: ["la préparation du mortier|l’installation du chantier|la préparation des surfaces à peindre|le débit des pièces de bois|la réception du matériel de chantier",
    "le repérage des circuits|la préparation des raccordements|l’implantation du mur|la préparation des pièces de charpente|le calepinage du carrelage|le calendrier des interventions|le rapport de diagnostic"],
  care: ["la préparation des chambres|la confirmation des rendez-vous|le planning des visites à domicile|la distribution des plateaux",
    "les transmissions de l’accompagnement|la préparation du fauteuil dentaire|l’agenda du cabinet|la feuille de route des transports|le rangement des commandes de la pharmacie|la relève du service"],
  tech: ["le traitement des demandes de support|la vérification des données saisies|le rapport de tests|la publication des pages du site",
    "le correctif du formulaire|le suivi des connexions réseau|la préparation de la maintenance serveur|le tableau des indicateurs|la prochaine version du logiciel|la planification de la livraison"],
  retail: ["le relevé de caisse|la présentation des produits|le réassort des rayons|le traitement des demandes par téléphone|la préparation des devis",
    "le suivi des demandes commerciales|le planning du magasin|la comparaison des offres fournisseurs|la mise en rayon de la nouvelle gamme|le suivi des réclamations|la préparation d’une démonstration"],
  transport: ["la vérification des commandes à expédier|le planning des chargements|le suivi des plis à livrer|le plan de la tournée|l’inventaire de l’entrepôt",
    "l’ordre de livraison de la tournée|la préparation du service de bus|la mise à disposition des palettes|la réservation des transports|le suivi des écarts de stock|la planification du quai"],
  industry: ["la vérification des pièces assemblées|la préparation des emballages|le relevé de production|le tri des pièces présentant un défaut",
    "la préparation des pièces à souder|le registre des interventions|le contrôle des pièces usinées|le suivi des essais de la ligne|la vérification des écarts de fabrication|la mise à jour des instructions de production"],
  nature: ["la préparation des parcelles|l’entretien des espaces verts|le suivi des plantes de la pépinière|la répartition des lots à trier|le calendrier des travaux sur les vignes",
    "la préparation des récoltes|la mise en place des plantations|le suivi des parcelles forestières|le registre des prélèvements d’eau|la répartition des travaux de culture|le bilan des mesures environnementales"],
  culture: ["la préparation de l’exposition|l’organisation de l’accueil du public|la liste des accessoires|le planning du tournage|la mise à disposition des outils d’atelier",
    "le montage de la séquence|la préparation de la séance photo|la version finale des visuels|le plan des lumières|la livraison des illustrations|le parcours de médiation"],
  office: ["le classement des demandes|le planning de l’agence|les rendez-vous de l’accueil|le transfert des archives|la préparation des dossiers",
    "le rapprochement des écritures|la vérification des données de paie|l’agenda de direction|le suivi des candidatures|l’analyse des écarts budgétaires|le calendrier de livraison du projet"],
  tourism: ["le planning des arrivées|la répartition des chambres à préparer|le programme des visites locales|l’étiquetage des bagages|la mise à jour des réservations",
    "le contrôle de la préparation des chambres|le déroulé de la visite guidée|la vérification des dossiers de voyage|l’organisation des arrivées à la réception|le déroulé de l’événement|le suivi des disponibilités d’hébergement"],
  craft: ["la fiche de réception des objets à réparer|la préparation des pièces textiles|la présentation des articles de l’atelier|le contrôle des formats d’encadrement",
    "la fiche de suivi des montres confiées|la préparation des patrons|le contrôle des assemblages en bois|le suivi des pièces en céramique|la préparation des tissus de siège|le bilan des vélos confiés à l’atelier"],
  sport: ["les inscriptions aux séances|la réservation du matériel de loisirs|le planning des adhérents|le contrôle des équipements",
    "la préparation de la séance sportive|le suivi du programme d’entraînement|l’organisation des groupes à la piscine|le programme des animations|le planning de la salle de sport"],
  science: ["la réception des échantillons|le calendrier des collectes|le classement des résultats d’études|la préparation des fiches de suivi",
    "le calendrier des analyses|la vérification des relevés biologiques|le protocole d’essais documenté|le compte rendu de l’étude|la préparation du dossier de recherche"],
  cars: ["la liste des pièces pour l’atelier|la préparation du véhicule à livrer|le planning du parc|le contrôle des références des pièces",
    "la vérification de la fiche de réparation|le suivi des réparations de carrosserie|la préparation du bilan de diagnostic|le suivi des réparations de motos|l’organisation des interventions de l’atelier"],
  education: ["le suivi des présences|la préparation de l’accueil des élèves|le planning des activités après la classe|la préparation des supports pédagogiques",
    "le déroulé de la formation|la préparation du travail en classe|le programme d’accompagnement éducatif|la préparation du cours|le suivi des rendez-vous d’insertion"],
};

const special: Record<string, string> = {
  "transport-moto": "le plan de livraison à moto",
  "sport-pro": "le programme de préparation avant la compétition",
  "public-military": "la répartition des tâches et du matériel de l’unité",
  infographiste: "la préparation des fichiers graphiques de la campagne",
};

export function jobTasks(jobId?: string) {
  const match = jobId?.match(/^([a-z]+)-([eq])(\d+)$/);
  const family = match ? tasks[match[1]] : jobId ? tasks[jobId.split("-")[0]] : undefined;
  const specific = match ? family?.[Number(match[2] === "q")].split("|")[Number(match[3])] : special[jobId ?? ""];
  const shared = [
    "les consignes de fin de service", "l’ordre des interventions", "la liste des demandes en attente",
    "les documents de suivi du poste", "le planning des remplacements", "le contrôle de qualité avant la remise",
    "les mesures de sécurité du poste",
  ];
  return [...new Set([...(specific ? [specific] : []), ...(family?.flatMap(group => group.split("|")) ?? []), ...shared])];
}
