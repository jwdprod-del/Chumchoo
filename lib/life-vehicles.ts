import type { AdultLife } from "./life-adult";
import { startCredit } from "./life-credit";
import type { Life } from "./life-game";
import { longState } from "./life-long";
import { householdIncome } from "./life-property";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export const licenses = {
  b: { title: "Permis voiture B", cost: 1180, weeks: 8, minimumAge: 18 },
  a: { title: "Permis moto A2", cost: 840, weeks: 6, minimumAge: 18 },
  c: { title: "Permis poids lourd C", cost: 2250, weeks: 10, minimumAge: 21 },
  caces: { title: "CACES logistique", cost: 580, weeks: 4, minimumAge: 18 },
} as const;
export type License = keyof typeof licenses;

const vehicles = [
  { title: "Vélo de ville d’occasion", kind: "bike", price: 180, running: 9, license: undefined },
  { title: "Vélo électrique reconditionné", kind: "bike", price: 940, running: 22, license: undefined },
  { title: "Scooter 125 urbain", kind: "scooter", price: 1350, running: 70, license: "a" },
  { title: "Moto légère d’occasion", kind: "moto", price: 2400, running: 106, license: "a" },
  { title: "Roadster A2", kind: "moto", price: 4550, running: 122, license: "a" },
  { title: "Citadine à réviser", kind: "car", price: 3100, running: 185, license: "b" },
  { title: "Citadine d’occasion garantie", kind: "car", price: 6900, running: 138, license: "b" },
  { title: "Break familial", kind: "car", price: 11300, running: 188, license: "b" },
  { title: "Petit utilitaire", kind: "car", price: 9750, running: 172, license: "b" },
  { title: "Petite électrique d’occasion", kind: "car", price: 14500, running: 105, license: "b" },
  { title: "Fourgon aménagé", kind: "car", price: 22300, running: 225, license: "b" },
] as const;

export function vehicleListings(life: Life, state: AdultLife) {
  const long = longState(state.long);
  const outgoings = (long.home?.remaining ? long.home.payment : 0) + (long.personalLoans ?? []).reduce((total, item) => total + item.payment, 0);
  return vehicles.map((item, id) => {
    const down = Math.ceil(item.price * .15);
    const credit = startCredit(item.price - down, item.price < 1200 ? 12 : item.price < 8000 ? 36 : 60, .058 / 12);
    const hasLicense = !item.license || Boolean(long.licenses?.includes(item.license));
    return { ...item, id, down, credit, hasLicense, cashEligible: hasLicense && life.cash >= item.price,
      creditEligible: hasLicense && life.cash >= down && credit.payment + outgoings <= householdIncome(life, state) * .36 };
  });
}

export function changeVehicle(life: Life, state: AdultLife, id: number, financed: boolean) {
  const long = longState(state.long);
  if (state.ended || state.justice?.case?.stage === "custody" || long.transport?.remaining || long.transport?.lease) return life;
  const item = vehicleListings(life, state).find(candidate => candidate.id === id);
  if (!item || (financed ? !item.creditEligible : !item.cashEligible)) return life;
  const cost = financed ? item.down : item.price;
  const next = { kind: item.kind, label: item.title, running: item.running,
    ...(financed ? item.credit : { remaining: 0, payment: 0 }) };
  return { ...life, cash: life.cash - cost, adult: { ...state, long: { ...long, transport: next },
    spend: [...state.spend, { label: (financed ? "Apport · " : "Achat · ") + item.title, amount: -cost }],
  } };
}

export function startLicense(life: Life, state: AdultLife, kind: License) {
  const long = longState(state.long);
  const plan = licenses[kind];
  if (!plan || life.cash < plan.cost || life.age < plan.minimumAge || state.ended ||
    state.justice?.case?.stage === "custody" || long.driving?.suspended && kind !== "caces" || long.licenseExam || long.licenses?.includes(kind) ||
    kind === "c" && !long.licenses?.includes("b")) return life;
  return { ...life, cash: life.cash - plan.cost, adult: { ...state,
    spend: [...state.spend, { label: plan.title + " · inscription", amount: -plan.cost }],
    long: { ...long, licenseExam: { kind, due: state.week + plan.weeks } },
  } };
}

export function licenseResult({ life, state, draw }: AdultContext) {
  const long = longState(state.long);
  const exam = long.licenseExam;
  if (!exam || state.week < exam.due) return;
  const plan = licenses[exam.kind];
  const passed = draw(36119) < .82 + life.skills * .001;
  return event("license-result", plan.title + (passed ? " obtenu" : " · nouvelle tentative possible"),
    passed ? "L’examen est réussi. Les annonces et candidatures correspondantes sont débloquées." : "Tu as raté cet examen simulé. Tu peux te réinscrire dans les outils.",
    decide("Voir le résultat", passed ? "La qualification est ajoutée à ton profil." : "Le résultat est enregistré.", {
      resolve: () => ({ long: { licenseExam: undefined,
        licenses: passed ? [...(long.licenses ?? []), exam.kind] : long.licenses } }),
    }));
}
