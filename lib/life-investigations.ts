import { policeOccupation } from "./life-career-catalog";
import { retirementAge } from "./life-long";
import { decide, event, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";

type Case = {
  title: string; report: string; suspects: string[]; culprit: number; steps: [action: string, clue: string][]; proof: string;
};
const cases: Case[] = [
  { title: "L’horloge du musée", report: "Une horloge rare a disparu entre la fermeture du musée et le passage du gardien. Le conservateur, le gardien et une restauratrice avaient accès à la réserve.",
    suspects: ["Le conservateur", "Le gardien", "La restauratrice"], culprit: 2,
    steps: [["Consulter le journal des badges", "Un badge d’atelier a ouvert la réserve à 19 h 12."], ["Recouper les horaires", "Le gardien et le conservateur apparaissent ensemble à l’accueil de 19 h à 19 h 20."], ["Vérifier le matériel emporté", "La restauratrice avait enregistré son badge d’atelier et une caisse de transport aux dimensions de l’horloge."]],
    proof: "Le badge et la caisse de la restauratrice correspondent à l’heure et aux dimensions relevées." },
  { title: "La recette de la chorale", report: "L’enveloppe des recettes a disparu à la fin du concert. Le trésorier, la cheffe de chœur et le technicien travaillaient encore sur place.",
    suspects: ["Le trésorier", "La cheffe de chœur", "Le technicien"], culprit: 0,
    steps: [["Examiner la caisse", "L’enveloppe portait un tampon violet. La boîte a été ouverte avec sa clef."], ["Interroger l’accueil", "Le seul double a été rendu et placé sous scellé avant la fermeture. Le trésorier avait gardé l’original."], ["Vérifier les objets remis à la sortie", "Le vestiaire a enregistré un pli violet oublié dans la veste du trésorier."]],
    proof: "La clef originale et le pli retrouvé au vestiaire désignent le trésorier." },
  { title: "Un trophée à la dérive", report: "La coupe du club a été volée. L’entraîneur, la présidente du club et le capitaine avaient tous un casier dans le local.",
    suspects: ["L’entraîneur", "La présidente du club", "Le capitaine"], culprit: 1,
    steps: [["Examiner le meuble d’exposition", "La coupe est partie avec son support, fixé à une housse enregistrée au nom de la présidente."], ["Interroger les témoins", "L’entraîneur et le capitaine terminaient une séance en visioconférence au moment où le trophée a disparu."], ["Consulter le bordereau de livraison", "La présidente a fait réexpédier une housse au poids exact de la coupe et de son support."]],
    proof: "La housse enregistrée et le bordereau de réexpédition impliquent la présidente du club." },
  { title: "Les affiches du dimanche", report: "Des affiches originales destinées à la vente ont été remplacées par des copies. Trois personnes ont participé à l’installation.",
    suspects: ["Le responsable de la salle", "La graphiste", "Le transporteur"], culprit: 2,
    steps: [["Comparer les affiches au constat d’arrivée", "Le constat signale que les copies étaient déjà dans le carton scellé à la livraison."], ["Reconstituer la chaîne de livraison", "La graphiste a fait filmer le scellement du carton avec les originaux. Le responsable n’était pas sur place."], ["Consulter les photos de retour", "Des photos prises au dépôt montrent les originaux dans le bac attribué au transporteur après sa tournée."]],
    proof: "Le livreur était le seul à avoir la garde du carton entre les deux constats." },
  { title: "Le médaillon de la serre", report: "Un médaillon prêté pour une exposition a disparu pendant le montage. Le fleuriste, la médiatrice et le commissaire de l’exposition étaient sur place.",
    suspects: ["Le fleuriste", "La médiatrice", "Le commissaire"], culprit: 1,
    steps: [["Lire le registre de la vitrine", "La vitrine a été ouverte avec la carte du personnel, après la remise des badges visiteurs."], ["Consulter l’inventaire du montage", "La médiatrice a noté un déplacement d’objet à la même heure sans préciser de destination."], ["Vérifier la consigne", "Un employé reconnaît que la médiatrice a déposé un écrin portant le numéro d’inventaire du médaillon."]],
    proof: "L’ouverture, la note d’inventaire et le dépôt de l’écrin concordent avec les gestes de la médiatrice." },
  { title: "L’extinction du festival", report: "Quelqu’un a volontairement coupé les lumières juste avant la représentation. Le régisseur, la responsable du site et un artiste avaient accès aux commandes.",
    suspects: ["Le régisseur", "La responsable du site", "L’artiste"], culprit: 0,
    steps: [["Lire le relevé de maintenance", "Le prestataire relève une action manuelle depuis la console du balcon. Le réseau était en état de marche."], ["Recouper les témoignages en salle", "La responsable accueillait le public. L’artiste animait un entretien retransmis au même moment."], ["Vérifier le bulletin de sécurité", "Le régisseur était seul au balcon au moment de la coupure. Il avait reçu un ordre écrit de garder la console active."]],
    proof: "Le relevé situe la coupure au balcon et les témoignages permettent de vérifier qui s’y trouvait." },

];

export type Investigation = { index: number; clues: number[] };
export function investigationClues(caseFile: Investigation) {
  return caseFile.clues.map(index => cases[caseFile.index].steps[index][1]);
}

export function investigationEvent({ life, state, draw }: AdultContext): WeeklyEvent | undefined {
  const close = (label: string, note: string, success = false) => decide(label, note, {
    skills: success ? 5 : undefined,
    resolve: () => ({ investigation: null, investigationWeek: state.week, note: note + " Tu reprends le cours de ta vie normale." }),
  });
  const active = state.investigation;
  if (active) {
    const file = cases[active.index];
    const clues = file.steps.map(([action, clue], index) => ({ action, clue, index }))
      .filter(({ index }) => !active.clues.includes(index))
      .map(({ action, clue, index }) => decide(action, clue, {
        resolve: () => ({ investigation: { ...active, clues: [...active.clues, index] } }),
      }));
    const accuse = active.clues.length === file.steps.length ? file.suspects.map((name, index) =>
      close("Transmettre le dossier concernant " + name.toLowerCase(), index === file.culprit ?
        "Ton dossier est validé. " + file.proof : "Ton hypothèse n’est pas validée. " + file.proof, index === file.culprit)) : [];
    return event("mission-case-" + active.index, file.title, file.report, ...clues, ...accuse,
      close("Passer le dossier à l’équipe", "Tu transmets les éléments relevés à l’équipe qui prend la suite."));
  }
  if (life.jobId !== policeOccupation || state.work.status !== "working" || life.age >= retirementAge ||
      state.investigationWeek !== undefined && (state.week - state.investigationWeek < 9 || draw(96401) >= .12)) return;
  const previous = state.investigationsSeen ?? [];
  const remaining = cases.map((_, index) => index).filter(index => !previous.includes(index));
  const candidates = remaining.length ? remaining : cases.map((_, index) => index);
  const index = candidates[Math.floor(draw(96402) * candidates.length)];
  const file = cases[index];
  return event("mission-offer", "Au commissariat · " + file.title, file.report + " On te propose de prendre le dossier.",
    decide("Ouvrir l’enquête", "Tu prends le dossier et prépares tes premières vérifications.", {
      resolve: () => ({ investigation: { index, clues: [] }, investigationsSeen: [...new Set([...previous, index])] }),
    }),
    close("Laisser un collègue prendre l’affaire", "Une autre personne prendra le dossier."));
}
