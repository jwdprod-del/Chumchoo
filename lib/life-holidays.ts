import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { previewLeave } from "./life-leave";
import { retirementAge } from "./life-long";
import { travelRestricted } from "./life-justice";
import type { AdultContext } from "./life-weekly-choice";
import { decide, event, pay } from "./life-weekly-choice";
import { weeksPerMonth } from "./life-calendar";
import { availableParents } from "./life-family";

export type TripRecovery = { health: number; sleep: number; energy: number; food: number };

export type Trip = {
  name: string; due: number; transport: number; stay: number; other: number;
  weeks?: 2 | 3; reviewed?: boolean; returns?: number; departWeek?: number; recovery?: TripRecovery; unpaidOnly?: boolean; resume?: Trip;
};

const emergencyBreak: Trip = {
  name: "Séjour express à la campagne", due: 0, transport: 32, stay: 78, other: 40,
  reviewed: true, unpaidOnly: true, recovery: { health: 20, sleep: 25, energy: 30, food: 20 },
};

export const emergencyHolidayCost = tripTotal(emergencyBreak);
export const emergencyStressRelief = 35;

export function eligibleEmergencyHoliday(life: Life, state: AdultLife) {
  return state.week > 0 && !state.ended && !state.adventure && state.justice?.case?.stage !== "custody"
    && !travelRestricted(state) && !vacationInProgress(state.trip, state.week) && life.cash - emergencyHolidayCost >= -350;
}

export function startEmergencyHoliday(life: Life, state: AdultLife): Life {
  if (!eligibleEmergencyHoliday(life, state)) return life;
  const stress = Math.max(0, state.stress - emergencyStressRelief);
  const spend = [...state.spend, { label: "Séjour express · départ immédiat", amount: -emergencyHolidayCost }];
  const trip = { ...emergencyBreak, due: Math.floor(state.week / weeksPerMonth) + 1, departWeek: state.week,
    returns: state.week + 1, resume: state.trip?.returns === undefined ? state.trip : undefined };
  return { ...life, cash: life.cash - emergencyHolidayCost, adult: { ...state, trip, stress,
    highStressWeeks: stress < 80 ? 0 : state.highStressWeeks, spend } };
}

const localBreak = { name: "Camping près de chez moi · bus", transport: 32, lodging: 38, daily: 70 };
const premiumBreak = { name: "Barcelone · avion et hôtel", transport: 190, lodging: 260, daily: 145 };

const holidayPlans = [
  { name: "Chez mes parents · train", transport: 82, lodging: 0, daily: 85, family: true },
  { name: "Maison de vacances familiale · voiture", transport: 110, lodging: 0, daily: 105, family: true },
  { name: "Côte Atlantique · location partagée", transport: 108, lodging: 130, daily: 120 },
  { name: "Alpes · randonnée et camping", transport: 95, lodging: 85, daily: 105 },
  { name: "Norvège · train et auberge", transport: 235, lodging: 190, daily: 125 },
  { name: "Bretagne · maison au bord de l’eau", transport: 85, lodging: 155, daily: 115 },
];

export function tripWeeks(trip: Trip) {
  return trip.weeks ?? 1;
}

export function tripTotal(trip: Trip) {
  return trip.transport + trip.stay + trip.other;
}

export function tripRecovery(trip: Trip) {
  const price = tripTotal(trip);
  return price >= 1100 ? 100 : price >= 750 ? 50 : price >= 400 ? 25 : 10;
}

export function vacationRecovery(trip: Trip): TripRecovery {
  const points = tripRecovery(trip);
  return trip.recovery ?? { health: points, sleep: points, energy: points, food: points };
}

export function vacationStressRecovery(trip: Trip) {
  return Math.max(8, Math.ceil(vacationRecovery(trip).sleep / tripWeeks(trip)));
}

export function recoveryLabel(trip: Trip) {
  const { health, sleep, energy, food } = vacationRecovery(trip);
  return "Santé +" + food + " · Sommeil +" + sleep + " · Énergie +" + energy + " · Bien-être +" + health + " · Stress −" + vacationStressRecovery(trip) + "/sem.";
}

export function vacationInProgress(trip: Trip | undefined, week: number) {
  return trip?.returns !== undefined && trip.returns > week;
}

