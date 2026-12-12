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
  if (!recent.slice(0, 4).includes("restaurant-night") && draw(34061) < .11) {
    const settings = [
      closeFriend ? closeFriend + " t’invite au restaurant." : "Une connaissance t’invite au restaurant.",
      "Après le repas, le groupe propose de prolonger la soirée dans un bar.",
      "Quelqu’un fête son anniversaire. Une nouvelle tournée circule.",
    ];
    const arrivedByCar = long.transport?.kind === "car" && long.licenses?.includes("b");
    return event("restaurant-night", "Une soirée qui se prolonge",
      settings[Math.floor(draw(34063) * settings.length)] + (arrivedByCar ? " Tu es venu en voiture." : ""),
      decide("Rester sobre et rentrer à mon rythme", "Tu passes un moment avec le groupe et rentres sobre.", { ties: 3 }),
      pay("Prendre un verre et prévoir un retour accompagné", 15, "Tu partages un verre et prévois ton retour.", {
        ties: 3, expense: "Sortie au restaurant · un verre", resolve: () => ({ long: recordHabit(long, "alcohol", week, 1) }),
      }),
      pay("Enchaîner les verres puis rentrer accompagné", 39, "Tu rentres ivre et la soirée pèse sur ton budget.", {
        expense: "Sortie au restaurant · plusieurs verres", well: -4, resolve: () => ({ long: recordHabit(long, "alcohol", week, 3) }),
      }),
      ...(arrivedByCar ? [pay("Boire puis reprendre le volant", 22, "Tu as pris un risque grave au retour.", {
        karma: -9, risk: "Risque d’accident",
        resolve: () => {
          const outcome = draw(817);
          const effect = { long: recordHabit(long, "alcohol", week, 3) };
          if (outcome < .06) return { ...effect, ended: "accident" as const, note: "Ton personnage est décédé dans un accident de la route.", well: -25 };
          if (outcome < .30) return { ...effect, cost: 460, label: "Soirée et frais après l’accident", note: "Un accident a interrompu le trajet. Tu dois gérer les frais et prendre du temps pour récupérer.", well: -18 };
          return { ...effect, note: "Tu es rentré cette fois. Conduire après avoir bu a exposé ton personnage et les autres à un danger." };
        },
      })] : []));
  }
  if (!recent.slice(0, 4).includes("smoke-break") && draw(34067) < .09) {
    const working = state.work.status === "working" && context.life.age < 65;
    return event("smoke-break", working ? "La pause devant le bâtiment" : "Un moment en terrasse",
      (working ? "Pendant une pause, une personne avec qui tu travailles sort prendre l’air."
        : "Une personne de ton entourage prend l’air après le café.") + " Elle te propose une cigarette.",
      decide("Refuser et rester discuter", "Vous continuez à parler pendant la pause.", { ties: 2 }),
      decide("Accepter une cigarette", "Tu fumes pendant la pause.", { resolve: () => ({ long: recordHabit(long, "tobacco", week, 2) }) }),
      pay("Acheter un paquet pour la semaine", 12, "La dépense est inscrite dans le bilan.", {
        expense: "Achat de tabac", resolve: () => ({ long: recordHabit(long, "tobacco", week, 3) }),
      }));
  }
}
