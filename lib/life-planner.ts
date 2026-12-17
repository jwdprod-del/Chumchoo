import countryData from "flag-icons/country.json";
import type { AdultLife } from "./life-adult";
import { previewExpenses } from "./life-adult";
import { weeksPerMonth, weeksPerYear } from "./life-calendar";
import type { Life } from "./life-game";
import { travelRestricted } from "./life-justice";
import { socialState, spendTime } from "./life-social";
import { licenses, ownsVehicle } from "./life-vehicles";

type BudgetLine = readonly [key: string, label: string, estimate: number, perGuest?: true];
type Blueprint = { title: string; icon: number; steps: readonly string[]; lines: readonly BudgetLine[] };

export const planDefinitions: Record<PlanKind, Blueprint> = {
  home: { title: "Acheter un bien immobilier", icon: 2,
    steps: ["Définir les critères du bien", "Comparer les annonces et organiser les visites", "Vérifier le financement et les mensualités", "Prévoir le déménagement et les premiers travaux"],
    lines: [["deposit", "Apport à réunir", 4500], ["fees", "Frais d’achat et de dossier", 1500], ["work", "Travaux et déménagement", 900]] },
  wedding: { title: "Préparer mon mariage", icon: 10,
    steps: ["Choisir la date et la formule de cérémonie", "Faire la liste des invités", "Réserver le lieu et arrêter le menu", "Préparer les tenues et les alliances", "Organiser les trajets et la journée"],
    lines: [["dress", "Robe de mariée", 680], ["suit", "Costume de mariage", 390], ["engagement", "Bagues de fiançailles", 220],
      ["rings", "Alliances", 460], ["hall", "Location de la salle", 750], ["reception", "Vin d’honneur par invité", 8, true],
      ["meal", "Repas par invité", 34, true], ["drinks", "Boissons du repas par invité", 7, true], ["ceremony", "Officiant ou don à la paroisse, si prévu", 0],
      ["vehicle", "Location d’une voiture", 180], ["decor", "Fleurs et décoration", 190], ["photos", "Photos et musique", 350]] },
  child: { title: "Préparer l’arrivée d’un enfant", icon: 5,
    steps: ["Organiser le logement", "Préparer le matériel et les vêtements", "Répartir le temps de garde et les congés", "Prévoir les dépenses des premiers mois"],
    lines: [["room", "Lit et équipement", 380], ["travel", "Poussette et trajets", 250], ["clothes", "Vêtements et fournitures", 160], ["care", "Garde et réserve de départ", 450]] },
  car: { title: "Acheter une voiture", icon: 3,
    steps: ["Comparer des véhicules", "Vérifier le permis et faire un essai", "Estimer le coût mensuel et l’entretien", "Prévoir l’assurance et les démarches"],
    lines: [["vehicle", "Prix ou apport du véhicule", 3500], ["paperwork", "Immatriculation et frais", 170], ["insurance", "Assurance de départ", 200], ["maintenance", "Entretien et carburant de départ", 450]] },
  carLicense: { title: "Passer le permis voiture", icon: 3, steps: ["Comparer les auto-écoles", "Préparer les épreuves", "Prévoir du temps pour les leçons et l’examen"],
    lines: [["license", "Formation et examen en jeu", licenses.b.cost], ["extra", "Leçons supplémentaires", 150]] },
  motorcycleLicense: { title: "Passer le permis moto", icon: 3, steps: ["Comparer les moto-écoles", "Préparer les épreuves", "Prévoir l’équipement et les créneaux de conduite"],
    lines: [["license", "Formation et examen en jeu", licenses.a.cost], ["gear", "Casque et équipement", 210]] },
  jewelry: { title: "Acheter un bijou", icon: 9, steps: ["Choisir le type de bijou et sa taille", "Comparer les prix", "Prévoir le délai de livraison ou d’ajustement", "Acheter le bijou"],
    lines: [["jewel", "Prix du bijou", 200], ["fit", "Ajustement ou personnalisation", 30]] },
  sabbatical: { title: "Préparer une année sabbatique", icon: 6,
    steps: ["Fixer les dates de la pause", "Prévoir mon logement et mes charges", "Organiser mes activités et mon retour au travail"],
    lines: [["activities", "Activités et déplacements", 600], ["buffer", "Réserve pour les imprévus", 500]] },
  travel: { title: "Organiser un voyage ou un tour du monde", icon: 6,
    steps: ["Vérifier les documents nécessaires", "Comparer les transports et les hébergements", "Prévoir l’assurance et une réserve"],
    lines: [["documents", "Documents et assurance", 100], ["buffer", "Imprévus à garder en réserve", 150]] },
  abroad: { title: "Partir un an à l’étranger", icon: 6,
    steps: ["Préparer les documents", "Organiser le logement avant le départ", "Anticiper les frais à domicile et le retour"],
    lines: [["documents", "Documents et assurance", 420], ["buffer", "Imprévus à garder en réserve", 850]] },
};

