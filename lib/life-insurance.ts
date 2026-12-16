import { weeksPerMonth } from "./life-calendar";
import type { AdultLife, Entry } from "./life-adult";
import type { Life } from "./life-game";
import { longState, type LongLife, type Transport } from "./life-long";

export const insuranceCompanies = {
  rive: { name: "Rive Mutuelle", price: .86, deductible: 1.3, delay: 6 },
  azur: { name: "Azur Protection", price: 1, deductible: 1, delay: 4 },
  phare: { name: "Le Phare Assurances", price: 1.24, deductible: .65, delay: 3 },
} as const;

export const insuranceTiers = { minimum: "Minimum", tiers: "Au tiers", comprehensive: "Tous risques" } as const;
export type InsuranceKind = "home" | "motor";
type InsuranceCompany = keyof typeof insuranceCompanies;
type InsuranceTier = keyof typeof insuranceTiers;
type Policy = { company: InsuranceCompany; tier: InsuranceTier };
type Policies = { current: Policy; pending?: { policy: Policy; week: number } };
type Guarantee = { rate: number; cap: number };
export type Risk = "liability" | "toilet" | "gas-meter" | "gas-leak" | "water" | "burglary" | "fire" | "storm" | "third-party" | "theft" | "hail" | "collision";
type Plan = { premium: number; deductible: number; includes: Partial<Record<Risk, Guarantee>> };
export const riskLabels: Record<Risk, string> = {
  liability: "Dommages causés à autrui",
  toilet: "Débouchage d’urgence des toilettes", "gas-meter": "Dépannage lié au compteur de gaz",
  "gas-leak": "Dégâts dus à une fuite de gaz", water: "Dégât des eaux, y compris depuis le logement voisin",
  burglary: "Cambriolage et réparations après effraction", fire: "Incendie et dégâts de fumée",
  storm: "Dégâts dus aux tempêtes et intempéries",
  "third-party": "Véhicule abîmé par un tiers non identifié", theft: "Vol ou tentative de vol du véhicule",
  hail: "Grêle et intempéries", collision: "Dommages sur ton véhicule lors d’un accident responsable",
};
const full = (cap: number) => ({ rate: 1, cap });
const limited = (rate: number, cap: number) => ({ rate, cap });
const homeTiers: Record<InsuranceTier, Plan> = {
  minimum: { premium: 12, deductible: 100, includes: { liability: full(3000) } },
  tiers: { premium: 24, deductible: 125, includes: { liability: full(7000), water: limited(.85, 2500), fire: full(4500), storm: limited(.85, 3000) } },
  comprehensive: { premium: 41, deductible: 75, includes: {
    liability: full(12000), water: full(7500), fire: full(10000), storm: full(7500), burglary: full(5000), "gas-leak": full(5000),
    toilet: limited(.85, 450), "gas-meter": limited(.8, 320),
  } },
};
const motorTiers: Record<InsuranceTier, Plan> = {
  minimum: { premium: 24, deductible: 0, includes: { liability: full(8000) } },
  tiers: { premium: 43, deductible: 190, includes: { liability: full(15000), theft: limited(.85, 4000), fire: full(5000), hail: limited(.8, 3000) } },
  comprehensive: { premium: 68, deductible: 135, includes: {
    liability: full(22000), theft: full(10000), fire: full(10000), hail: full(7000), "third-party": full(6500), collision: full(9000),
  } },
};

export const insurancePlans = { home: homeTiers, motor: motorTiers };
export const insuranceLabels = { home: "Assurance habitation", motor: "Assurance véhicule" } as const;
const defaultPolicy: Policy = { company: "azur", tier: "minimum" };

export type InsuranceClaim = { title: string; amount: number; due: number; insurer: string };
export type Insurance = Partial<Record<InsuranceKind, Policies>>;
export const isMotor = (transport?: Transport) => transport?.kind === "car" || transport?.kind === "moto" || transport?.kind === "scooter";

export function insurable(long: LongLife, kind: InsuranceKind) {
  return kind === "home" ? long.care !== "residence" : isMotor(long.transport);
}

export function insurancePolicy(long: LongLife, kind: InsuranceKind, week: number) {
  const policies = long.insurance?.[kind];
  return policies?.pending && week >= policies.pending.week ? policies.pending.policy : policies?.current ?? defaultPolicy;
}

export function insuranceQuote(kind: InsuranceKind, policy: Policy, transport?: Transport) {
  const company = insuranceCompanies[policy.company];
  const plan = insurancePlans[kind][policy.tier];
  const vehicleRate = kind !== "motor" ? 1 : transport?.kind === "scooter" ? .62 : transport?.kind === "moto" ? .83 : 1;
  return { premium: Math.round(plan.premium * company.price * vehicleRate), deductible: Math.round(plan.deductible * company.deductible),
    delay: company.delay, includes: plan.includes };
}

export function changeInsurance(life: Life, state: AdultLife, kind: InsuranceKind, policy: Policy): Life {
  const long = longState(state.long);
  if (!insurable(long, kind) || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  const current = insurancePolicy(long, kind, state.week);
  const same = current.company === policy.company && current.tier === policy.tier;
  const week = (Math.floor(state.week / weeksPerMonth) + 1) * weeksPerMonth;
  return { ...life, adult: { ...state, long: { ...long, insurance: {
    ...long.insurance, [kind]: { current, pending: same ? undefined : { policy, week } },
  } } } };
}

export function quoteClaim(long: LongLife, week: number, kind: InsuranceKind, risk: Risk, cost: number, title: string): InsuranceClaim {
  const policy = insurancePolicy(long, kind, week);
  const quote = insuranceQuote(kind, policy, long.transport);
  const guarantee = quote.includes[risk];
  const reimbursed = guarantee ? Math.max(0, Math.min(guarantee.cap, Math.round(cost * guarantee.rate) - quote.deductible)) : 0;
  return { title, amount: reimbursed, due: week + quote.delay, insurer: insuranceCompanies[policy.company].name };
}

export function insuranceMonth(long: LongLife, week: number) {
  const entries: Entry[] = [];
  for (const kind of ["home", "motor"] as const) {
    if (!insurable(long, kind)) continue;
    const policy = insurancePolicy(long, kind, week);
    const quote = insuranceQuote(kind, policy, long.transport);
    entries.push({ label: insuranceLabels[kind] + " · " + insuranceCompanies[policy.company].name, amount: -quote.premium });
  }
  const claims = long.insuranceClaims ?? [];
  for (const claim of claims) {
    if (claim.due <= week) entries.push({ label: "Remboursement · " + claim.title + " · " + claim.insurer, amount: claim.amount });
  }
  return { entries, next: { ...long, insuranceClaims: claims.filter(claim => claim.due > week) } };
}
