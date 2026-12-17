import type { AdultContext, WeeklyChoice, WeeklyEvent } from "./life-weekly-choice";
import { decide, event } from "./life-weekly-choice";

export const colors = {
  red: { name: "Rouge", tendency: "Prendre l’initiative" },
  yellow: { name: "Jaune", tendency: "Entraîner les autres" },
  green: { name: "Vert", tendency: "Préserver l’entente" },
  blue: { name: "Bleu", tendency: "Observer et vérifier" },
} as const;
export type Color = keyof typeof colors;
export const habits = {
  desire: "Luxure", appetite: "Gourmandise", anger: "Colère", envy: "Envie",
  greed: "Avarice", pride: "Orgueil", avoidance: "Paresse",
} as const;
export type Habit = keyof typeof habits;
export type BehaviorImpact = { color?: Color; habit?: Habit; amount?: number; consensualEncounter?: boolean; unprotected?: boolean };
export type CharacterDevelopment = {
  colors: Partial<Record<Color, number>>;
  habits: Partial<Record<Habit, number>>;
  consequences?: Partial<Record<Habit, number>>;
  health?: { phase: "exposure" | "untreated" | "complication"; due: number; since: number; infected?: boolean };
};
const blank: CharacterDevelopment = { colors: {}, habits: {} };
const habitKeys = Object.keys(habits) as Habit[];
const colorKeys = Object.keys(colors) as Color[];

export function colorShares(development?: CharacterDevelopment) {
  const values = colorKeys.map(key => development?.colors[key] ?? 0);
  const sum = values.reduce((total, value) => total + value, 0);
  if (!sum) return colorKeys.map(key => [key, 0] as const);
  const raw = values.map(value => value * 100 / sum);
  const whole = raw.map(Math.floor);
  const extra = 100 - whole.reduce((total, value) => total + value, 0);
  const ordered = raw.map((value, i) => ({ i, fraction: value - whole[i] })).sort((a, b) => b.fraction - a.fraction);
  for (const { i } of ordered.slice(0, extra)) whole[i]++;
  return colorKeys.map((key, index) => [key, whole[index]] as const);
}

function previousAction(current: WeeklyEvent, choice: WeeklyChoice, option: number): BehaviorImpact | undefined {
  if (["cake", "sweets"].includes(current.id)) return { habit: "appetite", amount: option === 0 ? 9 : option === 1 ? 4 : -5 };
  if (current.id === "affair-offer") return { habit: "desire", amount: option === 0 ? 10 : -6 };
  if (choice.karma !== undefined && choice.karma <= -8 && /frapper|se battre|bagarre/i.test(choice.label)) {
    return { color: "red", habit: "anger", amount: 13 };
  }
  if (current.id.startsWith("work-scene-") && choice.work?.faults && /accuser|interrompre|couper la parole/i.test(choice.label)) {
    return { color: "red", habit: "anger", amount: 8 };
  }
  if (current.id === "planned-outing" && option === 0) return { color: "yellow" };
}

export function recordBehavior(context: AdultContext, current: WeeklyEvent, choice: WeeklyChoice, option: number,
  effect?: { behavior?: BehaviorImpact; simulatedCare?: CharacterDevelopment["health"] | null }) {
  const prior = context.state.development ?? blank;
  const impact = effect?.behavior ?? choice.behavior ?? previousAction(current, choice, option);
  const { week } = context.state;
  const colors = { ...prior.colors };
  const habits = { ...prior.habits };
  let health = effect?.simulatedCare === null ? undefined : effect?.simulatedCare ?? prior.health;
  if (impact?.color) colors[impact.color] = (colors[impact.color] ?? 0) + 1;
  if (week % 4 === 3) for (const key of habitKeys) {
    if (habits[key]) habits[key] = Math.max(0, habits[key]! - 1);
  }
  const habit = impact?.habit;
  const before = habit ? prior.habits[habit] ?? 0 : 0;
  if (habit) habits[habit] = Math.max(0, Math.min(100, (habits[habit] ?? 0) + (impact.amount ?? 0)));
  const after = habit ? habits[habit] ?? 0 : 0;
  const warning = habit && before < 45 && after >= 45
    ? " Cette réaction commence à devenir une habitude. Si elle se répète, elle pourra peser sur ton quotidien." : "";
  const karma = (impact?.amount ?? 0) > 0 && after >= 55 && (!impact?.consensualEncounter || impact.unprotected) ? -2 : 0;
  if (!health && impact?.unprotected && context.draw(693413) < .24) {
    health = { phase: "exposure", due: week + 3, since: week, infected: context.draw(693421) >= .58 };
  }
  const consequence = current.id.startsWith("behavior-result-") ? current.id.slice(16) as Habit : undefined;
  const consequences = consequence && habitKeys.includes(consequence) ? { ...prior.consequences, [consequence]: week } : prior.consequences;
  return { development: { colors, habits, consequences, health }, warning, karma };
}