export type PlanKind = "home" | "wedding" | "child" | "car" | "carLicense" | "motorcycleLicense" | "jewelry" | "sabbatical" | "travel" | "abroad";
export type AwayPlan = "travel" | "abroad" | "sabbatical";
export type Plan = {
  costs?: Record<string, number>;
  checked?: number[];
  months?: number;
  reserve?: number;
  guests?: number;
  weeks?: number;
  legs?: JourneyLeg[];
  childrenAtStart?: number;
  timing?: { began: number; ends: number };
  completed?: number;
};

const countryNames = new Intl.DisplayNames(["fr"], { type: "region" });
export const journeyCountries = countryData.filter(country => country.iso && /^[a-z]{2}$/.test(country.code)).map(country => ({
  code: country.code.toUpperCase(), continent: country.continent, name: countryNames.of(country.code.toUpperCase()) ?? country.name,
})).sort((a, b) => a.name.localeCompare(b.name, "fr"));
const countries = new Map(journeyCountries.map(country => [country.code, country]));
const higherCosts = new Set(["AU", "CH", "DK", "IS", "JP", "NO", "NZ", "SG", "US"]);
const lowerCosts = new Set(["BG", "BO", "CM", "EC", "ID", "IN", "KH", "MA", "PE", "SN", "TN", "VN"]);

function localCosts(country: string) {
  return higherCosts.has(country) ? 1.4 : lowerCosts.has(country) ? .65 : 1;
}

export const lodging = {
  hostel: { label: "Auberge ou chambre partagée", nightly: 25 },
  rental: { label: "Location longue durée", nightly: 45 },
  hotel: { label: "Hôtel", nightly: 90 },
  hosted: { label: "Hébergé par des proches", nightly: 0 },
};
export type JourneyLeg = { country: string; lodging: keyof typeof lodging };
export const maxJourneyStops = 12;

export function durationOf(kind: PlanKind, plan: Plan) {
  return kind === "travel" ? plan.weeks ?? 2 : weeksPerYear;
}

function monthlyCommitments(life: Life) {
  return Math.ceil(previewExpenses(life).charges.reduce((sum, entry) => sum + Math.max(0, -entry.amount), 0));
}

export function travelQuote(life: Life, kind: AwayPlan, plan: Plan) {
  const weeks = durationOf(kind, plan);
  const legs = plan.legs ?? [];
  const home = countries.get(life.countryCode ?? "FR");
  let previous = home;
  const stops = legs.map((leg, index) => {
    const destination = countries.get(leg.country);
    const duration = Math.floor(weeks / legs.length) + Number(index < weeks % legs.length);
    const transport = destination?.code === previous?.code ? 45 : destination?.continent === previous?.continent ? 145 : 720;
    previous = destination;
    const multiplier = localCosts(leg.country);
    const nightly = Math.round(lodging[leg.lodging].nightly * multiplier);
    return { ...leg, name: destination?.name ?? leg.country, weeks: duration, transport,
      nightly, lodgingCost: duration * 7 * nightly, daily: duration * 7 * Math.round(30 * multiplier) };
  });
  const back = !stops.length ? 0 : previous?.code === home?.code ? 45 : previous?.continent === home?.continent ? 145 : 720;
  return { stops, weeks, transport: stops.reduce((sum, stop) => sum + stop.transport, back),
    stay: stops.reduce((sum, stop) => sum + stop.lodgingCost, 0), daily: stops.reduce((sum, stop) => sum + stop.daily, 0) };
}

export function isAwayPlan(kind: PlanKind): kind is AwayPlan {
  return kind === "travel" || kind === "abroad" || kind === "sabbatical";
}

