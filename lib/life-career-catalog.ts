export const policeOccupation = "public-police";

export type Occupation = {
  id: string;
  sector: string;
  title: string;
  qualified: boolean;
  base: number;
  weeks: number;
  fee: number;
};

type SectorDefinition = [id: string, label: string, pay: number, entry: string, qualified: string];
const sectors: SectorDefinition[] = [
  ["food", "Restauration et alimentation", 1280, "Commis de cuisine|Serveur|Équipier de restauration|Aide-boulanger|Employé de cantine", "Cuisinier|Boulanger|Pâtissier|Traiteur|Responsable de salle|Chocolatier"],
  ["build", "Bâtiment et rénovation", 1370, "Aide-maçon|Manœuvre de chantier|Aide-peintre|Aide-menuisier|Magasinier de chantier", "Électricien du bâtiment|Plombier chauffagiste|Maçon|Charpentier|Carreleur|Conducteur de travaux|Diagnostiqueur immobilier"],
  ["care", "Santé et accompagnement", 1320, "Agent hôtelier en établissement|Employé d’accueil médical|Aide à domicile|Agent de restauration hospitalière", "Aide-soignant|Assistant dentaire|Secrétaire médical|Ambulancier|Préparateur en pharmacie|Infirmier"],
  ["tech", "Informatique et numérique", 1470, "Assistant support informatique|Opérateur de saisie|Testeur logiciel junior|Assistant de production web", "Développeur web|Technicien réseau|Administrateur système|Analyste de données|Ingénieur logiciel|Chef de projet numérique"],
  ["retail", "Commerce et services", 1260, "Caissier|Vendeur en magasin|Employé libre-service|Téléconseiller|Assistant commercial", "Conseiller commercial|Responsable de magasin|Acheteur|Marchandiseur|Chargé de service client|Technico-commercial"],
  ["transport", "Mobilité et logistique", 1370, "Préparateur de commandes|Agent de quai|Coursier|Agent de livraison|Magasinier", "Conducteur poids lourd|Conducteur de bus|Cariste|Affréteur|Gestionnaire de stock|Responsable logistique"],
  ["industry", "Industrie et production", 1430, "Opérateur d’assemblage|Agent de conditionnement|Aide-opérateur industriel|Agent de contrôle visuel", "Soudeur|Technicien de maintenance|Usineur|Automaticien|Technicien qualité|Technicien méthodes"],
  ["nature", "Agriculture et environnement", 1260, "Ouvrier agricole|Agent d’entretien des espaces verts|Employé de pépinière|Agent de tri|Ouvrier viticole", "Maraîcher|Jardinier paysagiste|Technicien forestier|Technicien de traitement de l’eau|Chef de culture|Conseiller en environnement"],
  ["culture", "Culture et création", 1290, "Assistant de galerie|Agent d’accueil culturel|Aide-accessoiriste|Assistant de tournage|Assistant d’atelier", "Monteur vidéo|Photographe|Graphiste|Régisseur lumière|Illustrateur|Médiateur culturel"],
  ["office", "Administration et gestion", 1340, "Agent administratif|Assistant d’agence|Agent d’accueil|Opérateur d’archivage|Employé de bureau", "Comptable|Gestionnaire de paie|Assistant de direction|Chargé de recrutement|Contrôleur de gestion|Gestionnaire de projet"],
  ["tourism", "Tourisme et hôtellerie", 1290, "Réceptionniste junior|Employé d’étage|Agent d’accueil touristique|Bagagiste|Assistant de réservation", "Gouvernant d’hôtel|Guide touristique|Agent de voyages|Chef de réception|Coordinateur événementiel|Responsable d’hébergement"],
  ["craft", "Artisanat et réparation", 1320, "Aide-réparateur|Assistant d’atelier textile|Vendeur en atelier|Aide-encadreur", "Horloger|Couturier|Ébéniste|Céramiste|Tapissier|Réparateur de cycles"],
  ["sport", "Sport et loisirs", 1250, "Agent d’accueil sportif|Employé de base de loisirs|Assistant de club|Agent d’entretien d’équipements", "Éducateur sportif|Coach sportif|Moniteur de natation|Animateur socioculturel|Responsable de salle"],
  ["science", "Laboratoire et recherche", 1410, "Aide de laboratoire|Agent de collecte d’échantillons|Assistant de documentation|Employé de laboratoire junior", "Technicien de laboratoire|Biologiste|Technicien d’essais|Chargé d’études|Ingénieur de recherche"],
  ["cars", "Automobile et mécanique", 1360, "Aide-mécanicien|Préparateur automobile|Agent de parc|Vendeur de pièces", "Mécanicien automobile|Carrossier|Technicien diagnostic automobile|Mécanicien motocycle|Chef d’atelier automobile"],
  ["education", "Éducation et formation", 1310, "Assistant d’éducation|Agent d’accueil scolaire|Animateur périscolaire|Assistant pédagogique", "Formateur professionnel|Professeur des écoles|Éducateur spécialisé|Enseignant|Conseiller en insertion"],
];

export const occupations: Occupation[] = sectors.flatMap(([sectorId, sector, pay, entry, qualified]) => [
  ...entry.split("|").map((title, index) => ({
    id: sectorId + "-e" + index, sector, title, qualified: false,
    base: pay + index * 19, weeks: 4 + index, fee: 180 + index * 65,
  })),
  ...qualified.split("|").map((title, index) => ({
    id: sectorId + "-q" + index, sector, title, qualified: true,
    base: pay + 290 + index * 95, weeks: 10 + index * 3, fee: 460 + index * 175,
  })),
]);
occupations.push({ id: "transport-moto", sector: "Mobilité et logistique", title: "Coursier à moto", qualified: true, base: 1680, weeks: 6, fee: 840 });
occupations.push({ id: "sport-pro", sector: "Sport et loisirs", title: "Sportif professionnel", qualified: true, base: 3600, weeks: 0, fee: 0 });
occupations.push({ id: "public-military", sector: "Sécurité et service public", title: "Militaire", qualified: true, base: 1840, weeks: 16, fee: 0 });
occupations.push({ id: policeOccupation, sector: "Sécurité et service public", title: "Policier chargé des enquêtes", qualified: true, base: 2020, weeks: 20, fee: 920 });
occupations.push(
  { id: "webmaster", sector: "Informatique et numérique", title: "Webmaster", qualified: true, base: 2130, weeks: 0, fee: 0 },
  { id: "infographiste", sector: "Culture et création", title: "Infographiste", qualified: true, base: 2040, weeks: 0, fee: 0 },
);
occupations.push(
  { id: "public-fire", sector: "Sécurité et service public", title: "Sapeur-pompier", qualified: true, base: 1910, weeks: 24, fee: 700 },
  { id: "public-patrol", sector: "Sécurité et service public", title: "Policier en patrouille", qualified: true, base: 1950, weeks: 24, fee: 800 },
  { id: "care-paramedic", sector: "Santé et accompagnement", title: "Auxiliaire ambulancier", qualified: true, base: 1530, weeks: 8, fee: 480 },
  { id: "care-senior", sector: "Santé et accompagnement", title: "Auxiliaire de vie en maison de retraite", qualified: false, base: 1495, weeks: 8, fee: 300 },
  { id: "care-med-assistant", sector: "Santé et accompagnement", title: "Assistant médical", qualified: true, base: 1720, weeks: 16, fee: 640 },
);
export const occupationById = new Map(occupations.map(role => [role.id, role]));
export const employmentSectors = [...sectors.map(([, label]) => label), "Sécurité et service public"];
