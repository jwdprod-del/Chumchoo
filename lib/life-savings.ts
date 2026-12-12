import type { AdultLife, Entry } from "./life-adult";
import type { Life } from "./life-game";
import { longState, type LongLife } from "./life-long";

export const savingsProducts = {
  livret: { label: "Compte rémunéré", rate: .024 },
  life: { label: "Assurance vie", rate: .036 },
} as const;
export type SavingsKind = keyof typeof savingsProducts;
type Savings = { balance: number; monthly: number; interest: number };
export const emptySavings: Savings = { balance: 0, monthly: 0, interest: 0 };
export const savingsKinds = Object.keys(savingsProducts) as SavingsKind[];
export const maxMonthlySavings = 5000;
export type SavingsAccounts = Partial<Record<SavingsKind, Savings>>;

export function adjustSavings(life: Life, state: AdultLife, kind: SavingsKind, change: { monthly: number } | { withdrawal: number }): Life {
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  const long = longState(state.long);
  const account = long.savings?.[kind] ?? emptySavings;
  const withdraw = "withdrawal" in change ? change.withdrawal : 0;
  const monthly = "monthly" in change ? change.monthly : account.monthly;
  if (!Number.isSafeInteger(monthly) || monthly < 0 || monthly > maxMonthlySavings * 100
    || !Number.isSafeInteger(withdraw) || withdraw < 0 || withdraw > account.balance) return life;
  const entries = withdraw ? [...state.spend, { label: "Retrait · " + savingsProducts[kind].label, amount: withdraw / 100 }] : state.spend;
  return { ...life, cash: Math.round((life.cash + withdraw / 100) * 100) / 100, adult: {
    ...state, long: { ...long, savings: { ...long.savings, [kind]: { ...account, monthly, balance: account.balance - withdraw } } }, spend: entries,
  } };
}

export function settleSavings(long: LongLife, cash: number) {
  const entries: Entry[] = [];
  const notices: string[] = [];
  let available = Math.floor(cash * 100 + 1e-7);
  const savings = { ...long.savings };
  for (const kind of savingsKinds) {
    const account = savings[kind];
    if (!account) continue;
    const { label, rate } = savingsProducts[kind];
    const interest = Math.round(account.balance * ((1 + rate) ** (1 / 12) - 1));
    const deposit = account.monthly <= available ? account.monthly : 0;
    available -= deposit;
    savings[kind] = { ...account, balance: account.balance + interest + deposit, interest: account.interest + interest };
    if (deposit) entries.push({ label: "Versement · " + label, amount: -deposit / 100 });
    else if (account.monthly) notices.push("Versement sur « " + label + " » reporté, faute de solde suffisant.");
    if (interest) notices.push(label + " · " + (interest / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" }) + " d’intérêts crédités sur ton épargne.");
  }
  return { next: { ...long, savings }, entries, notices };
}