export function quotePlan(life: Life, kind: PlanKind, plan: Plan) {
  const guests = plan.guests ?? 35;
  const lines = planDefinitions[kind].lines.map(([key, label, estimate, perGuest]) => {
    const unit = plan.costs?.[key] ?? estimate;
    return { key, label, unit, perGuest, total: unit * (perGuest ? guests : 1) };
  });
  const trip = isAwayPlan(kind) && kind !== "sabbatical" ? travelQuote(life, kind, plan) : undefined;
  const duration = durationOf(kind, plan);
  const commitments = isAwayPlan(kind) && duration >= weeksPerMonth ? monthlyCommitments(life) * Math.ceil(duration / weeksPerMonth) : 0;
  const total = lines.reduce((sum, line) => sum + line.total, commitments + (trip ? trip.transport + trip.stay + trip.daily : 0));
  return { lines, total, commitments, trip };
}

export function planAchievement(life: Life, adult: AdultLife, kind: PlanKind, plan: Plan) {
  if (plan.completed !== undefined) return true;
  switch (kind) {
    case "home": return Boolean(adult.long?.home || adult.long?.investments?.length);
    case "wedding": return adult.social?.partner?.status === "married";
    case "child": return plan.childrenAtStart !== undefined && (adult.long?.children.length ?? 0) > plan.childrenAtStart;
    case "car": return adult.long?.transport?.kind === "car" && ownsVehicle(adult.long.transport);
    case "carLicense": return Boolean(adult.long?.licenses?.includes("b"));
    case "motorcycleLicense": return Boolean(adult.long?.licenses?.includes("a"));
    case "travel": case "abroad": case "sabbatical": return plan.timing !== undefined && adult.week >= plan.timing.ends;
    default: return false;
  }
}

export function updatePlan(life: Life, kind: PlanKind, change: Partial<Pick<Plan, "costs" | "checked" | "months" | "guests" | "weeks" | "legs">>): Life {
  const next = { ...currentPlan(life, kind), ...change };
  const maxMoney = 10000000;
  const limits: [number | undefined, number, number][] = [[next.months, 1, 120], [next.guests, 0, 1000], [next.weeks, 1, weeksPerYear]];
  if (limits.some(([value, minimum, maximum]) => value !== undefined && (!Number.isInteger(value) || value < minimum || value > maximum))
    || Object.values(next.costs ?? {}).some(value => !Number.isInteger(value) || value < 0 || value > maxMoney)
    || (next.legs?.length ?? 0) > Math.min(maxJourneyStops, durationOf(kind, next))
    || next.legs?.some(leg => !countries.has(leg.country) || !Object.hasOwn(lodging, leg.lodging))
    || new Set(next.legs?.map(leg => leg.country)).size !== (next.legs?.length ?? 0)) return life;
  return { ...life, plans: { ...life.plans, [kind]: next } };
}

function canMoveMoney(adult: AdultLife) {
  return !adult.ended && !adult.adventure && adult.justice?.case?.stage !== "custody";
}

function currentPlan(life: Life, kind: PlanKind): Plan {
  return life.plans?.[kind] ?? (kind === "child" ? { childrenAtStart: life.adult?.long?.children.length ?? 0 } : {});
}

export function renewPlan(life: Life, adult: AdultLife, kind: AwayPlan | "wedding"): Life {
  const plan = life.plans?.[kind];
  if (!plan || !canMoveMoney(adult) || (kind === "wedding"
    ? plan.completed === undefined || adult.social?.partner?.status === "married"
    : !plan.timing || adult.week < plan.timing.ends)) return life;
  return { ...life, plans: { ...life.plans, [kind]: { ...plan, timing: undefined, completed: undefined, checked: [] } } };
}

export function movePlanReserve(life: Life, adult: AdultLife, kind: PlanKind, amount: number): Life {
  const plan = currentPlan(life, kind);
  const balance = plan.reserve ?? 0;
  if (!canMoveMoney(adult) || !Number.isSafeInteger(amount) || !amount
    || amount < -balance || amount > Math.max(0, Math.floor(life.cash))) return life;
  return { ...life, cash: Math.round((life.cash - amount) * 100) / 100, plans: { ...life.plans, [kind]: { ...plan, reserve: balance + amount } },
    adult: { ...adult, spend: [...adult.spend, { label: (amount > 0 ? "Épargne projet · " : "Retrait projet · ") + planDefinitions[kind].title, amount: -amount }] } };
}

