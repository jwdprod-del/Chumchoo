import { eventText } from "./life-game";
import { createPerson, hash } from "./life-social";
import { jobTasks } from "./life-work-tasks";
import { assignmentEvent, jobAssignments } from "./life-work-assignments";
import type { AdultLife } from "./life-adult";
import { durationLabel, weeksPerMonth, weeksPerYear } from "./life-calendar";
import { occupationById } from "./life-career-catalog";
import { currentCommute } from "./life-commute";
import { vacationInProgress } from "./life-holidays";
import { retirementAge } from "./life-long";
import { needsFor } from "./life-needs";
import { decide, event, type AdultContext, type WeeklyChoice } from "./life-weekly-choice";

export type WorkImpact = { merit: number; faults?: number; late?: number; sick?: number };
export type WorkRecord = { merit: number; faults: number; late: number; sick: number; promotions: number; warnedAt?: number; lastReview?: number; lastScene?: number };

export function workRecord(stored?: WorkRecord): WorkRecord {
  return stored ?? { merit: 50, faults: 0, late: 0, sick: 0, promotions: 0 };
}

type Decision = {
  label: string;
  note: string;
  work: WorkImpact;
  skills?: number;
  stress?: number;
  exertion?: number;
  care?: WeeklyChoice["care"];
};
type WorkScene = { id: string; title: string; story: string; choices: Decision[] };

