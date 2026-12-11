import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import type { Home, LongLife } from "./life-long";
import { weeksPerMonth } from "./life-calendar";
import { partnerSalary, sharesHousehold, hash } from "./life-social";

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
] as const;

const months = 240;
const monthlyRate = .035 / 12;
const annuityFactor = (term: number) => (1 - (1 + monthlyRate) ** -term) / monthlyRate;
const roundHundred = (amount: number) => Math.round(amount / 100) * 100;

export function marketListings(life: Life, state: AdultLife) {
  const month = Math.floor(state.week / weeksPerMonth);
  const area = 0.82 + (hash(life.seed ^ 82689) % 35) / 100;
  return properties.map(([title, rooms, areaSqm, basePrice, upkeep], id) => {
    const market = 0.91 + (hash(life.seed ^ Math.imul(id + 1, 82721) ^ Math.imul(month + 1, 82723)) % 19) / 100;
    return { id, title, rooms, area: areaSqm, upkeep, price: roundHundred(basePrice * area * market) };
  }).sort((a, b) => a.price - b.price);
}

export type Listing = ReturnType<typeof marketListings>[number];

export function financeListing(life: Life, state: AdultLife, listing: Listing) {
  const fees = roundHundred(listing.price * .07);
  const down = roundHundred(listing.price * .10);
  const principal = listing.price - down;
  const payment = Math.ceil(principal / annuityFactor(months));
  const partner = state.social?.partner;
  const income = (state.work.status === "working" ? life.pay : 0)
    + (partner && sharesHousehold(partner) ? partnerSalary(partner.person) : 0);
  return {
    fees, down, principal, payment, months,
    cashPrice: listing.price + fees, loanUpfront: down + fees,
    cashEligible: life.cash >= listing.price + fees,
    loanEligible: life.cash >= down + fees && payment <= income * .36,
  };
}

export function propertySale(life: Life, state: AdultLife, home: Home) {
  const price = marketListings(life, state).find(listing => listing.id === home.listing)?.price ?? home.price;
  const fees = roundHundred(price * .04);
  const balance = home.balance ?? Math.round(home.payment * annuityFactor(home.remaining));
  return { price, fees, balance, gain: price - fees - balance };
}

export function mortgageMonth(home: Home) {
  const remaining = home.remaining - 1;
  if (home.balance === undefined) return { payment: home.payment, nextHome: { ...home, remaining } };
  const due = Math.round(home.balance * (1 + monthlyRate));
  const payment = remaining === 0 ? due : Math.min(due, home.payment);
  const balance = due - payment;
  return { payment, nextHome: { ...home, remaining: balance ? remaining : 0, balance } };
}

export type PropertyAction = { kind: "sell" } | { kind: "cash" | "loan"; id: number };

export function tradeProperty(life: Life, state: AdultLife, long: LongLife, action: PropertyAction): Life {
  if (state.ended || state.justice?.case?.stage === "custody") return life;
  if (action.kind === "sell") {
    if (!long.home) return life;
    const sale = propertySale(life, state, long.home);
    if (life.cash + sale.gain < 0) return life;
    const spend = [...state.spend, { label: "Vente immobilière", amount: sale.price }, { label: "Frais de vente", amount: -sale.fees }];
    if (sale.balance) spend.push({ label: "Remboursement du prêt immobilier", amount: -sale.balance });
    return { ...life, cash: life.cash + sale.gain, adult: { ...state, spend, long: { ...long, home: undefined } } };
  }
  if (long.home || long.care === "residence") return life;
  const listing = marketListings(life, state).find(item => item.id === action.id);
  if (!listing) return life;
  const plan = financeListing(life, state, listing);
  const loan = action.kind === "loan";
  if (loan ? !plan.loanEligible : !plan.cashEligible) return life;
  const initial = loan ? plan.down : listing.price;
  const home = { listing: listing.id, price: listing.price, upkeep: listing.upkeep,
    remaining: loan ? plan.months : 0, payment: loan ? plan.payment : 0, balance: loan ? plan.principal : 0 };
  const spend = [...state.spend,
    { label: loan ? "Apport immobilier" : "Achat immobilier comptant", amount: -initial },
    { label: "Frais d’achat immobilier", amount: -plan.fees },
  ];
  return { ...life, cash: life.cash - initial - plan.fees, adult: { ...state, spend, long: { ...long, home } } };
}

export function propertyName(home: Home) {
  return home.listing === undefined ? "Ton logement" : properties[home.listing]?.[0] ?? "Ton logement";
}
