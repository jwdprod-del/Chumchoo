import { weeksPerMonth } from "./life-calendar";
import type { LongLife } from "./life-long";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

type Habit = "alcohol" | "tobacco" | "gambling" | "substances" | "caffeine";
export type HabitWeeks = Partial<Record<Habit, number>>;

const habits = ["alcohol", "tobacco", "gambling", "substances", "caffeine"] as const;
const quietWeeks = { alcohol: 12, tobacco: 12, gambling: 20, substances: 16, caffeine: 5 };

export function habitLabel(value: number) {
  return value >= 6 ? "Dépendance simulée" : value >= 3 ? "Habitude régulière" : value > 0 ? "Occasionnel" : "Aucune habitude";
}

export function recordHabit(long: LongLife, habit: Habit, week: number, intensity: number): Partial<LongLife> {
  const last = long.habitWeeks?.[habit];
  const repeated = last !== undefined && week - last < quietWeeks[habit];
  const value = Math.min(9, (long[habit] ?? 0) + (repeated ? intensity : 1));
  return { [habit]: value, habitWeeks: { ...long.habitWeeks, [habit]: week } };
}

export function easeHabits(long: LongLife, week: number) {
  if ((week + 1) % weeksPerMonth !== 0) return long;
  const next = { ...long };
  const lastChoices = { ...next.habitWeeks };
  for (const habit of habits) {
    const value = next[habit] ?? 0;
    if (value === 0) continue;
    const last = lastChoices[habit];
    if (last === undefined) lastChoices[habit] = week;
    else if (week - last >= quietWeeks[habit]) next[habit] = value - 1;
  }
  return { ...next, habitWeeks: lastChoices };
}

export function habitScene(context: AdultContext, long: LongLife) {
  const { state, draw } = context;
  const { week, recent } = state;
  if (week < 2) return;
  const closeFriend = state.social?.friends[0]?.person.name ?? state.social?.partner?.person.name;
  const dependence = long.substances ?? 0;
  if (!recent.slice(0, 8).includes("substances") && draw(34069) < (dependence >= 6 ? .19 : .05)) {
    return event("substances", dependence >= 6 ? "Une habitude qui prend trop de place" : "Après la soirée",
      dependence >= 6 ? "Tu remarques que cette consommation perturbe ton sommeil et tes relations. Tu peux demander un accompagnement."
        : "En fin de soirée, une connaissance te propose un produit stupéfiant. Tu peux refuser et rentrer.",
      decide("Refuser et rentrer", "Tu rentres à ton rythme."),
      ...(dependence >= 3 ? [decide("Demander de l’aide", "Tu prends contact pour être accompagné.", { stress: -8,
        resolve: () => ({ long: { substances: Math.max(0, dependence - 3) } }) })] : []),
      decide("Accepter", "Ton état se dégrade pour le reste de la soirée.", { sleep: -8, exertion: 8, well: -5, stress: 5,
        resolve: () => ({ long: recordHabit(long, "substances", week, 2) }) }));
  }
  const last = context.life.journal.find(entry => isDrinkScene(entry.eventId) || isSmokeScene(entry.eventId));
  if (last?.week !== undefined && week - last.week < 4) return;

  if (!recent.some(isDrinkScene) && draw(34061) < .10) return drinkScene(context, long, closeFriend);
  if (!recent.some(isSmokeScene) && draw(34067) < .08) return smokeScene(context, long);
}

const isDrinkScene = (id?: string) => id === "restaurant-night" || Boolean(id?.startsWith("restaurant-night-"));
const isSmokeScene = (id?: string) => id === "smoke-break" || Boolean(id?.startsWith("smoke-break-"));

