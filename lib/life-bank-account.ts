import { rememberContact, servicePerson } from "./life-social-contacts";
import type { AdultLife } from "./life-adult";
import { banks } from "./life-bank";
import { weeksPerMonth } from "./life-calendar";
import { transportAfterVehicleChange } from "./life-commute";
import { furnitureCatalog, tradeFurniture } from "./life-furniture";
import type { Life } from "./life-game";
import { starterMotel } from "./life-housing";
import { debtLimit, longState } from "./life-long";
import { propertyName, propertySale } from "./life-property";
import { emptySavings, savingsKinds, savingsProducts } from "./life-savings";
import { hash } from "./life-social";
import { sellVehicle, ownsVehicle } from "./life-vehicles";

export type Banking = {
  bank: typeof banks[number]["id"];
  warningMonth?: number;
  offerMonth?: number;
  chargesSeen?: boolean;
  letters?: number;
  due?: number;
  endingSeen?: boolean;
};
export type BankNotice = "overdraft" | "agios" | "letter" | "seizure" | "investment";
export const investmentThreshold = 5000;
export const warningThreshold = -3000;
export const agiosRate = .02;

export function accountBank(state: AdultLife) {
  return banks.find(bank => bank.id === state.banking?.bank) ?? banks[0];
}

export function bankPortrait(life: Life, state: AdultLife, enforcement = false) {
  const index = banks.indexOf(accountBank(state));
  return enforcement ? 8 + hash(life.seed ^ Math.imul((state.banking?.letters ?? 0) + 1, 7369)) % 4
    : index + 4 * (hash(life.seed ^ 2291) % 2);
}

export const adviserNames = ["Camille", "Romain", "Maya", "Émile", "Marc", "Léonie", "Nassim", "Alice"];
export const enforcementNames = ["Mme Vautrin", "M. Bresson", "Mme Delambre", "M. Caron"];

export function bankContact(life: Life, state: AdultLife, enforcement = false) {
  const portrait = bankPortrait(life, state, enforcement);
  const name = enforcement ? enforcementNames[portrait - 8] : adviserNames[portrait];
  return servicePerson(life.seed, portrait, name, state.week);
}

export function chooseBank(life: Life, state: AdultLife, bank: Banking["bank"]): Life {
  if (!banks.some(option => option.id === bank) || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  const next = { ...state, banking: { ...state.banking, bank } };
  return { ...life, adult: { ...next, social: rememberContact(state.social, bankContact(life, next), state.week, "bank") } };
}

export function bankNotice(cash: number, state: AdultLife): BankNotice | undefined {
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || state.week === 0) return;
  const account = state.banking;
  const month = Math.floor(state.week / weeksPerMonth);
  if (cash <= debtLimit) {
    if (!account?.chargesSeen) return "agios";
    if (state.week >= (account.due ?? 0)) return (account.letters ?? 0) >= 3 ? "seizure" : "letter";
    return;
  }
  if (cash <= warningThreshold && account?.warningMonth !== month) return "overdraft";
  if (cash >= investmentThreshold && (account?.offerMonth === undefined || month - account.offerMonth >= 6)) return "investment";
}

export function clearCollection(cash: number, account?: Banking): Banking | undefined {
  if (!account || cash <= debtLimit || !account.chargesSeen) return account;
  return { ...account, chargesSeen: undefined, letters: undefined, due: undefined };
}

export function bankAgios(cash: number) {
  return cash <= debtLimit ? Math.round(-cash * agiosRate * 100) / 100 : 0;
}

