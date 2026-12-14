import { availableHouseholdIncome } from "./life-household-budget";
import { skillBonus } from "./life-training";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import type { Home, LongLife } from "./life-long";
import { weeksPerMonth } from "./life-calendar";
import { partnerSalary, sharesHousehold, hash } from "./life-social";
import { annuityFactor, startCredit } from "./life-credit";

const properties = [
  ["Studio sous les toits", "1 pièce", 23, 64000, 57],
  ["Appartement deux pièces", "2 pièces", 42, 92000, 76],
  ["Appartement avec balcon", "3 pièces", 64, 144000, 104],
  ["Duplex avec terrasse", "4 pièces", 91, 214000, 132],
  ["Petite maison de ville", "3 pièces", 66, 122000, 88],
  ["Longère en pierre", "4 pièces", 96, 169000, 115],
  ["Maison à colombages", "5 pièces", 120, 229000, 152],
  ["Chalet de montagne", "4 pièces", 82, 189000, 141],
  ["Maison familiale de plain-pied", "5 pièces", 112, 256000, 147],
  ["Villa avec piscine", "6 pièces", 156, 365000, 264],
  ["Manoir en briques", "9 pièces", 277, 485000, 397],
  ["Petit château avec parc", "14 pièces", 493, 715000, 680],
  ["Appartement miteux à rafraîchir", "2 pièces", 33, 32500, 128],
  ["Maison en ruine à rénover", "4 pièces", 79, 29000, 325],
  ["Studio au rez-de-chaussée", "1 pièce", 19, 46500, 56],
  ["Ancien atelier avec cour", "3 pièces", 50, 78500, 145],
  ["Maison mitoyenne à retaper", "4 pièces", 86, 85500, 190],
  ["Appartement dans une résidence récente", "4 pièces", 89, 190000, 128],
  ["Grande maison divisée en deux", "7 pièces", 169, 308000, 219],
  ["Loft dans une ancienne manufacture", "5 pièces", 119, 264000, 183],
] as const;

export const mortgageRate = .035 / 12;
const roundHundred = (amount: number) => Math.round(amount / 100) * 100;
export function householdIncome(life: Life, state: AdultLife) {
  const partner = state.social?.partner;
  const solo = life.age >= 65 ? Math.round(life.pay * .7) : state.work.status === "working" ? life.pay + skillBonus(life.skills) : 0;
  return solo + (partner && sharesHousehold(partner) ? partnerSalary(partner.person) : 0);
}

export function marketListings(life: Life, state: AdultLife) {
  const month = Math.floor(state.week / weeksPerMonth);
  const area = 0.82 + (hash(life.seed ^ 82689) % 35) / 100;
  return properties.map(([title, rooms, areaSqm, basePrice, upkeep], id) => {
    const market = 0.91 + (hash(life.seed ^ Math.imul(id + 1, 82721) ^ Math.imul(month + 1, 82723)) % 19) / 100;
    return { id, title, rooms, area: areaSqm, upkeep: Math.round(upkeep * area * market), price: roundHundred(basePrice * area * market) };
  }).sort((a, b) => a.price - b.price);
}

export type Listing = ReturnType<typeof marketListings>[number];

export function financeListing(life: Life, state: AdultLife, listing: Listing) {
  const fees = roundHundred(listing.price * .07);
  const down = roundHundred(listing.price * .10);
  const principal = listing.price - down;
  const income = availableHouseholdIncome(life, state);
  const rentalDebt = (state.long?.investments ?? []).reduce((total, item) => total + (item.home.remaining ? item.home.payment : 0), 0);
  const otherPayments = rentalDebt + (state.long?.home?.remaining ? state.long.home.payment : 0) + (state.long?.transport?.remaining ? state.long.transport.payment ?? 125 : 0)
    + (state.long?.personalLoans ?? []).reduce((sum, item) => sum + item.payment, 0);
  const terms = [240, 300, 360].map(months => startCredit(principal, months, mortgageRate + (months - 240) * .000002));
  const credit = terms.find(term => term.payment + otherPayments <= income * .36) ?? terms[terms.length - 1];
  return {
    fees, down, credit, payment: credit.payment, months: credit.remaining,
    cashPrice: listing.price + fees, loanUpfront: down + fees,
    cashEligible: life.cash >= listing.price + fees,
    loanEligible: life.cash >= down + fees && credit.payment + otherPayments <= income * .36,
  };
}

export function propertySale(life: Life, state: AdultLife, home: Home) {
  const price = marketListings(life, state).find(listing => listing.id === home.listing)?.price ?? home.price;
  const fees = roundHundred(price * .04);
  const balance = home.balance ?? Math.round(home.payment * annuityFactor(home.remaining, mortgageRate));
  return { price, fees, balance, gain: price - fees - balance };
}