const drinkScenes = [
  { id: "birthday", title: "Un toast pour l’anniversaire", story: "Le gâteau arrive. On sort de quoi trinquer et la personne qui fête son anniversaire te tend un verre.",
    soft: "Trinquer au jus de pomme", moderate: "Prendre une coupe pour le toast", more: "Rejoindre la tournée suivante", price: 4, extra: 13, out: false },
  { id: "concert", title: "La buvette du concert", story: "À l’entracte, les gens avec qui tu es venu partent à la buvette. Le concert reprend bientôt.",
    soft: "Prendre un soda et retrouver ma place", moderate: "Commander une bière à l’entracte", more: "Payer une tournée à la buvette", price: 7, extra: 26, out: true },
  { id: "afterwork", title: "Un pot après le boulot", story: "L’équipe fête la fin d’un projet. Deux collègues s’attardent au comptoir pendant que d’autres se préparent à rentrer.",
    soft: "Prendre un tonic puis rentrer", moderate: "Rester pour un verre", more: "Prolonger avec quelques verres", price: 8, extra: 24, out: true, work: true },
  { id: "game", title: "Un match sur le canapé", story: "Au moment du coup d’envoi, quelqu’un ouvre le frigo et demande qui veut une boisson.",
    soft: "Me servir une limonade", moderate: "Prendre une bière pendant le match", more: "Reprendre une bière à chaque mi-temps", price: 3, extra: 10, out: false },
  { id: "picnic", title: "L’apéro au coucher du soleil", story: "On partage des chips et des olives en regardant le soleil descendre. Une bouteille passe de main en main.",
    soft: "Partager les olives avec de l’eau pétillante", moderate: "Goûter un verre et passer à l’eau", more: "Me resservir jusqu’à la fin de l’apéro", price: 2, extra: 9, out: false },
  { id: "restaurant", title: "Une bouteille pour la table ?", story: "Le repas touche à sa fin et quelqu’un suggère de commander une bouteille à partager.",
    soft: "Garder de la place pour le dessert", moderate: "Partager un verre puis prendre de l’eau", more: "Participer à la bouteille et au digestif", price: 12, extra: 32, out: true },
  { id: "karaoke", title: "Le bar du karaoké", story: "Ton morceau est dans la file. Le groupe propose une commande avant que le micro arrive.",
    soft: "Commander un cocktail sans alcool", moderate: "Prendre un seul verre avant de chanter", more: "Participer à deux tournées", price: 10, extra: 29, out: true },
  { id: "housewarming", title: "La crémaillère", story: "Entre deux cartons, on te fait visiter l’appartement. Dans la cuisine, on te demande ce que tu veux boire.",
    soft: "Donner un coup de main avec un verre d’eau", moderate: "Accepter le verre de bienvenue", more: "Rester jusqu’à la dernière tournée", price: 3, extra: 13, out: false },
];

const smokeScenes = [
  { id: "stop", title: "À l’arrêt de bus", story: "Le bus a du retard. Quelqu’un sort un paquet et te demande si tu en veux une.", decline: "Décliner et marcher jusqu’au prochain arrêt", note: "Tu prends l’air en marchant pendant l’attente.", accept: "Accepter pendant l’attente", exertion: 2 },
  { id: "balcony", title: "Un balcon au calme", story: "Tu sors quelques minutes du bruit de la fête. Une connaissance te propose de fumer.", decline: "Rentrer choisir le prochain morceau", note: "Tu retournes à l’intérieur et relances la soirée.", accept: "Fumer sur le balcon", well: 2 },
  { id: "work", title: "Cinq minutes entre collègues", story: "On profite d’une pause entre deux tâches. Une personne de l’équipe te tend son paquet.", decline: "Proposer à l’équipe une pause café", note: "Vous faites la pause ensemble autour d’un café.", accept: "Accepter la cigarette du collègue", ties: 2, work: true },
  { id: "concert", title: "Dehors pendant l’entracte", story: "Devant la salle, des gens prennent l’air. Une personne du groupe te propose une cigarette.", decline: "Refuser et profiter du calme dehors", note: "Tu prends quelques minutes pour respirer avant de retourner dans la salle.", accept: "Accepter avant la reprise", stress: -2 },
  { id: "dinner", title: "Après le repas", story: "Ton groupe débarrasse la table. Quelqu’un ouvre la fenêtre et te propose une cigarette.", decline: "Rester finir de débarrasser", note: "Tu donnes un coup de main et la discussion reprend autour de la table.", accept: "Rejoindre la pause cigarette", ties: 3 },
  { id: "park", title: "Sur un banc du quartier", story: "Tu fais une halte pendant ta balade. La personne avec qui tu discutes te propose une cigarette.", decline: "Proposer de continuer la balade", note: "Vous poursuivez la conversation en marchant.", accept: "Fumer avant de repartir", exertion: 2 },
  { id: "terrace", title: "Un café en terrasse", story: "Les cafés arrivent. Une connaissance t’invite à fumer avec elle avant de partir.", decline: "Rester à table et finir mon café", note: "Tu gardes ce moment pour toi et termines ton café.", accept: "Partager la pause en terrasse", well: 2 },
  { id: "break", title: "Le stand de la brocante", story: "Le stand ferme bientôt. La personne qui le tient te propose une cigarette pendant le rangement.", decline: "Refuser et aider à rentrer les cartons", note: "Tu lui donnes un coup de main. Vous finissez plus tôt.", accept: "Accepter avant le rangement", ties: 3 },
];

