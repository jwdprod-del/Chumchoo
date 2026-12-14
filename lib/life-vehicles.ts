import { compatibleCommutes, needsWorkCommute, publicCommuteModes, selectCommute, transportAfterVehicleChange } from "./life-commute";
import type { AdultLife } from "./life-adult";
import { annuityFactor, startCredit } from "./life-credit";
import type { Life } from "./life-game";
import { longState, transportPlans, type Transport } from "./life-long";
import { availableHouseholdIncome } from "./life-household-budget";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export const licenses = {
  b: { title: "Permis voiture B", cost: 1180, weeks: 8, minimumAge: 18 },
  a: { title: "Permis moto A2", cost: 840, weeks: 6, minimumAge: 18 },
  c: { title: "Permis poids lourd C", cost: 2250, weeks: 10, minimumAge: 21 },
  caces: { title: "CACES logistique", cost: 580, weeks: 4, minimumAge: 18 },
} as const;
export type License = keyof typeof licenses;

const vehicles = [
  ["Vélo de ville d’occasion", "bike", 180, 9, undefined, 0, "Occasion"],
  ["Vélo électrique reconditionné", "bike", 940, 22, undefined, 1, "Reconditionné"],
  ["Scooter 125 urbain", "scooter", 1350, 70, "a", 2, "Occasion"],
  ["Moto légère d’occasion", "moto", 2400, 106, "a", 3, "Occasion"],
  ["Roadster A2", "moto", 4550, 122, "a", 20, "Occasion"],
  ["Citadine à réviser", "car", 3100, 185, "b", 4, "Occasion"],
  ["Citadine d’occasion garantie", "car", 6900, 138, "b", 21, "Occasion"],
  ["Break familial", "car", 11300, 188, "b", 5, "Occasion"],
  ["Petit utilitaire", "car", 9750, 172, "b", 22, "Occasion"],
  ["Petite électrique d’occasion", "car", 14500, 105, "b", 6, "Occasion"],
  ["Fourgon aménagé", "car", 22300, 225, "b", 23, "Occasion"],
  ["Berline de direction", "car", 19900, 214, "b", 7, "Occasion"],
  ["Citadine neuve", "car", 16900, 122, "b", 8, "Neuf"],
  ["SUV hybride neuf", "car", 29300, 150, "b", 9, "Neuf"],
  ["Coupé sportif neuf", "car", 57900, 330, "b", 10, "Neuf"],
  ["SUV de prestige", "car", 82500, 370, "b", 11, "Neuf"],
  ["Grand tourisme de luxe", "car", 128000, 560, "b", 12, "Neuf"],
  ["Berline électrique de luxe", "car", 73500, 239, "b", 13, "Neuf"],
  ["Cabriolet de collection", "car", 45000, 270, "b", 14, "Collection"],
  ["Fourgon utilitaire neuf", "car", 28600, 185, "b", 15, "Neuf"],
  ["Scooter électrique neuf", "scooter", 3480, 55, "a", 24, "Neuf"],
  ["Moto électrique neuve", "moto", 9100, 91, "a", 25, "Neuf"],
  ["SUV compact récent", "car", 18600, 163, "b", 26, "Occasion"],
  ["Monospace familial neuf", "car", 31900, 178, "b", 27, "Neuf"],
  ["Tout-terrain récent", "car", 41400, 255, "b", 28, "Occasion"],
  ["Limousine restaurée", "car", 69000, 390, "b", 29, "Collection"],
  ["Supercar neuve", "car", 212000, 740, "b", 30, "Neuf"],
  ["Coupé classique", "car", 28900, 208, "b", 31, "Collection"],
] as const;

const defaultPhoto: Record<Transport["kind"], number> = { bike: 0, scooter: 2, moto: 3, car: 4, metro: 16, bus: 17, train: 18 };

export function giftedVehicle(kind: "car" | "bike", week: number): Transport {
  const listing = kind === "car" ? 5 : 0;
  const [label, , , running] = vehicles[listing];
  return { kind, listing, label, running, remaining: 0, acquired: week };
}

export function vehiclePhoto(transport: Transport) {
  const item = transport.listing === undefined ? vehicles.find(([title]) => title === transport.label) : vehicles[transport.listing];
  return { cell: item?.[5] ?? defaultPhoto[transport.kind], title: transport.label ?? item?.[0] ?? transportPlans[transport.kind].name };
}

export function vehicleMarketValue(transport: Transport) {
  return (transport.listing === undefined ? vehicles.find(([title]) => title === transport.label) : vehicles[transport.listing])?.[2]
    ?? transportPlans[transport.kind].price;
}