const scenes: WorkScene[] = [
  { id: "error", title: "Une erreur juste avant l’envoi", story: "En relisant {task}, tu remarques qu’une erreur a échappé à l’équipe.",
    choices: [
      { label: "Signaler l’erreur et proposer un correctif", note: "Tu évites que l’erreur parte plus loin. La correction est validée.", work: { merit: 10 }, skills: 2, stress: 3 },
      { label: "Demander une deuxième lecture", note: "Un collègue confirme le problème. Vous pouvez encore intervenir.", work: { merit: 6 }, skills: 1 },
      { label: "Laisser partir en l’état", note: "L’erreur revient à l’équipe. Ton responsable te demande pourquoi tu ne l’as pas signalée.", work: { merit: -11, faults: 1 } },
    ] },
  { id: "handover", title: "La passation du vendredi", story: "Tu dois transmettre {task} à l’équipe suivante. Elle n’a pas suivi les dernières décisions.",
    choices: [
      { label: "Faire un récapitulatif et confirmer les priorités", note: "L’équipe reprend là où tu t’es arrêté. Le lundi démarre sans confusion.", work: { merit: 8 }, skills: 1 },
      { label: "Proposer un point rapide avant de partir", note: "Le nouveau référent note les points essentiels.", work: { merit: 5 } },
      { label: "Laisser le dossier sans consigne", note: "L’équipe perd du temps à reconstituer ce qui a été fait.", work: { merit: -8, faults: 1 } },
    ] },
  { id: "deadline", title: "Une échéance qui se rapproche", story: "Le délai pour terminer {task} a été avancé. Ton planning est déjà chargé.",
    choices: [
      { label: "Revoir les priorités avec mon responsable", note: "Vous trouvez un ordre réaliste et livrez l’essentiel à temps.", work: { merit: 9 }, skills: 1 },
      { label: "Demander un renfort pour les tâches urgentes", note: "Un collègue prend un relais. Le reste est décalé proprement.", work: { merit: 6 } },
      { label: "Promettre de tout finir et ne prévenir personne", note: "Une partie du travail arrive en retard. Le responsable découvre le problème trop tard.", work: { merit: -9, faults: 1 }, stress: 6 },
    ] },
  { id: "feedback", title: "Un retour difficile à entendre", story: "Un collègue te fait un retour sur {task} devant l’équipe. Le ton monte.",
    choices: [
      { label: "Reprendre les faits ensuite, en tête à tête", note: "Vous tombez d’accord sur un point concret à améliorer.", work: { merit: 8 }, skills: 2 },
      { label: "Demander des exemples avant de répondre", note: "La discussion devient moins personnelle et le travail avance.", work: { merit: 5 } },
      { label: "Couper la parole et accuser quelqu’un d’autre", note: "Le conflit perturbe l’équipe. Ton responsable doit intervenir.", work: { merit: -11, faults: 1 }, stress: 6 },
    ] },
  { id: "newcomer", title: "Première journée pour une recrue", story: "Une nouvelle personne doit apprendre à gérer {task}. Personne ne lui a expliqué par où commencer.",
    choices: [
      { label: "Lui montrer les étapes et la laisser essayer", note: "Elle prend confiance. Ton responsable remarque ton sens de l’accompagnement.", work: { merit: 9 }, skills: 2 },
      { label: "Lui transmettre les consignes et le bon contact", note: "Elle trouve de quoi démarrer et sait à qui demander de l’aide.", work: { merit: 5 } },
      { label: "Laisser la recrue se débrouiller", note: "Elle doit refaire une partie du travail. Le manque de coordination se remarque.", work: { merit: -6 } },
    ] },
  { id: "process", title: "Une idée pour gagner du temps", story: "L’équipe rencontre souvent le même blocage sur {task}. Tu as une idée pour le résoudre.",
    choices: [
      { label: "Tester l’idée sur un petit cas avec l’équipe", note: "Le test met en évidence un vrai gain. L’équipe garde ta proposition.", work: { merit: 11 }, skills: 2 },
      { label: "Proposer l’idée lors du prochain point", note: "Le responsable inscrit ta proposition à l’ordre du jour.", work: { merit: 5 } },
      { label: "Modifier la méthode sans prévenir ceux qui l’utilisent", note: "Deux façons de faire cohabitent et créent des erreurs. Il faut reprendre le travail.", work: { merit: -9, faults: 1 } },
    ] },
  { id: "client", title: "Une réclamation arrive", story: "Une personne concernée par {task} te dit que ce qui lui avait été annoncé a changé. Elle veut une réponse aujourd’hui.",
    choices: [
      { label: "Vérifier l’engagement et proposer une réponse claire", note: "Tu identifies l’écart et donnes un délai réaliste à la personne.", work: { merit: 9 }, skills: 2 },
      { label: "Passer le relais avec un résumé complet", note: "Le référent a les faits et peut reprendre la demande rapidement.", work: { merit: 5 } },
      { label: "Classer la demande sans répondre", note: "La réclamation est relancée auprès de ton responsable.", work: { merit: -10, faults: 1 } },
    ] },
  { id: "materials", title: "Il manque des moyens", story: "Une ressource nécessaire pour {task} n’arrive pas à temps. L’équipe attend ton feu vert pour commencer.",
    choices: [
      { label: "Signaler le blocage et réorganiser la journée", note: "Vous avancez sur ce qui est possible en attendant la livraison.", work: { merit: 10 }, skills: 2 },
      { label: "Demander une ressource à une autre équipe", note: "Le prêt est validé. Le travail avance avec un léger décalage.", work: { merit: 6 } },
      { label: "Valider le démarrage sans vérifier ce qui manque", note: "Le travail doit être interrompu et plusieurs étapes sont à reprendre.", work: { merit: -10, faults: 1 }, stress: 5 },
    ] },
  { id: "cover", title: "Un remplacement à trouver", story: "Une personne doit s’absenter pendant un point important sur {task}. Ton responsable cherche une solution.",
    choices: [
      { label: "Proposer un relais et clarifier mes autres priorités", note: "Tu assures le relais et le responsable décale une tâche moins urgente.", work: { merit: 10 }, skills: 1, stress: 4 },
      { label: "Dire que je ne peux pas et partager mes notes", note: "Ton responsable trouve un relais et utilise tes notes pour le préparer.", work: { merit: 5 } },
      { label: "Dire oui puis ne pas venir au rendez-vous", note: "Personne n’a pris le relais. Ton équipe doit reporter le point.", work: { merit: -12, faults: 1 } },
    ] },
  { id: "mistake", title: "Tu as fait une erreur", story: "Un collègue vient de remarquer ton oubli sur {task}. Il reste du temps pour corriger, mais il faut en informer l’équipe.",
    choices: [
      { label: "Reconnaître mon oubli et prévenir l’équipe", note: "Tu proposes une correction que le responsable accepte. Il apprécie que tu l’aies prévenu.", work: { merit: 8 }, skills: 2 },
      { label: "Demander de l’aide pour vérifier la correction", note: "L’équipe corrige le problème avant la prochaine étape.", work: { merit: 6 } },
      { label: "Attendre que quelqu’un d’autre l’annonce", note: "L’équipe découvre le problème trop tard et le retard t’est signalé.", work: { merit: -10, faults: 1 } },
    ] },
  { id: "schedule", title: "Un créneau mal calé", story: "Ton horaire a été modifié. Si tu gardes ton départ habituel, tu arriveras après le début du service.",
    choices: [
      { label: "Préparer mon trajet et partir plus tôt", note: "Tu arrives à l’heure et l’équipe peut prendre son relais.", work: { merit: 8 }, exertion: 3 },
      { label: "Prévenir et convenir d’un décalage d’horaire", note: "Le responsable valide la nouvelle heure et adapte le planning.", work: { merit: 4 } },
      { label: "Garder mon horaire sans prévenir", note: "L’équipe attend ton arrivée et ton retard est relevé.", work: { merit: -8, late: 1 } },
    ] },
  { id: "credit", title: "Qui a proposé l’idée ?", story: "Ton idée a aidé à débloquer {task}. Au point d’équipe, un collègue dit : « {heroPronoun} a trouvé comment avancer. » Deux autres personnes avaient aussi participé.",
    choices: [
      { label: "Raconter ce que chacun a apporté", note: "L’équipe comprend comment le problème a été résolu. Chacun reçoit le crédit de son travail.", work: { merit: 9 }, skills: 1 },
      { label: "Remercier les autres après la réunion", note: "Tu reconnais leur contribution en privé.", work: { merit: 4 } },
    ] },
  { id: "test", title: "Une méthode à essayer", story: "Une collègue propose de changer la façon de gérer {task}. Le test prend du temps et pourrait simplifier les prochaines semaines.",
    choices: [
      { label: "Tester sur un cas avant de décider", note: "Le test fait ressortir un avantage et un point à corriger.", work: { merit: 7 }, skills: 3 },
      { label: "Garder la méthode habituelle cette semaine", note: "Tu respectes le délai. L’équipe prévoit un autre créneau pour le test.", work: { merit: 3 } },
    ] },
  { id: "unclear", title: "Deux consignes différentes", story: "Deux interlocuteurs donnent des consignes incompatibles sur {task}. Chacun pense que sa demande est prioritaire.",
    choices: [
      { label: "Réunir les deux personnes pour trancher", note: "Vous confirmez par écrit ce qui doit passer en premier.", work: { merit: 8 }, skills: 1 },
      { label: "Avancer sur ce qui est commun aux deux demandes", note: "Tu évites de prendre du retard pendant qu’une décision se prépare.", work: { merit: 5 } },
    ] },
  { id: "accessibility", title: "Une consigne difficile à suivre", story: "On te dit que les explications sur {task} ne sont pas claires pour tout le monde.",
    choices: [
      { label: "Refaire les consignes avec un exemple concret", note: "Une personne de l’équipe teste l’exemple avec toi et propose une amélioration.", work: { merit: 8 }, skills: 2 },
      { label: "Proposer un point de vive voix", note: "Les personnes présentes comprennent mieux et peuvent poser des questions.", work: { merit: 4 } },
    ] },
  { id: "sick", title: "Une matinée où tu es malade", story: "Tu te sens trop mal pour assurer ta journée. L’équipe compte sur toi et peut s’organiser si tu la préviens.",
    choices: [
      { label: "Prévenir le travail et prendre le temps de récupérer", note: "Ton absence est signalée. L’équipe organise le relais et tu récupères.", work: { merit: 0, sick: 1 }, care: "rest", stress: -5 },
      { label: "Prévenir et transmettre les points urgents", note: "Le relais est organisé avant que tu prennes du repos.", work: { merit: 2, sick: 1 }, care: "rest" },
      { label: "Ne pas venir et laisser l’équipe sans nouvelles", note: "Ton équipe n’a pas pu anticiper. C’est l’absence de nouvelles qui te vaut un rappel.", work: { merit: -10, faults: 1, sick: 1 } },
    ] },
];

