import { longState } from "./life-long";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
import type { License } from "./life-vehicles";

export type Driving = { points: number; style: number; suspended?: License[]; rehabilitation?: boolean; recoveryAt?: number };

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
    const speed = driving.style >= 1 && draw(54813) < .72;
    const points = Math.max(0, driving.points - (speed ? Math.min(5, 2 + Math.floor(driving.style / 2)) : 0));
    const suspended = points ? undefined : long.licenses.filter(item => item !== "caces");
    const amount = speed ? 155 + driving.style * 25 : 55;
    return event("driving-fine", speed ? "Une amende pour excès de vitesse" : "Une amende de stationnement",
      speed ? "Le contrôle a relevé un excès de vitesse." + (suspended ? " Le permis est suspendu." : " Ton solde de points baisse.")
        : "Une amende de stationnement arrive. Elle n’enlève pas de points dans cette simulation.",
      pay("Régler l’amende", amount, "L’amende apparaît au bilan.", { essential: true, expense: "Amende de conduite",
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