type Scene = readonly [id: string, title: string, story: string, habit: Habit, impulse: string, impact: string, alternative: string, result: string, color: Color];
const scenes: readonly Scene[] = [
  ["last-slice", "La dernière part", "La part mise de côté pour demain est encore au frigo. Tu viens de dîner.", "appetite", "La finir tout de suite", "Tu oublies un instant ce que tu avais prévu pour demain.", "La garder pour demain", "Tu prends le temps de voir si tu as encore faim.", "blue"],
  ["office-box", "La boîte de chocolats", "Une boîte ouverte circule à la pause. La personne qui l’a apportée demande d’en laisser.", "appetite", "Garder la boîte pour moi", "Après la pause, les autres découvrent que la boîte est vide.", "Proposer de la partager", "Tout le monde a l’occasion d’en goûter.", "green"],
  ["queue", "Une place dans la file", "Une personne passe devant toi, puis hausse le ton quand tu le lui fais remarquer.", "anger", "Répondre en criant et bousculer", "La file s’arrête. Plusieurs personnes s’interposent.", "Demander à la caisse de régler la situation", "La personne à la caisse clarifie l’ordre de passage.", "green"],
  ["argument", "Le malentendu du voisinage", "Un voisin t’accuse à tort d’avoir cassé un objet et te provoque devant les autres.", "anger", "Aller au contact et se battre", "La dispute dégénère et la discussion devient impossible.", "Prendre du recul et vérifier les faits", "Chacun raconte sa version une fois le calme revenu.", "blue"],
  ["offer", "Une occasion pour un proche", "Une personne de ton entourage obtient une invitation à laquelle tu tenais.", "envy", "Lui dire que cette chance est imméritée", "La conversation se ferme et le proche ne partage plus sa joie avec toi.", "La féliciter et lui demander comment elle s’y est prise", "Vous échangez sur ce que tu peux tenter à ton tour.", "yellow"],
  ["photos", "Un fil qui agace", "Deux proches publient leurs réussites dans le groupe. Tu as passé une mauvaise semaine.", "envy", "Poster une remarque blessante", "La discussion devient tendue.", "Fermer le groupe et écrire à un proche plus tard", "Tu t’offres une pause avant de reprendre contact.", "green"],
  ["change", "La monnaie oubliée", "Une personne a posé sa monnaie près de toi avant de quitter la table.", "greed", "Mettre la monnaie dans ma poche", "Le propriétaire revient, cherche sa monnaie et repart sans l’avoir retrouvée.", "L’appeler pour lui rendre la monnaie", "Tu lui évites de revenir sur ses pas.", "red"],
  ["shared-costs", "Une note à partager", "Une sortie commune a coûté exactement ce qui était prévu. Le groupe attend le remboursement de chacun.", "greed", "Faire semblant d’avoir déjà payé", "Une autre personne doit avancer ta part.", "Vérifier la note et régler ma part", "Le groupe équilibre ses comptes.", "blue"],
  ["credit", "L’idée du groupe", "On félicite ton équipe pour une idée qui vient surtout de deux autres personnes.", "pride", "Dire que j’ai eu l’idée tout seul", "L’équipe remarque que tu t’appropries le résultat.", "Citer les personnes qui ont trouvé la solution", "Tout le monde sait comment l’idée a pris forme.", "yellow"],
  ["mistake", "Une erreur de calcul", "On te signale une erreur facile à corriger avant qu’elle ne provoque un retard.", "pride", "Affirmer que le calcul est forcément juste", "Une autre personne doit reprendre ton dossier.", "Refaire le calcul et corriger le document", "La correction arrive à temps.", "blue"],
  ["form", "Un formulaire à compléter", "Un dossier traîne à moitié rempli. Le délai expire cette semaine.", "avoidance", "Remettre le dossier à la semaine prochaine", "Tu laisses passer l’échéance et dois refaire une demande.", "Bloquer vingt minutes et envoyer le dossier", "La demande est déposée avant la clôture.", "red"],
  ["commitment", "Un service promis", "Tu avais promis d’aider une personne sur une tâche simple. Ton emploi du temps te laisse un créneau.", "avoidance", "Ne pas me présenter et ne rien dire", "La personne attend et doit s’organiser au dernier moment.", "Prévenir et tenir mon engagement", "Vous terminez la tâche à l’heure.", "green"],
  ["date-plan", "Un rendez-vous et une autre invitation", "Quelqu’un te plaît, mais tu as déjà promis ta soirée à d’autres. Une autre date est possible.", "desire", "Annuler la promesse sans prévenir", "Les personnes qui t’attendaient découvrent ton absence.", "Prévenir et fixer le rendez-vous un autre jour", "Tu gardes la possibilité de revoir cette personne.", "red"],
  ["boundary", "Une invitation insistante", "Une personne propose une soirée entre adultes. L’un des participants exprime clairement qu’il veut rentrer.", "desire", "Continuer à faire pression après son refus", "La personne prend ses distances et le groupe interrompt la discussion.", "Respecter sa décision et mettre fin à la discussion", "Chacun peut partir comme il le souhaite.", "green"],
];