function selectScene<T extends { id: string; work?: boolean }>(context: AdultContext, scenes: readonly T[], prefix: string, draw: number) {
  const working = context.state.work.status === "working" && context.life.age < 65;
  const eligible = scenes.filter(scene => !scene.work || working);
  const recent = context.life.journal.filter(entry => entry.eventId?.startsWith(prefix + "-")).slice(0, 4);
  const fresh = eligible.filter(scene => !recent.some(entry => entry.eventId === prefix + "-" + scene.id));
  const pool = fresh.length ? fresh : eligible;
  return pool[Math.floor(draw * pool.length)];
}

function drinkScene(context: AdultContext, long: LongLife, closeFriend?: string) {
  const { state, draw } = context;
  const scene = selectScene(context, drinkScenes, "restaurant-night", draw(34063));
  const arrivedByCar = scene.out && long.transport?.kind === "car" && long.licenses?.includes("b");
  return event("restaurant-night-" + scene.id, scene.title,
    (closeFriend && scene.id === "restaurant" ? closeFriend + " t’invite au restaurant. " : "") + scene.story
      + (arrivedByCar ? " Tu es venu en voiture." : ""),
    decide(scene.soft, "Tu restes sobre et prends part au moment à ta façon.", { ties: 3 }),
    pay(scene.moderate + (arrivedByCar ? " et prévoir un retour accompagné" : ""), scene.price, "Tu prends un verre et t’arrêtes là.", {
      ties: 3, expense: "Sortie · un verre", resolve: () => ({ long: recordHabit(long, "alcohol", state.week, 1) }),
    }),
    pay(scene.more + (arrivedByCar ? " puis rentrer accompagné" : ""), scene.extra, "La dépense monte et la soirée te laisse fatigué.", {
      expense: "Sortie · plusieurs verres", well: -4, resolve: () => ({ long: recordHabit(long, "alcohol", state.week, 3) }),
    }),
    ...(arrivedByCar ? [pay("Boire puis reprendre le volant", scene.price + 7, "Tu prends un risque grave au retour.", {
      karma: -9, risk: "Risque d’accident",
      resolve: () => {
        const outcome = draw(817);
        const effect = { long: recordHabit(long, "alcohol", state.week, 3) };
        if (outcome < .06) return { ...effect, ended: "accident" as const, note: "Ton personnage est décédé dans un accident de la route.", well: -25 };
        if (outcome < .30) return { ...effect, cost: 460, label: "Soirée et frais après l’accident", note: "Un accident a interrompu le trajet. Tu dois gérer les frais et prendre du temps pour récupérer.", well: -18 };
        return { ...effect, note: "Tu es rentré cette fois. Conduire après avoir bu a exposé ton personnage et les autres à un danger." };
      },
    })] : []));
}

function smokeScene(context: AdultContext, long: LongLife) {
  const scene = selectScene(context, smokeScenes, "smoke-break", context.draw(34071));
  return event("smoke-break-" + scene.id, scene.title, scene.story,
    decide(scene.decline, scene.note, { ties: scene.ties, well: scene.well, stress: scene.stress, exertion: scene.exertion }),
    decide(scene.accept, "Tu acceptes la cigarette. Cette décision compte dans les habitudes du personnage.", {
      resolve: () => ({ long: recordHabit(long, "tobacco", context.state.week, 2) }),
    }),
    ...((long.tobacco ?? 0) >= 1 && (scene.id === "stop" || scene.id === "terrace")
      ? [pay("Acheter un paquet pour la semaine", 12, "La dépense apparaît au bilan.", {
        expense: "Achat de tabac", resolve: () => ({ long: recordHabit(long, "tobacco", context.state.week, 3) }),
      })] : []));
}
