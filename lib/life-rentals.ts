import { weeksPerYear } from "./life-calendar";
import type { AdultLife, Entry } from "./life-adult";
import { settleInstallment } from "./life-credit";
import type { Life } from "./life-game";
import type { Home, LongLife } from "./life-long";
import { mortgageRate, propertyName, propertySale } from "./life-property";
import { createPerson, hash } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

type Tenant = { name: string; rent: number; certainty: number };
export type Investment = { id: string; home: Home; tenant?: Tenant; arrears?: number; applicantRound?: number };
export type Taxes = { income: number; year?: number; accrued?: number; combined?: number; bills: { amount: number; householdAmount?: number; recoveryAt?: number }[] };

export function rentalApplicants(life: Life, state: AdultLife, property: Investment) {
  const basis = hash(life.seed ^ Math.imul(Math.floor(state.week / 4) + 1, 29917)
    ^ Math.imul((property.home.listing ?? 0) + 1, 29927) ^ Math.imul((property.applicantRound ?? 0) + 1, 29947));
  const names: string[] = [];
  return Array.from({ length: 3 }, (_, i) => {
    const seed = hash(basis ^ Math.imul(i + 1, 29959));
    const { name } = createPerson(seed, names, life.areaNames, life.countryCode);
    names.push(name);
    return { name, rent: Math.round(Math.max(240, property.home.price * (.0037 + seed % 8 * .00017))),
      certainty: 65 + hash(seed ^ 29983) % 35 };
  });
}

export function assignTenant(life: Life, state: AdultLife, long: LongLife, id: string, index?: number) {
  const property = long.investments?.find(item => item.id === id);
  if (!property || property.tenant || state.ended || state.justice?.case?.stage === "custody") return life;
  const tenant = index === undefined ? undefined : rentalApplicants(life, state, property)[index];
  if (index !== undefined && !tenant) return life;
  return { ...life, adult: { ...state, long: { ...long, investments: long.investments?.map(item => item.id === id
    ? { ...item, tenant, applicantRound: (item.applicantRound ?? 0) + 1 } : item) } } };
}

export function rentalMonth(life: Life, long: LongLife, week: number) {
  const entries: Entry[] = [];
  const notices: string[] = [];
  let income = 0;
  const investments = long.investments?.map((item, index) => {
    const title = propertyName(item.home);
    const mortgage = settleInstallment(item.home, mortgageRate);
    if (mortgage.payment) entries.push({ label: "Crédit locatif · " + title, amount: -mortgage.payment });
    if (item.home.remaining && !mortgage.next.remaining) notices.push("Crédit terminé. " + title + " est entièrement payé.");
    entries.push({ label: "Entretien locatif · " + title, amount: -(item.home.upkeep ?? 95) });
    const tenant = item.tenant;
    const paid = tenant && hash(life.seed ^ Math.imul(week + 1, 97213) ^ Math.imul(index + 1, 97231)) % 100 < tenant.certainty;
    if (paid && tenant) {
      income += tenant.rent;
      entries.push({ label: "Loyer reçu · " + title, amount: tenant.rent });
    }
    return { ...item, home: mortgage.next, arrears: (item.arrears ?? 0) + (tenant && !paid ? tenant.rent : 0) };
  });
  return { entries, notices, income, next: { ...long, investments } };
}

export function taxMonth(long: LongLife, income: number, week: number, tax = { owed: Math.max(0, income) * .10, combined: Math.max(0, income) * .10 }): LongLife {
  const taxes = long.taxes ?? { income: 0, bills: [] };
  const year = Math.floor(week / weeksPerYear);
  const fromPrevious = taxes.year !== undefined && taxes.year < year;
  const previous = taxes.accrued ?? taxes.income * .10;
  const previousCombined = taxes.combined ?? previous;
  const accrued = (fromPrevious ? 0 : previous) + tax.owed;
  const combined = (fromPrevious ? 0 : previousCombined) + tax.combined;
  const fiscalYear = (week + 1) % weeksPerYear === 0;
  const bills = [...taxes.bills];
  if (fromPrevious && Math.round(previous) > 0) bills.push({ amount: Math.round(previous), householdAmount: Math.round(previousCombined) });
  if (fiscalYear && Math.round(accrued) > 0) bills.push({ amount: Math.round(accrued), householdAmount: Math.round(combined) });
  return { ...long, taxes: { year: fiscalYear ? year + 1 : year,
    income: fiscalYear ? 0 : (fromPrevious ? 0 : taxes.income) + Math.max(0, income),
    accrued: fiscalYear ? 0 : accrued, combined: fiscalYear ? 0 : combined, bills } };
}

