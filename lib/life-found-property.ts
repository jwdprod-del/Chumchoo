import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
import type { FollowUp } from "./life-stories";

export const envelopeTitle = "Le dessous du tapis";
const envelopeAmount = 160;
export type FoundPropertyFollowUp = {
  type: "found-property";
  due: number;
  outcome: "returned" | "search" | "abduction";
};

export function envelopeEvent(context: AdultContext, id = "found-envelope") {
  const { state, draw } = context;
  function schedule(outcome: FoundPropertyFollowUp["outcome"]) {
    const next: FoundPropertyFollowUp = { type: "found-property", due: state.week + 2 + Math.floor(draw(19361) * 4), outcome };
    return { followUps: [...(state.followUps ?? []), next] };
  }
  const returnEnvelope = { karma: 8, resolve: () => schedule("returned") };
  return event(id, envelopeTitle,
    "Près des boîtes aux lettres, une enveloppe contient " + envelopeAmount + " €. Aucun nom, juste un chat dessiné au feutre.",
    decide("Signaler la trouvaille sans dévoiler le montant", "Tu laisses un mot dans le hall pour retrouver la personne qui a perdu l’enveloppe.", returnEnvelope),
    decide("Remettre l’enveloppe à la gardienne", "La gardienne met l’enveloppe de côté en attendant que quelqu’un décrive ce qu’il a perdu.", returnEnvelope),
    decide("Garder l’argent pour moi", "Tu prends les billets. Impossible de savoir qui repassera les chercher.", {
      karma: -9, income: envelopeAmount, risk: "Risque de conséquences plus tard", expense: "Argent gardé · enveloppe du hall",
      resolve: () => schedule(draw(19363) < .04 ? "abduction" : "search"),
    }),
    decide("Laisser l’enveloppe sur place", "Tu refermes l’enveloppe et la laisses où tu l’as trouvée."));
}

export function foundPropertyFollowUp(next: FoundPropertyFollowUp, remaining: FollowUp[]) {
  const resolve = () => ({ followUps: remaining });
  switch (next.outcome) {
    case "returned":
      return event("found-envelope-thanks", "Le chat au feutre",
        "Une voisine a reconnu son dessin. Elle a pu récupérer la collecte prévue pour le vétérinaire. Elle laisse un mot de remerciement dans le hall.",
        decide("Lire son mot", "Tu découvres à quoi devait servir l’argent et pourquoi ton geste comptait.", { well: 4, ties: 3, resolve }));
    case "search":
      return event("found-envelope-search", "On cherche l’enveloppe",
        "Une voisine fait le tour de l’immeuble. Elle décrit le chat au feutre et explique que la collecte devait payer des soins vétérinaires.",
        pay("Rendre les " + envelopeAmount + " € et m’excuser", envelopeAmount, "La collecte est reconstituée. Il faudra du temps pour retrouver sa confiance.",
          { essential: true, karma: 5, stress: -6, resolve }),
        decide("Prétendre que je n’ai rien vu", "La voisine repart sans sa collecte. Garder le secret te pèse.",
          { karma: -5, ties: -4, stress: 10, sleep: -8, resolve }));
    case "abduction":
      return event("found-envelope-abduction", "Des nouvelles après une disparition",
        "Des inconnus qui cherchaient l’enveloppe t’ont retenu contre ton gré le temps d’une soirée. Tu es de retour chez toi, en sécurité, et sous le choc.",
        decide("Signaler ce qui s’est passé et demander du soutien", "Tu racontes ce qui t’est arrivé et tu prends le temps de récupérer.",
          { stress: 10, sleep: -8, well: -6, resolve }),
        decide("Rentrer et en parler plus tard", "Tu as besoin de recul. Les nuits qui suivent sont agitées.",
          { stress: 18, sleep: -15, well: -10, resolve }));
  }
}