export function characterScene({ state, life, draw }: AdultContext) {
  if (state.week < 3 || draw(693407) >= .31) return;
  const seen = new Set(life.journal.slice(0, 22).map(entry => entry.eventId));
  const available = scenes.filter(([id]) => !seen.has("character-" + id));
  const scene = available[Math.floor(draw(693409) * available.length)];
  if (!scene) return;
  const [id, title, story, habit, impulse, impact, alternative, result, color] = scene;
  const best = { behavior: { color, habit, amount: -7 }, ties: 2, skills: 1 };
  const least = { behavior: { color: "red" as const, habit, amount: 12 }, ties: -4 };
  const options = [decide(impulse, impact, least), decide(alternative, result, best)];
  if (draw(693411) < .5) options.reverse();
  return event("character-" + id, title, story, ...options);
}

export function characterConsequence({ state, life, draw }: AdultContext) {
  const d = state.development;
  if (!d) return;
  const { health } = d;
  if (health && state.week >= health.due) {
    if (health.phase === "exposure") return event("simulated-ist-screening", "Un dépistage à envisager",
      "Après une exposition possible, ton personnage peut consulter et faire un dépistage des IST, même sans symptôme.",
      decide("Consulter et faire le dépistage", "Ton personnage reçoit un suivi adapté au résultat.", {
        resolve: () => ({ cost: 25, label: "Consultation et dépistage · jeu", simulatedCare: health.infected
          ? { ...health, phase: "untreated", due: state.week + 2 } : null }),
      }),
      decide("Reporter le dépistage", "Ton personnage remet la consultation à plus tard.", {
        resolve: () => ({ simulatedCare: {
          ...health, due: state.week + 8,
          phase: health.infected && state.week - health.since >= 48 * 3 ? "complication" : "exposure",
        } }),
      }));
    const severe = health.phase === "complication";
    return event("simulated-ist-care", severe ? "Une complication à prendre en charge" : "Un traitement à suivre",
      severe ? "L’infection a évolué après de nombreux reports. Un suivi médical est nécessaire." : "Le dépistage simulé a donné un résultat qui nécessite des soins.",
      decide("Suivre les soins proposés", "Ton personnage est pris en charge.", {
        resolve: () => ({ cost: severe ? 95 : 45, label: "Soins et médicaments · jeu", simulatedCare: null }),
      }),
      decide("Reporter encore les soins", "La situation reste sous surveillance.", {
        resolve: () => severe && state.week - health.since >= 48 * 6 && draw(693423) < .1
          ? { ended: "life", ending: "Complications d’une infection longtemps restée sans soins", simulatedCare: null }
          : { simulatedCare: { ...health, phase: state.week - health.since >= 48 * 3 ? "complication" : "untreated", due: state.week + 12 } },
      }));
  }
  if (state.week < 12 || draw(693431) >= .25 || state.recent.some(id => id.startsWith("behavior-result-"))) return;
  const elevated = habitKeys.filter(key => (d.habits[key] ?? 0) >= 55 && state.week - (d.consequences?.[key] ?? -99) >= 10);
  const habit = elevated[Math.floor(draw(693433) * elevated.length)];
  if (!habit) return;
  const id = "behavior-result-" + habit;
  const score = d.habits[habit] ?? 0;
  const bakery = /boulanger|pâtissier|chocolatier/i.test(life.job) && state.work.status === "working";
  if (habit === "appetite" && bakery) return event(id, "Un rappel à l’atelier",
    "Ton personnage s’est servi dans la réserve. Le responsable le remarque. Des incidents répétés peuvent entraîner un avertissement et mettre le poste en danger.",
    decide("Reconnaître le problème et changer mes habitudes", "Tu conviens de règles claires sur les produits réservés aux clients.", { behavior: { habit, amount: -18 }, work: { merit: -4, faults: 1 } }),
    decide("Ignorer le rappel", "Le responsable inscrit l’incident au dossier.", { behavior: { habit, amount: 5 }, work: { merit: -12, faults: score >= 70 ? 2 : 1 } }));
  const cases: Record<Habit, readonly [string, string, string]> = {
    desire: ["Une soirée et un engagement", "Une nouvelle invitation tombe le soir d’un engagement. Des proches te disent que les reports répétés pèsent sur eux.", "Respecter mon engagement"],
    appetite: ["Un budget qui se répète", "Les achats impulsifs se répètent. Il devient difficile de tenir le budget prévu.", "Prévoir une pause et garder mon budget"],
    anger: ["Une équipe sur la réserve", "Des proches hésitent à venir te parler après plusieurs disputes. Au travail, une candidature à des responsabilités peut être écartée.", "M’entraîner à écouter et reformuler"],
    envy: ["Une confiance qui s’effrite", "Une personne de ton entourage partage moins volontiers ses bonnes nouvelles depuis vos échanges tendus.", "Reconnaître ce que j’ai dit et m’excuser"],
    greed: ["Le groupe demande des comptes", "On te demande des explications sur les dépenses qui ont été laissées à la charge des autres.", "Revoir les comptes avec le groupe"],
    pride: ["Un retour difficile", "On te donne des exemples précis où tu as eu du mal à reconnaître la contribution des autres.", "Écouter les exemples et corriger le tir"],
    avoidance: ["Des engagements s’accumulent", "Des démarches et rendez-vous ratés commencent à avoir des conséquences sur tes projets.", "Prendre un engagement réaliste et le tenir"],
  };
  const [title, story, label] = cases[habit];
  return event(id, title, story,
    decide(label, "Tu commences à modifier tes habitudes.", { behavior: { habit, amount: -16 }, ties: 2, skills: 1 }),
    decide("Continuer comme avant", "La situation pèse sur tes relations ou ton organisation.", { behavior: { habit, amount: 6 }, ties: -6, stress: 5, skills: score >= 70 && (habit === "anger" || habit === "avoidance") ? -2 : 0,
      work: habit === "anger" && state.work.status === "working" ? { merit: -7, faults: 1 } : undefined,
    }));
}
