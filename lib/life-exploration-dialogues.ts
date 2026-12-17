export type InterviewChoice = {
  label: string;
  answer: string;
  outcome: "lead" | "refused" | "failed";
};
type Interview = { name: string; introduction: string; choices: readonly [InterviewChoice, InterviewChoice, InterviewChoice] };

export const explorationInterviews: readonly (readonly [Interview, Interview])[] = [
  [
    { name: "Camille", introduction: "La serrurière assure la sécurité du bâtiment. Elle garde le relevé du boîtier.",
      choices: [
        { label: "Lui demander l’accès à titre confidentiel", answer: "D’accord. Le relevé confirme que la grille peut être manipulée si le treuil est prêt. Garde cette information pour l’équipe.", outcome: "lead" },
        { label: "L’accuser d’avoir bloqué la grille", answer: "Elle ferme son dossier. Elle n’échangera plus avec toi sur cette intervention.", outcome: "refused" },
        { label: "Publier la photo des actes confidentiels", answer: "L’accès est suspendu pour protéger les dossiers. La visite est interrompue.", outcome: "failed" },
      ] },
    { name: "Jules", introduction: "Le bénévole tenait le registre des clés au moment de la montée des eaux.",
      choices: [
        { label: "Lui demander de vérifier le registre avec toi", answer: "Il retrouve le feu vert donné pour le treuil et te laisse poursuivre l’ouverture.", outcome: "lead" },
        { label: "Insister pour lui prendre ses clés", answer: "Il repart avec son trousseau et cesse de te renseigner.", outcome: "refused" },
        { label: "Prévenir le public que les archives sont ouvertes", answer: "L’équipe ferme les accès avant l’arrivée de visiteurs. L’enquête s’arrête.", outcome: "failed" },
      ] },
  ],
  [
    { name: "Salomé", introduction: "La porteuse de bagages a vu la valise arriver. Elle protège les données du voyageur.",
      choices: [
        { label: "Demander le parcours du bagage sans nommer son propriétaire", answer: "Elle valide la recherche du bagage et indique que le relais des consignes commande la barrière.", outcome: "lead" },
        { label: "Exiger le nom du propriétaire devant les voyageurs", answer: "Elle refuse et rejoint le quai. Tu ne pourras plus lui poser de question sur cette affaire.", outcome: "refused" },
        { label: "Afficher le nom du voyageur et le numéro du bagage dans le hall", answer: "Le bagage est placé sous scellé. La recherche est retirée de ton équipe.", outcome: "failed" },
      ] },
    { name: "Rémi", introduction: "L’électricien termine le contrôle du dernier quai.",
      choices: [
        { label: "Lui montrer que tu cherches une valise et demander son accord", answer: "Il confirme que tu peux ouvrir la barrière une fois le relais reconnecté.", outcome: "lead" },
        { label: "Lui donner l’ordre de partir sans explication", answer: "Il quitte le couloir et garde ses consignes pour l’équipe de nuit.", outcome: "refused" },
        { label: "Déclencher l’alerte générale pour accélérer la recherche", answer: "La gare est évacuée et le quai fermé. L’enquête s’arrête.", outcome: "failed" },
      ] },
  ],
  [
    { name: "Alma", introduction: "La costumière a vu qui est resté sur scène après la répétition.",
      choices: [
        { label: "Lui expliquer que tu cherches l’instrument avant la représentation", answer: "Elle te donne l’autorisation d’ouvrir le rideau et te conseille de régler la boucle avant le poids.", outcome: "lead" },
        { label: "La rendre responsable de la disparition", answer: "Elle rassemble ses affaires et refuse de discuter de la répétition.", outcome: "refused" },
        { label: "Annoncer devant la salle que le violon a été volé", answer: "Les coulisses sont fermées et l’équipe lance sa propre recherche. Ton enquête prend fin.", outcome: "failed" },
      ] },
    { name: "Nassim", introduction: "Le technicien du son a un double des consignes de scène.",
      choices: [
        { label: "Demander les repères sans interrompre les essais", answer: "Il valide l’ouverture du rideau et rappelle que les touches suivent la partition.", outcome: "lead" },
        { label: "Débrancher sa console pour obtenir son attention", answer: "Il coupe court à la discussion et retourne aux tests.", outcome: "refused" },
        { label: "Lancer le signal d’entrée du public", answer: "Le numéro suivant commence et la régie interdit l’accès. La recherche est interrompue.", outcome: "failed" },
      ] },
  ],
  [
    { name: "Maëlle", introduction: "L’opératrice radio attend une confirmation au sujet du navire.",
      choices: [
        { label: "Décrire ce que tu as vu et demander l’autorisation d’intervenir", answer: "Elle confirme la position du navire et donne le feu vert pour la lanterne.", outcome: "lead" },
        { label: "Prétendre avoir déjà remis la lanterne en service", answer: "Elle constate que le phare est toujours éteint et ne relaie plus tes demandes.", outcome: "refused" },
        { label: "Annoncer au navire que le chenal est libre sans vérification", answer: "Maëlle reprend la radio et suspend ton intervention. L’équipe de veille reprend la main.", outcome: "failed" },
      ] },
    { name: "Élias", introduction: "Le marin connaît le matériel de rechange du phare.",
      choices: [
        { label: "Vérifier avec lui le matériel prévu pour ce signal", answer: "Il confirme que la bague et la lentille sont compatibles. Le gardien t’autorise à continuer.", outcome: "lead" },
        { label: "Lui reprocher de ne pas avoir réparé la lanterne", answer: "Il descend au quai et refuse de poursuivre la conversation.", outcome: "refused" },
        { label: "Éteindre les feux de secours pour ne garder que le phare", answer: "Le gardien interrompt l’intervention et rétablit les feux de secours.", outcome: "failed" },
      ] },
  ],
  [
    { name: "Hugo", introduction: "L’apprenti a préparé les graines. Il surveille les réserves d’eau.",
      choices: [
        { label: "Comparer avec lui la fiche du bac et celle des semences", answer: "Il confirme la bonne plantation et te donne l’accès au conservatoire après remise en route de l’eau.", outcome: "lead" },
        { label: "L’accuser d’avoir mélangé les semences", answer: "Il range ses notes et refuse de coopérer davantage.", outcome: "refused" },
        { label: "Faire jeter le stock de graines sans vérifier les étiquettes", answer: "La jardinière bloque l’accès au conservatoire pour sauver le stock. L’enquête est arrêtée.", outcome: "failed" },
      ] },
    { name: "Linh", introduction: "La botaniste vérifie les étiquettes des espèces fragiles.",
      choices: [
        { label: "Demander une vérification discrète de l’accès", answer: "Elle t’autorise à ouvrir la porte quand l’arrosage fonctionne et te dirige vers l’herbier.", outcome: "lead" },
        { label: "Écarter son avis sans examiner les feuilles", answer: "Elle se retire. Tu n’obtiendras plus son avis pendant cette tentative.", outcome: "refused" },
        { label: "Annoncer que la plante rare peut être emportée par les visiteurs", answer: "Le conservatoire ferme pour protéger la collection. L’enquête prend fin.", outcome: "failed" },
      ] },
  ],
];

export const corridorEvidence = [
  ["Relevé de la plaque en laiton", "La besogne avait été confiée à la serrurière et au bénévole. Une consigne précise qu’un seul accord suffit pour reprendre la manœuvre."],
  ["Mémo du relais de nuit", "La porteuse de bagages et l’électricien peuvent chacun valider la recherche. Les numéros du quai sont toujours consignés au tableau des départs."],
  ["Marge de la feuille de régie", "Deux contacts tiennent le registre des autorisations, la costumière et le technicien du son. La combinaison des touches est sur la partition."],
  ["Feuille de veille du chenal", "L’opératrice radio ou le marin peuvent confirmer que l’intervention est autorisée. Le signal à transmettre reste indiqué sur la carte."],
  ["Fiche du conservatoire", "L’apprenti et la botaniste vérifient les opérations. Obtiens l’accord de l’un d’eux. L’herbier donne l’ordre des feuilles."],
] as const;