function payPlan(life: Life, adult: AdultLife, kind: PlanKind, plan: Plan, entries: AdultLife["spend"]) {
  const reserve = plan.reserve ?? 0;
  const spend = [...adult.spend, ...(reserve ? [{ label: "Épargne libérée · " + planDefinitions[kind].title, amount: reserve }] : []), ...entries.filter(entry => entry.amount)];
  const change = reserve + entries.reduce((sum, entry) => sum + entry.amount, 0);
  return { ...life, cash: Math.round((life.cash + change) * 100) / 100, adult: { ...adult, spend },
    plans: { ...life.plans, [kind]: { ...plan, reserve: 0 } } };
}

export function canStartPlan(life: Life, adult: AdultLife, kind: AwayPlan, plan: Plan) {
  const historic = life.project?.kind === "abroad" && life.project.abroadStarted !== undefined && !life.project.reached.includes(2);
  return canMoveMoney(adult) && adult.week > 0 && !travelRestricted(adult) && !adult.trip && !historic && !plan.timing
    && (kind === "sabbatical" || Boolean(plan.legs?.length))
    && life.cash + (plan.reserve ?? 0) >= quotePlan(life, kind, plan).total;
}

export function startPlannedTrip(life: Life, adult: AdultLife, kind: AwayPlan): Life {
  const plan = life.plans?.[kind];
  if (!plan || !canStartPlan(life, adult, kind, plan)) return life;
  const { trip, lines } = quotePlan(life, kind, plan);
  const weeks = durationOf(kind, plan);
  const timing = { began: adult.week, ends: adult.week + weeks };
  const transport = trip?.transport ?? 0;
  const stay = trip?.stay ?? 0;
  const other = (trip?.daily ?? 0) + lines.filter(line => line.key !== "buffer").reduce((sum, line) => sum + line.total, 0);
  const name = kind === "sabbatical" ? "Année sabbatique"
    : trip!.stops.map(stop => stop.name).join(" → ");
  const next = payPlan(life, adult, kind, { ...plan, timing }, [
    { label: "Projet voyage · transports", amount: -transport }, { label: "Projet voyage · hébergements", amount: -stay },
    { label: kind === "sabbatical" ? "Activités de l’année sabbatique" : "Projet voyage · quotidien et assurance", amount: -other },
  ]);
  return { ...next, adult: { ...next.adult, trip: { name, transport, stay, other, weeks,
    due: Math.floor(adult.week / weeksPerMonth) + 1, departWeek: adult.week, returns: timing.ends,
    unpaidOnly: kind !== "travel", recovery: { health: 20, sleep: 25, energy: 30, food: 20 } } },
    journal: [{ age: life.age, week: adult.week, event: planDefinitions[kind].title, note: name + " · " + weeks + " semaines", pivotal: true, change: next.cash - life.cash }, ...life.journal] };
}

export function canCelebrate(life: Life, adult: AdultLife, plan: Plan) {
  const partner = adult.social?.partner;
  return canMoveMoney(adult) && adult.trip?.returns === undefined && Boolean(partner?.engaged)
    && partner?.status !== "married" && partner?.status !== "separated" && plan.completed === undefined
    && life.cash + (plan.reserve ?? 0) >= quotePlan(life, "wedding", plan).total;
}

export function celebrateWedding(life: Life, adult: AdultLife): Life {
  const plan = life.plans?.wedding;
  const social = socialState(adult.social);
  const partner = social.partner;
  if (!plan || !partner || !canCelebrate(life, adult, plan)) return life;
  const quote = quotePlan(life, "wedding", plan);
  const next = payPlan(life, adult, "wedding", { ...plan, completed: adult.week }, quote.lines.map(line => ({
    label: "Mariage · " + line.label.replace(" par invité", ""), amount: -line.total,
  })));
  return { ...next, adult: { ...next.adult, social: { ...social, partner: {
    ...spendTime(partner, adult.week, 12), status: "married", engaged: undefined,
  } } }, journal: [{ age: life.age, week: adult.week, event: "Ton mariage", note: "Tu épouses " + partner.person.name + ". Les frais de la cérémonie figurent au bilan.", pivotal: true, change: next.cash - life.cash }, ...life.journal] };
}