export function holidays({ life, month, draw, state }: AdultContext) {
  if (travelRestricted(state)) return event("holiday-restricted", "Voyage suspendu", "Le bracelet électronique te maintient à ton domicile pour l’instant.",
    decide("Rester dans le secteur", "Tu reportes le départ."));
  const canVisit = availableParents(life).length > 0;
  const available = holidayPlans.filter(plan => canVisit || !plan.family);
  const start = Math.floor(draw(13107) * available.length);
  const picks = [localBreak, available[start], premiumBreak];
  return event("holiday", "Des vacances à préparer", "Choisis deux ou trois semaines. Le trajet est payé une fois, l’hébergement et les dépenses sur place augmentent avec la durée. Départ dans deux mois.",
    ...picks.flatMap(plan => ([2, 3] as const).map(weeks => {
      const trip: Trip = { name: plan.name, due: month + 2, transport: plan.transport, stay: plan.lodging * weeks, other: plan.daily * weeks, weeks };
      return decide(trip.name + " · " + weeks + " semaines · " + tripTotal(trip) + " €", "Le voyage est noté. Ton budget sera débité au départ.", {
        detail: "Trajet " + trip.transport + " € · Logement " + trip.stay + " € · Sur place " + trip.other + " € · Au retour : " + recoveryLabel(trip),
        resolve: () => ({ trip }),
      });
    })),
    decide("Passer les vacances près de chez moi", "Tu gardes ton budget libre et tu prévois des activités à proximité.", { well: 4 }));
}

export function holidayEvent({ life, state, month }: AdultContext) {
  const { week, trip } = state;
  if (!trip) return;
  if (vacationInProgress(trip, week)) return event("holiday-week", trip.name,
    "Semaine " + (tripWeeks(trip) - ((trip.returns ?? week) - week) + 1) + " sur " + tripWeeks(trip) + ". Tes dépenses habituelles continuent."
      + (trip.unpaidOnly && state.work.status === "working" && life.age < retirementAge ? " Cette semaine est sans solde." : ""),
    decide("Prendre une semaine de repos", "Tu lèves le pied. La récupération du séjour sera appliquée au retour."),
    decide("Participer aux activités prévues", "Tu profites des activités déjà comprises dans ton budget.", { ties: 2, exertion: trip.name.includes("randonnée") ? 8 : undefined }));
  if (trip.returns !== undefined || (trip.departWeek === undefined ? month < trip.due || month === trip.due && week % weeksPerMonth < 2 : week < trip.departWeek)) return;
  if (travelRestricted(state)) return event("holiday-restricted", "Départ suspendu", "Tu ne peux pas partir en vacances pendant le placement sous bracelet électronique.",
    decide("Annuler le séjour sans partir", "Le voyage est retiré de tes projets.", { resolve: () => ({ trip: null }) }));
  const duration = tripWeeks(trip);
  if (!trip.reviewed && trip.stay > 0) return event("travel-review", "Ton séjour approche",
    trip.name + " · " + duration + (duration === 1 ? " semaine" : " semaines") + ". Le budget prévu est de " + tripTotal(trip) + " €.",
    decide("Garder ma réservation", "Tu gardes le séjour tel qu’il est prévu.", { resolve: () => ({ trip: { ...trip, reviewed: true } }) }),
    decide("Trouver un hébergement moins cher", "Tu choisis une formule plus économique à la même destination.", {
      resolve: () => ({ trip: { ...trip, reviewed: true, stay: Math.ceil(trip.stay * .55) } }),
    }),
    decide("Annuler mon séjour", "Le voyage est retiré de tes dépenses prévues.", { resolve: () => ({ trip: null }) }));
  const leave = previewLeave(state, duration, trip.unpaidOnly);
  const leaveDetail = state.work.status === "working" && life.age < retirementAge
    ? " Congés estimés au départ · " + leave.paid + " j. payés, " + leave.unpaid + " j. sans solde." : "";
  return event("holiday-start", "Départ en vacances", trip.name + " · " + duration + (duration === 1 ? " semaine" : " semaines") + ". Le transport, l’hébergement et les activités sont débités au départ. Au retour : " + recoveryLabel(trip) + "." + leaveDetail,
    pay("Partir en vacances", tripTotal(trip), "Tu commences ton séjour. Les frais figurent dans ton bilan.", {
      resolve: () => ({
        trip: { ...trip, due: month, returns: week + duration },
        spendEntries: [
          { label: "Vacances · transport", amount: -trip.transport },
          { label: "Vacances · hébergement", amount: -trip.stay },
          { label: "Vacances · repas et sorties", amount: -trip.other },
        ].filter(entry => entry.amount !== 0),
      }),
    }),
    decide("Renoncer au départ", "Tu évites la dépense et libères le budget prévu.", { resolve: () => ({ trip: null }) }));
}
