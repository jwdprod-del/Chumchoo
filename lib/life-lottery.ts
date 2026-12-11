import { recordHabit } from "./life-habits";
import { longState } from "./life-long";
import { hash } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export const lotteryNumbers = Array.from({ length: 12 }, (_, index) => index + 1);
export const lotteryCost = 3;
export const lotteryJackpot = 100_000;
export type LotteryTicket = { numbers: number[]; week: number };

export function parseLotteryNumbers(value: string) {
  if (!/^\d{1,2},\d{1,2},\d{1,2}$/.test(value)) return;
  const numbers = value.split(",").map(Number);
  if (new Set(numbers).size !== 3 || numbers.some(number => !lotteryNumbers.includes(number))) return;
  return numbers.sort((a, b) => a - b);
}

export function lotteryDraw(numbers: number[], roll: number, seed: number) {
  const matches = roll === 0 ? 3 : roll < 20 ? 2 : roll < 55 ? 1 : 0;
  const mix = (a: number, b: number) => hash(seed ^ a) - hash(seed ^ b);
  const others = lotteryNumbers.filter(number => !numbers.includes(number)).sort(mix);
  return {
    numbers: [...[...numbers].sort(mix).slice(0, matches), ...others.slice(0, 3 - matches)].sort((a, b) => a - b),
    prize: matches === 3 ? lotteryJackpot : matches === 2 ? 15 : 0,
  };
}

const format = new Intl.NumberFormat("fr-FR");
const show = (numbers: number[]) => numbers.join(" · ");

export function dueLottery(life: AdultContext["life"], state: AdultContext["state"]) {
  const ticket = state.long?.lotteryTicket;
  if (!ticket || state.week <= ticket.week) return;
  const seed = hash(life.seed ^ Math.imul(ticket.week + 1, 34781));
  return { ticket, result: lotteryDraw(ticket.numbers, seed % 100, hash(seed ^ 34783)) };
}

export function lotteryResult({ life, state }: AdultContext) {
  const draw = dueLottery(life, state);
  if (!draw) return;
  const { ticket, result } = draw;
  return event("lottery-result", "Les résultats du loto", "Ta grille : " + show(ticket.numbers) + ". Tirage : " + show(result.numbers) + ". "
    + (result.prize ? "Gain fictif : " + format.format(result.prize) + " €." : "Cette grille ne rapporte rien."),
  decide("Consulter le résultat", result.prize ? "Ton gain de " + format.format(result.prize) + " € entre dans ton budget." : "Ton ticket ne rapporte aucun gain.", {
    resolve: () => ({ long: { lotteryTicket: undefined }, income: result.prize, label: "Gain du loto fictif" }),
  }));
}

export function lotteryOffer({ state, draw }: AdultContext) {
  const long = longState(state.long);
  const { week, recent } = state;
  const regularly = (long.gambling ?? 0) >= 3;
  if (week < 8 || long.lotteryTicket || recent.slice(0, 5).includes("lottery-offer") || week !== 8 && draw(34789) >= (regularly ? .12 : .079)) return;
  return event("lottery-offer", "Un ticket de loto ?", (regularly ? "En passant au kiosque, tu repenses aux dernières grilles."
    : "En passant au kiosque, tu vois les grilles du prochain tirage.") + " Tu peux choisir trois numéros. Dans le jeu, une grille a une chance sur 100 de gagner le gros lot de "
    + format.format(lotteryJackpot) + " €. Le tirage a lieu dans quelques jours, au prochain tour.",
    pay("Choisir mes numéros", lotteryCost, "Ta grille est enregistrée. Le résultat sera annoncé au tour suivant.", {
      numberPrompt: true, expense: "Ticket de loto fictif",
      resolve: (_, value) => {
        const numbers = parseLotteryNumbers(value);
        return numbers ? { long: { ...recordHabit(long, "gambling", week, 2), lotteryTicket: { numbers, week } } } : {};
      },
    }),
    decide("Passer mon chemin", "Tu gardes ton argent pour le reste de la semaine."));
}