export function rentalListings(life: Life, state: AdultLife) {
  const income = householdIncome(life, state);
  return [
    { title: "Chambre en colocation", rent: Math.max(175, Math.round(Math.max(650, income) * .20)), maxIncome: 2800 },
    { title: "Studio à loyer modéré", rent: Math.max(235, Math.round(Math.max(650, income) * .25)), maxIncome: 2500 },
    { title: "Appartement familial à loyer modéré", rent: Math.max(315, Math.round(Math.max(650, income) * .28)), maxIncome: 3400 },
  ].map((item, id) => ({ ...item, id, eligible: income <= item.maxIncome }));
}

export type PropertyAction = { kind: "sell" } | { kind: "let-home" }
  | { kind: "sell-investment"; id: string } | { kind: "occupy"; id: string }
  | { kind: "cash" | "loan" | "rent"; id: number; investment?: boolean };

export function tradeProperty(life: Life, state: AdultLife, long: LongLife, action: PropertyAction): Life {
  if (state.ended || state.justice?.case?.stage === "custody") return life;
  if (action.kind === "let-home") {
    if (!long.home || (long.investments?.length ?? 0) >= 5) return life;
    const home = long.home;
    const id = "primary-" + state.week + "-" + (home.listing ?? 0);
    if (long.investments?.some(item => item.id === id)) return life;
    return { ...life, adult: { ...state, long: { ...long, home: undefined, investments: [...(long.investments ?? []), { id, home }] } } };
  }
  if (action.kind === "occupy") {
    const property = long.investments?.find(item => item.id === action.id);
    if (!property || property.tenant || long.care === "residence") return life;
    const investments = (long.investments ?? []).filter(item => item.id !== action.id);
    if (long.home) investments.push({ id: property.id, home: long.home });
    return { ...life, adult: { ...state, long: { ...long, home: property.home, investments } } };
  }
  if (action.kind === "sell" || action.kind === "sell-investment") {
    const home = action.kind === "sell" ? long.home : long.investments?.find(item => item.id === action.id)?.home;
    if (!home) return life;
    const sale = propertySale(life, state, home);
    if (life.cash + sale.gain < 0) return life;
    const spend = [...state.spend, { label: "Vente immobilière", amount: sale.price }, { label: "Frais de vente", amount: -sale.fees }];
    if (sale.balance) spend.push({ label: "Remboursement du prêt immobilier", amount: -sale.balance });
    return { ...life, cash: life.cash + sale.gain, adult: { ...state, spend, long: { ...long, ...(action.kind === "sell" ? { home: undefined } : { investments: long.investments?.filter(item => item.id !== action.id) }) } } };
  }
  if (action.kind === "rent") {
    if (long.home || long.care === "residence") return life;
    const rental = rentalListings(life, state).find(item => item.id === action.id);
    if (!rental?.eligible || life.cash < 90 || long.rental === rental.title) return life;
    return { ...life, rent: rental.rent, cash: life.cash - 90, adult: { ...state, long: { ...long, rental: rental.title },
      spend: [...state.spend, { label: "Installation · " + rental.title, amount: -90 }] } };
  }
  if (action.kind !== "cash" && action.kind !== "loan") return life;
  const investment = Boolean(action.investment);
  if (investment && (long.investments?.length ?? 0) >= 5 || !investment && (long.home || long.care === "residence")) return life;
  const id = "let-" + state.week + "-" + action.id;
  if (investment && long.investments?.some(item => item.id === id)) return life;
  const listing = marketListings(life, state).find(item => item.id === action.id);
  if (!listing) return life;
  const plan = financeListing(life, state, listing);
  const loan = action.kind === "loan";
  if (loan ? !plan.loanEligible : !plan.cashEligible) return life;
  const initial = loan ? plan.down : listing.price;
  const home = { listing: listing.id, price: listing.price, upkeep: listing.upkeep,
    ...(loan ? plan.credit : { remaining: 0, payment: 0, balance: 0 }) };
  const spend = [...state.spend,
    { label: loan ? "Apport immobilier" : "Achat immobilier comptant", amount: -initial },
    { label: "Frais d’achat immobilier", amount: -plan.fees },
  ];
  return { ...life, cash: life.cash - initial - plan.fees, adult: { ...state, spend, long: { ...long, ...(investment ? { investments: [...(long.investments ?? []), { id, home }] } : { home }) } } };
}

export function propertyName(home: Home) {
  return home.listing === undefined ? "Ton logement" : properties[home.listing]?.[0] ?? "Ton logement";
}