const promotionMerit = 76;
const warningFaults = 3;

export function workEvent(context: AdultContext, reviewOnly = false) {
  const { life, state, draw } = context;
  const { week } = state;
  if (state.work.status !== "working" || life.age >= retirementAge || vacationInProgress(state.trip, week)) return;
  const record = workRecord(state.workRecord);
  const started = state.jobStartedWeek ?? 0;
  if (reviewOnly) {
    if (record.warnedAt !== undefined && week > record.warnedAt && record.faults >= warningFaults + 1) {
      return event("work-dismissal", "Fin de ton contrat après avertissement",
        "Depuis l’avertissement, les retards ou les erreurs se sont répétés. Ton responsable met fin au contrat dans la simulation. Les semaines déjà payées ou acquises restent au bilan.",
        decide("Prendre acte et chercher un poste", "Tu passes en recherche d’emploi. Les démarches de candidature sont disponibles dans les outils.", {
          resolve: () => ({ work: { status: "looking", weeksWithoutWork: 0 } }),
        }));
    }
    if (record.warnedAt === undefined && record.faults >= warningFaults) {
      return event("work-warning", "Un avertissement au travail",
        "Les manquements répétés commencent à peser sur l’équipe. Ton responsable te demande de respecter les horaires et de signaler les erreurs. Quatre mois sans nouveau manquement effacent l’avertissement.",
        decide("Faire le point et préparer la suite", "L’avertissement est enregistré dans ton suivi professionnel.",
          { resolve: () => ({ workRecord: { ...record, warnedAt: week } }) }));
    }
    const seniority = Math.floor((week - started) / weeksPerYear);
    const previousAward = state.lastSeniorityAward ?? 0;
    if (seniority > previousAward && seniority >= 1 && week - started - seniority * weeksPerYear < weeksPerMonth) {
      const amount = Math.min(500, 120 + (seniority - 1) * 40);
      return event("work-seniority", "Une prime pour ton ancienneté",
        durationLabel(seniority * weeksPerYear) + " dans ce poste : ton employeur te verse une prime de " + amount + " €.",
        decide("Recevoir ma prime · " + amount + " €", "La prime figure au bilan du mois.", {
          income: amount, expense: "Prime d’ancienneté", resolve: () => ({ taxableIncome: amount, lastSeniorityAward: seniority }),
        }));
    }
    if (record.merit >= promotionMerit && (state.development?.habits.anger ?? 0) < 60 && record.faults === 0 && record.warnedAt === undefined
      && week - started >= 12 && (record.lastReview === undefined || week - record.lastReview >= weeksPerYear)
      && (record.lastScene === undefined || week - record.lastScene >= 2)) {
      const raise = Math.round(Math.max(75, life.pay * .08) / 5) * 5;
      const reviewed = { ...record, lastReview: week };
      return event("work-promotion", "Ton travail est remarqué",
        "Tes résultats et ta régularité ont convaincu ton responsable. Il te propose davantage de responsabilités avec une hausse de " + raise + " € nets simulés par mois.",
        decide("Accepter la promotion · +" + raise + " €/mois", "Ta hausse de salaire est appliquée dès la semaine prochaine.", {
          stress: 6, skills: 2, resolve: () => ({ pay: life.pay + raise, workRecord: { ...reviewed, promotions: record.promotions + 1, merit: 62 } }),
        }),
        decide("Rester à mon poste", "Tu déclines l’offre et gardes ta rémunération actuelle.",
          { resolve: () => ({ workRecord: reviewed }) }));
    }
    return;
  }
  if (week - started < 2 || week - (record.lastScene ?? started) < 4) return;
  if (draw(48981) >= (week - (record.lastScene ?? started) >= 8 ? .75 : .3)) return;
  const role = occupationById.get(life.jobId ?? "");
  const assignments = jobAssignments(role?.id);
  const recall = new Set(life.journal.filter(entry => entry.eventId?.startsWith("work-scene-")).slice(0, 5).map(entry => entry.eventId?.split(":")[0]));
  const dedicated = assignments.filter(item => !recall.has("work-scene-" + item.id));
  if (dedicated.length && draw(48984) < .76) return assignmentEvent(dedicated[Math.floor(draw(48985) * dedicated.length)]);
  const tasks = [...new Set([...assignments.map(item => item.task), ...jobTasks(role?.id)])];
  const available = scenes.filter(scene => !recall.has("work-scene-" + scene.id)
    && (scene.id !== "sick" || needsFor(state).food < 55 || draw(48988) < .20));
  const route = currentCommute(life, state.long);
  const schedule = available.find(scene => scene.id === "schedule");
  const scene = schedule && (route.minutes >= 42 || needsFor(state).sleep <= 30) && draw(48989) < .55
    ? schedule : available[Math.floor(draw(48982) * available.length)];
  if (!scene) return;
  const recentTasks = new Set(life.journal.filter(entry => entry.eventId?.startsWith("work-scene-") && entry.eventId.includes(":"))
    .slice(0, 5).map(entry => Number(entry.eventId?.split(":")[1])));
  const freshTasks = tasks.map((_, index) => index).filter(index => !recentTasks.has(index));
  const task = freshTasks[Math.floor(draw(48983) * freshTasks.length)];
  const weekly = event("work-scene-" + scene.id + ":" + task, scene.title,
    (role ? role.title + " · " : "") + eventText(scene.story.replace("{task}", tasks[task]), life),
    ...scene.choices.map(({ label, note, ...effects }) => decide(label, note, effects)));
  if (!["feedback", "credit", "mistake", "newcomer", "cover", "handover"].includes(scene.id)) return weekly;
  const seed = hash(life.seed ^ Math.imul((life.workplace ?? 0) + 1, 77041)
    ^ Math.imul((state.jobStartedWeek ?? 0) + 1, 77153) ^ Math.imul(task + 1, 77167));
  const person = createPerson(seed, [life.name], life.areaNames, life.countryCode);
  return { ...weekly, person: { ...person, meetingAge: Math.max(18, Math.min(69, life.age - 4 + seed % 15)), metWeek: week } };
}

