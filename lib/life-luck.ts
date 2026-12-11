import type { Life } from "./life-game";
import { hash } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export type Luck = "lucky" | "unlucky";

export function luckFromSeed(seed: number): Luck {
  return hash(seed ^ 40603) % 2 === 0 ? "lucky" : "unlucky";
}

export function hasLuck(life: Life) {
  return (life.luck ?? luckFromSeed(life.seed)) === "lucky";
}

export function luckEvent({ life, state, draw }: AdultContext) {
  if (state.week < 8 || state.recent.includes("luck") || draw(40709) >= .02) return;
  if (hasLuck(life)) {
    const amount = 45 + Math.floor(draw(40711) * 11) * 10;
    return event("luck", "Un coup de bol", "Un ancien avoir oublié t’est finalement remboursé.",
      decide("Encaisser le remboursement", "Cette rentrée inattendue figure dans ton bilan.", {
        resolve: () => ({ income: amount, label: "Coup de chance · remboursement" }),
      }));
  }
  return event("luck", "La poisse, juste avant de sortir", "Tes clés se cassent et il faut faire refaire le jeu.",
    pay("Faire refaire les clés", 35 + Math.floor(draw(40711) * 7) * 10,
      "Le remplacement figure dans ton bilan.", { essential: true, expense: "Coup de malchance · clés" }));
}