export function vehicleResale(transport: Transport, week: number) {
  const item = transport.listing === undefined ? vehicles.find(([title]) => title === transport.label) : vehicles[transport.listing];
  const price = item?.[2] ?? transportPlans[transport.kind].price;
  if (!price || transport.lease) return;
  const years = Math.max(0, week - (transport.acquired ?? 0)) / 48;
  const condition = item?.[6];
  const start = condition === "Neuf" ? .79 : condition === "Collection" ? .87 : .73;
  const annual = condition === "Collection" ? .98 : .84;
  const gross = Math.max(15, Math.round(price * Math.max(.12, start * annual ** years)));
  const balance = transport.balance ?? Math.round((transport.payment ?? transportPlans[transport.kind].payment)
    * annuityFactor(transport.remaining, transport.rate ?? .058 / 12));
  return { gross, balance, net: gross - balance };
}

export function ownsVehicle(transport?: Transport) {
  return Boolean(transport && transportPlans[transport.kind].price);
}

export function sellVehicle(life: Life, state: AdultLife, collection = false): Life {
  const long = longState(state.long);
  const transport = long.transport;
  if (!transport || state.ended || state.justice?.case?.stage === "custody") return life;
  const resale = vehicleResale(transport, state.week);
  if (!resale || (collection ? resale.net <= 0 : life.cash + resale.net < 0)) return life;
  const { title } = vehiclePhoto(transport);
  const spend = [...state.spend, { label: "Revente · " + title, amount: resale.gross }];
  if (resale.balance) spend.push({ label: "Solde du crédit véhicule", amount: -resale.balance });
  return { ...life, cash: life.cash + resale.net, adult: { ...state, spend, long: { ...long, ...transportAfterVehicleChange(life, state) } } };
}

export function transitOptions(life: Life, state: AdultLife) {
  const allowed = needsWorkCommute(life, state) ? compatibleCommutes(life, state.long) : undefined;
  return publicCommuteModes.filter(kind => !allowed || allowed.some(option => option.mode === kind));
}

export function selectTransit(life: Life, state: AdultLife, kind: "bus" | "metro" | "train"): Life {
  const long = longState(state.long);
  if (state.ended || state.justice?.case?.stage === "custody" || ownsVehicle(long.transport) || long.transport?.kind === kind) return life;
  if (needsWorkCommute(life, state)) return selectCommute(life, state, kind);
  return { ...life, adult: { ...state, long: { ...long, transport: { kind, remaining: 0 }, commuteMode: kind } } };
}

export function vehicleListings(life: Life, state: AdultLife) {
  const long = longState(state.long);
  const outgoings = (long.investments ?? []).reduce((total, holding) => total + (holding.home.remaining ? holding.home.payment : 0), 0) + (long.home?.remaining ? long.home.payment : 0) + (long.personalLoans ?? []).reduce((total, item) => total + item.payment, 0);
  return vehicles.map(([title, kind, price, running, license, photo, condition], id) => {
    const down = Math.ceil(price * .15);
    const credit = startCredit(price - down, price < 1200 ? 12 : price < 8000 ? 36 : 60, .058 / 12);
    const hasLicense = !license || Boolean(long.licenses?.includes(license));
    return { title, kind, price, running, license, photo, condition, id, down, credit, hasLicense, cashEligible: hasLicense && life.cash >= price,
      creditEligible: hasLicense && life.cash >= down && credit.payment + outgoings <= availableHouseholdIncome(life, state) * .36 };
  });
}

export function changeVehicle(life: Life, state: AdultLife, id: number, financed: boolean) {
  const long = longState(state.long);
  if (state.ended || state.justice?.case?.stage === "custody" || ownsVehicle(long.transport)) return life;
  const item = vehicleListings(life, state).find(candidate => candidate.id === id);
  if (!item || (financed ? !item.creditEligible : !item.cashEligible)) return life;
  const cost = financed ? item.down : item.price;
  const next = { kind: item.kind, label: item.title, running: item.running, listing: item.id, acquired: state.week,
    ...(financed ? item.credit : { remaining: 0, payment: 0 }) };
  return { ...life, cash: life.cash - cost, adult: { ...state, long: { ...long, ...transportAfterVehicleChange(life, state, next) },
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
  const passingScore = 70;
  const score = Math.max(0, Math.min(100, Math.floor(59 + draw(36119) * 47 + life.skills * .05)));
  const passed = score >= passingScore;
  return event("license-result", plan.title + (passed ? " obtenu" : " · nouvelle tentative possible"),
    "Note simulée · " + score + "/100. Seuil · " + passingScore + "/100. " + (passed ? "L’examen est réussi. Les annonces et candidatures correspondantes sont débloquées." : "Tu as raté cet examen simulé. Tu peux te réinscrire dans les outils."),
    decide("Voir le résultat", passed ? "La qualification est ajoutée à ton profil." : "Le résultat est enregistré.", {
      resolve: () => ({ long: { licenseExam: undefined,
        licenses: passed ? [...(long.licenses ?? []), exam.kind] : long.licenses } }),
    }));
}
