import type { AdultLife } from "./life-adult";
import { startCredit, settleInstallment } from "./life-credit";
import type { Life } from "./life-game";
import { debtLimit, longState } from "./life-long";

export const rescueLender = "Crédit Relance";
export const rescueRate = .24;
const rescueMonths = 36;

export function debtRescueDue(cash: number, state: AdultLife) {
  return cash <= debtLimit && !state.debtRescueUsed && (!state.ended || state.ended === "debt");
}

export function debtRescueOffer(life: Life, state: AdultLife) {
  if (!debtRescueDue(life.cash, state)) return;
  const amount = Math.ceil(-life.cash);
  const terms = startCredit(amount, rescueMonths, rescueRate / 12);
  let outstanding = terms;
  let total = 0;
  while (outstanding.remaining > 0) {
    const installment = settleInstallment(outstanding);
    total += installment.payment;
    outstanding = installment.next;
  }
  return { amount, terms, total };
}

export function resolveDebtRescue(life: Life, state: AdultLife, accepted: boolean): Life {
  const offer = debtRescueOffer(life, state);
  if (!offer) return life;
  if (!accepted) return { ...life, adult: { ...state, debtRescueUsed: true, ended: "debt",
    ending: "Perte du logement après avoir refusé le crédit d’urgence" } };
  const long = longState(state.long);
  const amount = offer.amount;
  const loan = { ...offer.terms, id: "debt-rescue", lender: rescueLender };
  return { ...life, cash: life.cash + amount, adult: { ...state, debtRescueUsed: true, ended: undefined, ending: undefined,
    spend: [...state.spend, { label: "Crédit d’urgence · " + rescueLender, amount }],
    long: { ...long, negativeMonths: 0, personalLoans: [...(long.personalLoans ?? []), loan] } },
    journal: [{ age: life.age, week: state.week, event: "Crédit d’urgence", note: "Tu rembourses ton découvert et commences un crédit sur 36 mois.", change: amount, pivotal: true }, ...life.journal] };
}
