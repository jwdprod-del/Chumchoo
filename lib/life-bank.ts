import { previewExpenses, type AdultLife } from "./life-adult";
import { startCredit, settleInstallment } from "./life-credit";
import type { Life } from "./life-game";
import { inCustody } from "./life-justice";
import { longState, retirementAge } from "./life-long";
import { partnerSalary, sharesHousehold } from "./life-social";
import { skillBonus } from "./life-training";

export const banks = [
  { id: "tilleuls", name: "Caisse des Tilleuls", rate: .048, maximum: 2400, months: 12, margin: .52, floor: 150 },
  { id: "horizon", name: "Banque Horizon", rate: .069, maximum: 6000, months: 24, margin: .65, floor: 110 },
  { id: "passerelle", name: "Crédit Passerelle", rate: .105, maximum: 3900, months: 18, margin: .77, floor: 65 },
] as const;

export function assessBank(life: Life, state: AdultLife, id: string, amount: number) {
  const bank = banks.find(item => item.id === id);
  if (!bank || !Number.isInteger(amount) || amount < 200 || amount > bank.maximum) return;
  const budget = previewExpenses(life);
  const spend = -budget.charges.reduce((sum, line) => sum + line.amount, 0)
    - budget.posted.reduce((sum, line) => sum + (line.label === "Menus et courses du mois" ? line.amount : 0), 0);
  const partner = state.social?.partner;
  const partnerIncome = partner && sharesHousehold(partner) ? partnerSalary(partner.person) : 0;
  const income = life.age >= retirementAge ? Math.round(life.pay * .7)
    : state.work.status === "working" ? life.pay + skillBonus(life.skills) : 0;
  const available = income + partnerIncome - spend;
  const debt = Math.max(0, -life.cash);
  const cap = Math.max(0, Math.min(available - bank.floor, available * bank.margin));
  const terms = startCredit(amount, bank.months, bank.rate / 12);
  let outstanding = terms;
  let total = 0;
  for (let i = 0; i < bank.months && outstanding.remaining > 0; i++) {
    const installment = settleInstallment(outstanding);
    total += installment.payment;
    outstanding = installment.next;
  }
  const reason = !income && !partnerIncome ? "La banque demande un revenu régulier dans le jeu."
    : debt > bank.floor * 3 ? "Le découvert actuel est trop élevé pour cette banque."
    : terms.payment > cap ? "Après tes charges et crédits en cours, la réserve mensuelle est trop faible pour cette échéance."
    : undefined;
  return { bank, terms, available, cap, total, reason };
}

export function takeBankCredit(life: Life, state: AdultLife, id: string, amount: number): Life {
  if (state.ended || state.adventure || inCustody(state)) return life;
  const long = longState(state.long);
  const offer = assessBank(life, state, id, amount);
  if (!offer || offer.reason || long.bankCreditWeek === state.week) return life;
  const loan = { ...offer.terms, id: "bank-" + id + "-" + state.week, lender: offer.bank.name };
  return { ...life, cash: life.cash + amount, adult: { ...state,
    spend: [...state.spend, { label: "Crédit reçu · " + offer.bank.name, amount }],
    long: { ...long, bankCreditWeek: state.week, personalLoans: [...(long.personalLoans ?? []), loan] } } };
}
