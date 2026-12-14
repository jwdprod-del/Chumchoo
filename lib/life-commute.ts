import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { vacationInProgress } from "./life-holidays";
import { longState, retirementAge, transportPlans, type LongLife } from "./life-long";
import { hash } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

type ModeDetails = { label: string; range: number; speed: number; wait: number; energyPerKm: number; pass?: number; owned?: boolean; permit?: "a" | "b" };
export const commuteLimit = 60;
export const publicCommuteModes = ["bus", "metro", "train"] as const;
export type CommuteMode = "walk" | keyof typeof transportPlans;
export const commuteModes: Record<CommuteMode, ModeDetails> = {
  walk: { label: "À pied", range: 3, speed: 4.5, wait: 0, energyPerKm: 1.8 },
  bike: { label: "Vélo", range: 15, speed: 17, wait: 3, energyPerKm: 1.1, owned: true },
  bus: { label: "Bus", range: 18, speed: 19, wait: 9, energyPerKm: 0, pass: transportPlans.bus.running },
  metro: { label: "Métro", range: 30, speed: 32, wait: 8, energyPerKm: 0, pass: transportPlans.metro.running },
  train: { label: "Train", range: 90, speed: 60, wait: 15, energyPerKm: 0, pass: transportPlans.train.running },
  scooter: { label: "Scooter", range: 35, speed: 36, wait: 5, energyPerKm: 0, owned: true, permit: "a" },
  moto: { label: "Moto", range: 85, speed: 56, wait: 5, energyPerKm: 0, owned: true, permit: "a" },
  car: { label: "Voiture", range: 90, speed: 54, wait: 7, energyPerKm: 0, owned: true, permit: "b" },
};

export function workplaceLocation(seed: number, draw: number, initial: boolean) {
  return initial ? 6 + hash(seed ^ 7211) % 17 : 15 + hash(draw ^ 8521) % 436;
}

export function currentWorkplace(life: Life) {
  return life.workplace ?? workplaceLocation(life.seed, 0, true);
}

function homeLocation(life: Life, long?: LongLife) {
  if (long?.home) return 8 + hash(life.seed ^ Math.imul((long.home.listing ?? 0) + 1, 2029)) % 241;
  if (long?.rental) {
    const code = [...long.rental].reduce((value, char) => Math.imul(value, 31) + char.charCodeAt(0), 0);
    return 3 + hash(life.seed ^ code) % 113;
  }
  return 0;
}

export function commuteDistance(life: Life, long: LongLife | undefined, workplace = currentWorkplace(life)) {
  return Math.max(0.3, Math.abs(workplace - homeLocation(life, long)) / 10);
}

const kilometres = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
export const distanceLabel = (distance: number) => kilometres.format(distance) + " km";

export function commuteOptions(distance: number, long?: LongLife) {
  return (Object.keys(commuteModes) as CommuteMode[]).map(mode => {
    const spec = commuteModes[mode];
    const minutes = Math.ceil(distance / spec.speed * 60) + spec.wait;
    const reason = minutes > commuteLimit ? "Plus d’une heure à l’aller"
      : distance > spec.range ? "Hors périmètre (" + spec.range + " km max.)"
      : spec.owned && long?.transport?.kind !== mode ? "Véhicule à acquérir"
      : spec.permit && !long?.licenses?.includes(spec.permit) ? "Permis requis ou suspendu" : undefined;
    return {
      mode, label: spec.label, reason, minutes,
      energy: spec.energyPerKm ? Math.max(mode === "bike" ? 5 : 1, Math.ceil(distance * spec.energyPerKm)) : 0,
      extraCost: long?.transport?.kind === mode ? 0 : spec.pass ?? 0,
    };
  });
}

export function compatibleCommutes(life: Life, long?: LongLife) {
  return commuteOptions(commuteDistance(life, long), long).filter(option => !option.reason);
}

export function needsWorkCommute(life: Life, state: AdultLife) {
  return state.work.status === "working" && life.age < retirementAge;
}

export function transportAfterVehicleChange(life: Life, state: AdultLife, transport?: LongLife["transport"]) {
  const long = { ...longState(state.long), transport };
  if (!needsWorkCommute(life, state)) {
    const next = transport ?? { kind: "bus" as const, remaining: 0 };
    return { transport: next, commuteMode: next.kind };
  }
  const routes = compatibleCommutes(life, long);
  const preferred = transport && routes.find(option => option.mode === transport.kind);
  const previous = routes.find(option => option.mode === currentCommute(life, state.long).mode);
  const next = preferred ?? previous ?? routes.sort((a, b) => a.extraCost - b.extraCost || a.minutes - b.minutes)[0];
  const pass = next?.mode === "bus" || next?.mode === "metro" || next?.mode === "train" ? { kind: next.mode, remaining: 0 } : undefined;
  return { transport: transport ?? pass, commuteMode: next?.mode ?? "walk" as const };
}

export function currentCommute(life: Life, long?: LongLife) {
  const mode = long?.commuteMode ?? long?.transport?.kind ?? "walk";
  return commuteOptions(commuteDistance(life, long), long).find(option => option.mode === mode)!;
}

export function commuteSummary(life: Life, long?: LongLife, workplace = currentWorkplace(life)) {
  const distance = commuteDistance(life, long, workplace);
  const preferred = long?.commuteMode ?? long?.transport?.kind ?? "walk";
  const choices = compatibleCommutes({ ...life, workplace }, long);
  const route = choices.find(option => option.mode === preferred) ?? choices[0];
  return distanceLabel(distance) + " · " + (route ? route.minutes + " min aller · " + route.label : "Aucun trajet disponible");
}

export function selectCommute(life: Life, state: AdultLife, mode: CommuteMode) {
  const option = commuteOptions(commuteDistance(life, state.long), state.long).find(item => item.mode === mode);
  if (!option || option.reason || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  const previous = state.long?.transport;
  const owned = previous && transportPlans[previous.kind].price > 0;
  const transport = owned ? previous : mode === "bus" || mode === "metro" || mode === "train" ? { kind: mode, remaining: 0 } : undefined;
  const long = { ...longState(state.long), transport, commuteMode: mode };
  return { ...life, adult: { ...state, long } };
}

export const commuteEventId = "commute-work";
export function commuteEvent({ life, state }: AdultContext) {
  if (!needsWorkCommute(life, state) || vacationInProgress(state.trip, state.week)) return;
  const route = currentCommute(life, state.long);
  if (!route.reason) return;
  const lastWarning = Boolean(state.commuteAbsences);
  return event(commuteEventId, lastWarning ? "Dernier avertissement pour tes absences" : "Comment aller au travail ?",
    life.job + " se trouve à " + distanceLabel(commuteDistance(life, state.long)) + " de ton domicile. "
      + route.label + " · " + route.reason.toLowerCase() + ". Si tu passes la semaine sans trajet possible, elle ne sera pas payée."
      + (lastWarning ? " Cette nouvelle absence te fera perdre ton poste." : " Après deux semaines d’absence, tu perdras ton poste."),
    decide("Passer la semaine sans aller au travail", lastWarning ? "Après une deuxième semaine d’absence, tu perds ton emploi."
      : "La semaine n’est pas payée. Ton employeur te demande de trouver un trajet viable.",
    lastWarning ? { resolve: () => ({ work: { status: "looking", weeksWithoutWork: 0 } }) } : {}));
}