export function rentalTaxEvent(context: AdultContext) {
  const { life, state, draw } = context;
  const { week, recent } = state;
  const long = state.long;
  if (!long) return;
  const taxes = long.taxes;
  const tax = taxes?.bills[0];
  if (taxes && tax && (!tax.recoveryAt || week >= tax.recoveryAt)) {
    const rest = taxes.bills.slice(1);
    const clear = { taxes: { ...taxes, bills: rest } };
    const overdue = tax.recoveryAt !== undefined;
    const due = overdue ? Math.round(tax.amount * 1.2) : tax.amount;
    return event(overdue ? "tax-recovery" : "tax-notice", overdue ? "Redressement fiscal" : "Ton avis d’impôt annuel",
      overdue ? "Ton impôt impayé a déclenché un contrôle. Impôt et majoration simulés · " + due + " €. Une saisie peut être appliquée."
        : "Ton impôt simulé tient compte de ta situation familiale et des enfants à charge. Montant à régler · " + due + " €."
          + (tax.householdAmount && tax.householdAmount > tax.amount ? " Impôt total du foyer · " + tax.householdAmount + " €." : ""),
      pay(overdue ? "Régler le redressement" : "Payer mon impôt", due, "Le montant est débité et le dossier est soldé.",
        { essential: true, expense: overdue ? "Redressement fiscal" : "Impôt annuel simulé", resolve: () => ({ long: clear }) }),
      overdue ? decide("Laisser la procédure suivre son cours", "La saisie est appliquée dans la simulation.", { resolve: () => {
        const investment = long.investments?.[0];
        const home = investment?.home ?? long.home;
        if (!home) return { cost: due + 120, long: clear, label: "Saisie sur le solde", stress: 15 };
        const sale = propertySale(life, state, home);
        const title = propertyName(home);
        return { income: sale.price, cost: sale.fees + sale.balance + due, long: {
          ...clear, ...(investment ? { investments: long.investments?.slice(1) } : { home: undefined }),
        }, spendEntries: [
          { label: "Produit de la saisie · " + title, amount: sale.price },
          { label: "Frais et solde du crédit", amount: -sale.fees - sale.balance },
          { label: "Redressement fiscal", amount: -due },
        ], note: title + " est saisi. Le produit de la vente rembourse le crédit et l’impôt.", stress: 24 };
      } }) : decide("Ignorer l’avis d’impôt", "La dette reste inscrite et peut déclencher un contrôle.", { karma: -3,
        resolve: () => ({ long: { taxes: { ...taxes, bills: [{ ...tax, recoveryAt: week + 5 + Math.floor(draw(97519) * 7) }, ...rest] } } }),
      }));
  }
  const missed = long.investments?.find(item => (item.arrears ?? 0) > 0);
  if (!missed || recent.includes("rent-arrears")) return;
  const amount = missed.arrears ?? 0;
  const settle = (cleared: number) => ({ investments: long.investments?.map(item => item.id === missed.id ? { ...item, arrears: amount - cleared } : item) });
  return event("rent-arrears", "Un loyer reste impayé", propertyName(missed.home) + " · " + amount + " € en retard.",
    decide("Contacter le locataire pour un accord", "Vous cherchez une solution à l’amiable.", { resolve: () => {
      const repaid = draw(97529) < .57 ? Math.round(amount * .65) : 0;
      return { income: repaid, taxableIncome: repaid, label: "Loyer récupéré à l’amiable", long: settle(repaid),
        note: repaid ? "Le locataire règle une partie du retard." : "Tu n’as pas encore obtenu de paiement." };
    } }),
    pay("Faire intervenir un commissaire de justice", 165, "La démarche est facturée et le montant récupéré figure au bilan.", {
      resolve: () => {
        const repaid = draw(97531) < .83 ? amount : 0;
        return { income: repaid, taxableIncome: repaid, long: settle(repaid), spendEntries: [
          { label: "Frais de recouvrement", amount: -165 }, ...(repaid ? [{ label: "Loyers récupérés", amount: repaid }] : []),
        ] };
      },
    }),
    decide("Attendre le prochain versement", "Tu ne règles pas de frais cette semaine. Le retard reste au dossier."));
}
