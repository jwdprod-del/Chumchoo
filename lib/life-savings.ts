import type { AdultLife, Entry } from "./life-adult";
import type { Life } from "./life-game";
import { hash } from "./life-social";
import { longState, type LongLife } from "./life-long";

export const savingsProducts = {
  livret: { label: "Livret A", rate: .015, cap: 2000, risk: "Taux fixe et capital stable dans le jeu." },
  pel: { label: "Plan d’épargne logement (PEL)", rate: .020, cap: 5000, risk: "Taux fixe dans le jeu. Tout retrait ferme le plan." },
  life: { label: "Assurance vie", rate: .025, cap: 10000, risk: "Rendement fixe et retraits libres dans cette simulation." },
  crypto: { label: "LuciCoin", rate: null, cap: null, risk: "Monnaie fictive. Le cours peut fortement monter, baisser ou tomber à zéro. Perte totale possible." },
} as const;
export type SavingsKind = keyof typeof savingsProducts;
type Savings = { balance: number; monthly: number; interest: number; balanceMonths?: number };
export const emptySavings: Savings = { balance: 0, monthly: 0, interest: 0 };
export const savingsKinds = Object.keys(savingsProducts) as SavingsKind[];
export const maxMonthlySavings = 5000;
export type SavingsAccounts = Partial<Record<SavingsKind, Savings>>;

export function savingsRoom(kind: SavingsKind, balance: number) {
  const { cap } = savingsProducts[kind];
  return cap === null ? Infinity : Math.max(0, cap * 100 - balance);
}

export function adjustSavings(life: Life, state: AdultLife, kind: SavingsKind, change: { monthly: number } | { withdrawal: number } | { deposit: number }): Life {
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  const long = longState(state.long);
  const account = long.savings?.[kind] ?? emptySavings;
  const withdraw = "withdrawal" in change ? change.withdrawal : 0;
  const deposit = "deposit" in change ? change.deposit : 0;
  const monthly = "monthly" in change ? change.monthly : account.monthly;
  if (!Number.isSafeInteger(monthly) || monthly < 0 || monthly > maxMonthlySavings * 100
    || !Number.isSafeInteger(deposit) || deposit < 0 || deposit > savingsRoom(kind, account.balance) || deposit > Math.max(0, Math.floor(life.cash * 100 + 1e-7))
    || !Number.isSafeInteger(withdraw) || withdraw < 0 || withdraw > account.balance) return life;
  const balance = kind === "pel" && withdraw ? 0 : account.balance + deposit - withdraw;
  const released = kind === "pel" && withdraw ? account.balance : withdraw;
  const movement = released - deposit;
  const name = savingsProducts[kind].label;
  const entries = movement ? [...state.spend, { label: (movement > 0 ? "Retrait · " : "Dépôt · ") + name, amount: movement / 100 }] : state.spend;
  return { ...life, cash: Math.round(life.cash * 100 + movement) / 100, adult: {
    ...state, long: { ...long, savings: { ...long.savings, [kind]: { ...account, monthly: kind === "pel" && withdraw ? 0 : monthly, balanceMonths: kind === "pel" && withdraw ? 0 : account.balanceMonths, balance } } }, spend: entries,
  } };
}

export function settleSavings(long: LongLife, cash: number, seed: number, month: number) {
  const entries: Entry[] = [];
  const notices: string[] = [];
  let available = Math.floor(cash * 100 + 1e-7);
  const savings = { ...long.savings };
  for (const kind of savingsKinds) {
    const account = savings[kind];
    if (!account) continue;
    const { label, rate } = savingsProducts[kind];
    const draw = hash(seed ^ Math.imul(month, 93629)) / 4294967296;
    const growth = rate === null ? (draw < .035 ? -1 : (draw - .51) * .68) : 0;
    const annualClosing = month % 12 === 0;
    const balanceMonths = (account.balanceMonths ?? 0) + account.balance;
    const interest = rate === null ? Math.round(account.balance * growth) : annualClosing
      ? Math.min(savingsRoom(kind, account.balance), Math.round(balanceMonths / 12 * rate)) : 0;
    const balance = account.balance + interest;
    const room = savingsRoom(kind, balance);
    const scheduled = Math.min(account.monthly, room);
    const deposit = growth > -1 && scheduled <= available ? scheduled : 0;
    available -= deposit;
    savings[kind] = { ...account, balance: balance + deposit, monthly: growth === -1 ? 0 : account.monthly,
      interest: account.interest + interest, balanceMonths: annualClosing || rate === null ? 0 : balanceMonths };
    if (deposit) entries.push({ label: "Versement · " + label, amount: -deposit / 100 });
    if (growth > -1 && account.monthly > room && scheduled <= available + deposit) notices.push("Versement limité par le plafond de « " + label + " ».");
    else if (growth > -1 && scheduled > available + deposit) notices.push("Versement sur « " + label + " » reporté, faute de solde suffisant.");
    if (interest) {
      const amount = (interest / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR", signDisplay: "always" });
      notices.push(label + " · " + amount + (rate !== null ? " d’intérêts annuels crédités." : growth === -1 ? " · effondrement du cours. Le placement est perdu et les versements s’arrêtent." : " · variation du cours."));
    }
  }
  return { next: { ...long, savings }, entries, notices };
}