export function advanceWorkRecord(state: AdultLife, eventId: string, impact: WorkImpact | undefined, worked: boolean, unattended: boolean) {
  const record = workRecord(state.workRecord);
  if (!worked && !impact && !unattended) return state.workRecord;
  const fault = (impact?.faults ?? 0) + (impact?.late ?? 0) + Number(unattended);
  const warnedAt = record.warnedAt;
  const onProbation = warnedAt !== undefined;
  const recovered = warnedAt !== undefined && state.week - warnedAt >= 4 * weeksPerMonth && worked && !fault;
  const merit = Math.min(100, Math.max(0, record.merit + (impact?.merit ?? 0)
    + Number(worked && !impact && state.week % weeksPerMonth === weeksPerMonth - 1) - (unattended ? 9 : 0)));
  const faults = recovered ? 0 : onProbation ? record.faults + fault
    : Math.max(0, record.faults + fault - Number(worked && !fault && state.week % (3 * weeksPerMonth) === 3 * weeksPerMonth - 1));
  return { ...record, merit, faults, warnedAt: recovered ? undefined : record.warnedAt,
    late: record.late + (impact?.late ?? 0), sick: record.sick + (impact?.sick ?? 0),
    lastScene: eventId.startsWith("work-scene-") ? state.week : record.lastScene };
}