export function settleCollection(life: Life, state: AdultLife) {
  let next = life;
  let adult = state;
  const recovered = () => next.cash > debtLimit;
  const long = longState(state.long);
  for (const kind of savingsKinds) {
    const account = adult.long?.savings?.[kind] ?? emptySavings;
    const cents = kind === "pel" ? account.balance : Math.min(account.balance, Math.round(debtLimit * 100 + 1 - next.cash * 100));
    if (recovered() || cents <= 0) continue;
    const current = longState(adult.long);
    adult = { ...adult, spend: [...adult.spend, { label: "Saisie sur épargne · " + savingsProducts[kind].label, amount: cents / 100 }],
      long: { ...current, savings: { ...current.savings, [kind]: { ...account, monthly: 0, balance: account.balance - cents } } } };
    next = { ...next, cash: Math.round(next.cash * 100 + cents) / 100, adult };
  }
  for (const id of long.furniture ?? []) {
    if (recovered()) break;
    if (!furnitureCatalog[id]?.resale) continue;
    const updated = tradeFurniture(next, adult, id, "sell");
    if (updated.adult && updated !== next) {
      next = updated;
      adult = updated.adult;
    }
  }
  if (!recovered() && ownsVehicle(adult.long?.transport)) {
    const updated = sellVehicle(next, adult, true);
    if (updated.adult && updated !== next) {
      next = updated;
      adult = updated.adult;
    }
  }
  const properties = (long.investments ?? []).map(item => ({ home: item.home, investment: item.id }));
  const holdings = long.home ? [...properties, { home: long.home, investment: undefined }] : properties;
  for (const { home, investment } of holdings) {
    if (recovered()) break;
    const sale = propertySale(next, adult, home);
    if (sale.gain <= 0) continue;
    const current = longState(adult.long);
    const remaining = investment === undefined
      ? { ...current, home: undefined, rental: undefined }
      : { ...current, investments: current.investments?.filter(item => item.id !== investment) };
    const route = investment === undefined
      ? transportAfterVehicleChange(next, { ...adult, long: remaining }, remaining.transport)
      : {};
    adult = { ...adult, long: { ...remaining, ...route }, spend: [...adult.spend,
      { label: "Saisie · " + propertyName(home), amount: sale.price },
      { label: "Frais et solde du crédit immobilier", amount: -sale.fees - sale.balance }] };
    next = { ...next, rent: investment === undefined ? starterMotel.rent : next.rent, cash: next.cash + sale.gain, adult };
  }
  adult = { ...adult, spend: adult.spend.map((entry, index) => index >= state.spend.length && entry.label.startsWith("Revente · ")
    ? { ...entry, label: entry.label.replace("Revente · ", "Saisie · ") } : entry) };
  const summary = next.cash - life.cash;
  const note = recovered() ? (summary > 0 ? "La vente de biens et les prélèvements ont réduit ton découvert au-dessus du seuil de relance." : "Ton solde est revenu au-dessus du seuil de relance.")
    : "Après les relances et la saisie des biens revendables, le solde reste au seuil critique. Ton personnage perd son logement et se retrouve à la rue.";
  return { ...next, adult: { ...adult, banking: clearCollection(next.cash, adult.banking),
    ended: recovered() ? undefined : "debt" as const, ending: recovered() ? undefined : note },
    journal: [{ age: life.age, week: state.week, event: "Saisie pour découvert", note, change: summary, pivotal: true }, ...next.journal] };
}

export function resolveBankNotice(life: Life, state: AdultLife, action: "dismiss" | "review" | "collect"): Life {
  const notice = bankNotice(life.cash, state);
  if (!notice || (notice === "seizure" && action === "dismiss")) return life;
  if (notice === "seizure" && action === "collect") return settleCollection(life, state);
  const month = Math.floor(state.week / weeksPerMonth);
  const account = { bank: accountBank(state).id, ...state.banking };
  if (notice === "investment") account.offerMonth = month;
  if (notice === "overdraft") account.warningMonth = month;
  if (notice === "agios") {
    account.chargesSeen = true;
    account.due = state.week + 1;
  }
  if (notice === "letter") {
    account.letters = (account.letters ?? 0) + 1;
    account.due = state.week + (action === "review" ? 6 : 4);
  }
  const enforcement = notice === "letter" || notice === "seizure";
  return { ...life, adult: { ...state, banking: account, social: rememberContact(state.social, bankContact(life, state, enforcement),
    state.week, enforcement ? "enforcement" : "bank", action === "review") } };
}
