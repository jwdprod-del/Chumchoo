import { longState } from "./life-long";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
import type { License } from "./life-vehicles";

export type Driving = { points: number; style: number; suspended?: License[]; rehabilitation?: boolean; recoveryAt?: number };

const fines = [
  ["Stationnement impayé", 35, 0], ["Stationnement gênant", 55, 0], ["Stationnement sur piste cyclable", 135, 0],
  ["Éclairage défectueux", 68, 0], ["Plaque illisible", 90, 0], ["Contrôle technique expiré", 125, 0],
  ["Stationnement sur un passage piéton", 145, 0], ["Circulation dans un couloir de bus", 105, 0],
  ["Petit excès de vitesse", 85, 1], ["Vitesse excessive en ville", 165, 2], ["Excès de vitesse important", 245, 4],
  ["Téléphone au volant", 155, 3], ["Ceinture oubliée", 145, 3], ["Stop non marqué", 175, 4],
  ["Feu rouge franchi", 185, 4], ["Distance de sécurité insuffisante", 115, 3],
  ["Dépassement dangereux", 280, 5], ["Refus de priorité à un piéton", 310, 6],
  ["Conduite sous l’emprise de l’alcool", 475, 6], ["Très grand excès de vitesse", 680, 6],
] as const;

export function drivingEvent({ state, draw }: AdultContext) {
  const { week, recent } = state;
  const long = longState(state.long);
  const driving = long.driving ?? { points: 12, style: 0 };
  if (driving.suspended) {
    if (driving.rehabilitation && week >= (driving.recoveryAt ?? 0)) {
      return event("driving-exam", "Repasser mon permis", "Le stage est fini et tu peux repasser les épreuves dans la simulation.",
        pay("Repasser le permis", 490, "Tu récupères tes permis et repars avec six points.", {
          resolve: () => ({ long: { licenses: [...new Set([...(long.licenses ?? []), ...(driving.suspended ?? [])])], driving: { points: 6, style: 0 } } }),
        }),
        decide("Reporter l’examen", "La suspension continue.", { resolve: () => ({ long: { driving: { ...driving, recoveryAt: week + 5 } } }) }));
    }
    if (!driving.rehabilitation && !recent.includes("driving-stage")) return event("driving-stage", "Ton permis est suspendu", "Tu dois suivre un stage avant de repasser ton permis dans le jeu.",
      pay("Suivre le stage", 285, "Les épreuves seront accessibles dans trois semaines.", {
        resolve: () => ({ long: { driving: { ...driving, rehabilitation: true, recoveryAt: week + 3 } } }),
      }),
      decide("Attendre et me déplacer autrement", "Tu ne conduis plus pour le moment."));
    return;
  }
  const motor = long.transport?.kind === "car" ? "b" : long.transport?.kind === "moto" || long.transport?.kind === "scooter" ? "a" : undefined;
  if (!motor || !long.licenses?.includes(motor) || week < 5 || recent.some(id => id.startsWith("driving-"))) return;
  if (draw(54811) < .035 + driving.style * .012) {
    const range = driving.style > 0 && draw(54813) < .7 ? fines.slice(8) : fines.slice(0, driving.style >= 5 ? fines.length : 16);
    const [violation, amount, deduction] = range[Math.floor(draw(54819) * range.length)];
    const points = Math.max(0, driving.points - deduction);
    const suspended = points ? undefined : long.licenses.filter(item => item !== "caces");
    return event("driving-fine", "Amende · " + violation,
      "Dans le jeu : " + amount + " €" + (deduction ? " et " + deduction + " point(s) retiré(s)." : " sans retrait de points.")
        + (suspended ? " Le permis est suspendu : tu n’as plus de points." : ""),
      pay("Régler l’amende", amount, "L’amende apparaît au bilan.", { essential: true, expense: "Amende · " + violation,
        resolve: () => ({ long: { driving: { ...driving, points, suspended }, licenses: suspended ? long.licenses?.filter(item => item === "caces") : long.licenses } }),
      }));
  }
  if (draw(54817) < .075) return event("driving-style", "Une semaine au volant", "Tes habitudes de conduite influencent tes prochains contrôles.",
    decide("Adopter une conduite respectueuse", "Tu prends ton temps et réduis tes excès.", {
      resolve: () => ({ long: { driving: { ...driving, style: Math.max(0, driving.style - 2) } } }),
    }),
    decide("Continuer de rouler vite", "Tu prends une habitude risquée dans la simulation.", {
      resolve: () => ({ long: { driving: { ...driving, style: Math.min(10, driving.style + 2) } } }),
    }));
}
