import type { AdultLife } from "./life-adult";
import { startCredit, type Installment } from "./life-credit";
import { familyFor } from "./life-family";
import { ageAtWeek } from "./life-calendar";
import type { Life } from "./life-game";
import { childAge, longState, type Child, type LongLife } from "./life-long";
import { householdIncome } from "./life-property";
import { partnerSalary, sharesHousehold, type Partner, type SocialState } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export type PersonalLoan = Installment & { id: string; lender: string };
export type Custody = { children: number[]; other: string; income: number; mode?: "main" | "shared" | "other"; payment?: number };
export type Allowance = { status: "pending" | "approved" | "declined"; week: number };

export function loanOffers(life: Life, state: AdultLife) {
  const personal = state.long?.personalLoans ?? [];
  const friends = (state.social?.friends ?? []).map(({ person, strength }) => ({
    id: "friend-" + person.seed, lender: person.name, relation: "Amitié", limit: strength < 45 ? 0 : strength < 70 ? 240 : 600,
  }));
  const siblings = familyFor(life).background.siblings.map(sibling => ({
    id: "sibling-" + (sibling.originalName ?? sibling.name), lender: sibling.name, relation: sibling.role === "brother" ? "Frère" : "Sœur",
    limit: ageAtWeek(sibling.birthDate, state.week) < 18 ? 0 : 360,
  }));
  return [...friends, ...siblings].map(offer => ({ ...offer, available: offer.limit > 0 && !personal.some(loan => loan.id === offer.id) }));
}

export function borrowFromCloseOne(life: Life, state: AdultLife, id: string, amount: number) {
  const long = longState(state.long);
  const loans = long.personalLoans ?? [];
  const offer = loanOffers(life, state).find(candidate => candidate.id === id);
  if (!offer?.available || state.ended || state.justice?.case?.stage === "custody" || loans.length >= 3
    || !Number.isInteger(amount) || amount < 60 || amount > offer.limit) return life;
  const credit = startCredit(amount, amount <= 240 ? 4 : 6, 0);
  return { ...life, cash: life.cash + amount, adult: { ...state,
    spend: [...state.spend, { label: "Prêt de " + offer.lender, amount }],
    long: { ...long, personalLoans: [...loans, { ...credit, id, lender: offer.lender }] },
  } };
}

export function custodyAfterSeparation(long: LongLife, previous: Partner | undefined, social: SocialState, week: number): LongLife {
  if (!previous || sharesHousehold(social.partner) ||
    social.history[0]?.week === week && social.history[0].outcome === "Décès") return long;
  if (!sharesHousehold(previous) && previous.status !== "separated") return long;
  const existing = new Set(long.custody?.flatMap(rule => rule.children));
  const children = long.children.filter(child => child.born >= previous.since && (!child.otherParent || child.otherParent === previous.person.name) && childAge(child, week) < 18 && !existing.has(child.born)).map(child => child.born);
  if (!children.length) return long;
  const current = long.custody?.find(rule => rule.other === previous.person.name);
  const custody = current
    ? (long.custody ?? []).map(rule => rule === current ? { ...rule, children: [...rule.children, ...children] } : rule)
    : [...(long.custody ?? []), { children, other: previous.person.name, income: partnerSalary(previous.person) }];
  return { ...long, custody };
}

export function childCareShare(long: LongLife, child: Child) {
  const custody = long.custody?.findLast(rule => rule.children.includes(child.born));
  return custody?.mode === "other" ? .2 : custody?.mode === "shared" ? .5 : 1;
}

export function familySupport(life: Life, state: AdultLife, week: number) {
  const long = longState(state.long);
  const minors = long.children.filter(child => childAge(child, week) < 18);
  const count = Math.min(5, minors.reduce((sum, child) => sum + childCareShare(long, child), 0));
  const income = householdIncome(life, state);
  const allowance = long.allowance?.status === "approved" && income <= 2100 + 420 * Math.min(5, minors.length) ? Math.round(count * 95) : 0;
  return {
    allowance,
    pensions: (long.custody ?? []).map(rule => ({
      name: rule.other, amount: (rule.payment ?? 0) * minors.filter(child => rule.children.includes(child.born)).length,
    })).filter(entry => entry.amount !== 0),
  };
}

export function requestFamilyAllowance(life: Life, state: AdultLife) {
  const long = longState(state.long);
  if (!long.children.some(child => childAge(child, state.week) < 18) || state.ended ||
    long.allowance && (long.allowance.status !== "declined" || state.week - long.allowance.week < 16)) return life;
  return { ...life, adult: { ...state, long: { ...long, allowance: { status: "pending" as const, week: state.week } } } };
}

export function familySupportEvent(context: AdultContext) {
  const { life, state, draw } = context;
  const { week } = state;
  const long = longState(state.long);
  const minors = long.children.filter(child => childAge(child, week) < 18);
  const custody = long.custody?.find(rule => !rule.mode && minors.some(child => rule.children.includes(child.born)));
  if (custody) {
    const ownIncome = state.work.status === "working" ? life.pay : 900;
    const receive = Math.max(75, Math.round(custody.income * .08));
    const pay = Math.max(55, Math.round(ownIncome * .08));
    const difference = Math.round((custody.income - ownIncome) * .04);
    const choose = (mode: Custody["mode"], payment: number) => ({
      long: { custody: long.custody?.map(rule => rule === custody ? { ...rule, mode, payment } : rule) },
    });
    const describe = (amount: number) => amount < 0 ? amount + " €/enfant par mois" : "+" + amount + " €/enfant par mois";
    return event("child-custody", "Organiser la garde après la séparation",
      "Choisis où les enfants vivent. La garde et la pension changent le budget mensuel selon les revenus simulés des deux parents.",
      decide("Les enfants vivent principalement chez moi", "Tu assumes la plus grande part des dépenses et reçois une pension.", { detail: describe(receive), resolve: () => choose("main", receive) }),
      decide("Choisir la garde alternée", "Les frais du quotidien sont partagés.", { detail: describe(difference), resolve: () => choose("shared", difference) }),
      decide("Les enfants vivent principalement chez " + custody.other, "Tes dépenses directes baissent et tu verses une pension.", { detail: describe(-pay), resolve: () => choose("other", -pay) }));
  }
  if (!minors.length) return;
  const allowance = long.allowance;
  if (allowance?.status === "pending" && week >= allowance.week + 3) {
    const approved = householdIncome(life, state) <= 2100 + 420 * Math.min(5, minors.length) && draw(53419) >= .12;
    return event("family-aid-result", approved ? "Ton aide familiale est acceptée" : "Ta demande d’aide est refusée",
      approved ? "L’aide est calculée chaque mois selon la garde et les revenus de ton foyer."
        : "Le dossier ne remplit pas les conditions de la simulation. Tu pourras refaire une demande après quatre mois.",
      decide("Prendre connaissance de la décision", approved ? "L’aide entre dans ton prochain bilan." : "Ton budget reste à ajuster.", {
        resolve: () => ({ long: { allowance: { status: approved ? "approved" : "declined", week } } }),
      }));
  }
  if (!allowance && !state.recent.includes("family-aid") && draw(53427) < .045) {
    return event("family-aid", "Une aide pour ton budget familial", "Tu peux déposer une demande d’allocations familiales dans le jeu.",
      decide("Déposer une demande", "La réponse arrivera dans trois semaines.", { resolve: () => ({ long: { allowance: { status: "pending", week } } }) }),
      decide("Y réfléchir plus tard", "Tu peux déposer la demande depuis le budget."));
  }
}
