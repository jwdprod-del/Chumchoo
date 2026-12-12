import { longState } from "./life-long";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export function karmaScore(value: number) {
  return Math.max(-100, Math.min(100, value));
}

export function karmaEvent({ life, state, draw }: AdultContext) {
  const { week, recent } = state;
  if (week < 4) return;
  const karma = state.karma ?? 0;
  const long = longState(state.long);
  const transport = long.transport?.kind;
  const station = transport === "metro" ? "En sortant du métro" : transport === "bus" ? "À l’arrêt de bus" : transport === "train" ? "Près de la gare" : "Dans la rue";
  const publicTransport = !transport || ["metro", "bus", "train"].includes(transport);
  if (!recent.includes("give-help") && draw(92061) < (publicTransport ? .10 : .027)) {
    const charity = draw(92063) < .40;
    const amount = charity ? 18 : 4;
    return event("give-help", charity ? "Un don pour une association ?" : "Quelqu’un te demande un coup de main",
      charity ? "Une association de quartier organise une collecte pour des repas et des produits d’hygiène."
        : station + ", une personne te demande quelques euros pour manger.",
      pay(charity ? "Faire un don" : "Donner quelques euros", amount, "Tu donnes un coup de main avec ton budget.", {
        expense: charity ? "Don à une association" : "Aide ponctuelle", karma: charity ? 9 : 6, well: 3,
      }),
      decide(charity ? "Consacrer un peu de temps à la collecte" : "Écouter et proposer une autre forme d’aide", "Tu donnes un peu de ton temps.", {
        ties: 2, karma: 5,
      }),
      decide("Passer mon chemin", "Tu ignores la demande et poursuis ton chemin.", { karma: -3 }));
  }
  if (karma >= 20 && !recent.includes("karma-thanks") && draw(92067) < .022 + karma / 1800) {
    return event("karma-thanks", "Un coup de pouce en retour", "Des personnes du quartier ont apprécié ton aide. On te propose une petite mission payée ou une initiation offerte.",
      decide("Accepter la mission", "La rémunération apparaît dans le bilan.", {
        income: 110, well: 3, expense: "Mission proposée par le quartier", resolve: () => ({ taxableIncome: 110 }),
      }),
      decide("Choisir l’initiation", "Tu apprends quelque chose de nouveau.", { skills: 5, ties: 3 }),
      decide("Remercier et décliner", "Tu remercies les personnes qui ont pensé à toi."));
  }
  if (karma > -18 || recent.includes("karma-risk") || draw(92071) >= .055 - karma / 1800) return;
  return event("karma-risk", "Une fréquentation qui t’attire des ennuis", "Une connaissance t’incite à rester dans un réseau qui contourne les règles. Cette influence t’expose à des problèmes financiers et fragilise tes liens.",
    decide("Rester dans ce réseau", "Tu gagnes de l’influence dans ce réseau. Le risque d’ennuis augmente et ton entourage prend ses distances.", {
      ties: -6, karma: -6, stress: 10, risk: "Risque de dépense imprévue",
      resolve: () => ({ riskySkill: 13, cost: draw(92073) < .27 ? 65 : 0, label: "Dépense imprévue liée au réseau" }),
    }),
    decide("Couper les ponts et chercher un soutien", "Tu poursuis ta vie ailleurs et tu commences à prendre tes distances.", {
      karma: 9, stress: -9, resolve: () => ({ riskySkill: -8 }),
    }));
}
