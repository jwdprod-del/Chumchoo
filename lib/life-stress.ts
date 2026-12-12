import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export const highStress = 80;
export const stressConsultation = { cost: 28, relief: 25 };

export function stressEvent({ life, state, draw }: AdultContext) {
  const weeks = state.highStressWeeks ?? 0;
  if (state.stress >= highStress && weeks >= 20 && !state.recent.includes("stress-follow-up") && draw(93783) < .07) {
    return event("stress-follow-up", "Des symptômes qui durent", "Le manque de sommeil et les maux de tête perturbent ton quotidien. Une consultation et des examens sont prévus.",
      pay("Faire le bilan et commencer le suivi", 65, "Le bilan et les premiers rendez-vous s’ajoutent à tes dépenses.", { essential: true, stress: -32 }),
      pay("Faire le bilan et reporter le suivi", 40, "Le bilan est payé. Les symptômes peuvent revenir.", { essential: true, well: -6, sleep: -8 }));
  }
  if (state.stress >= highStress && weeks >= 4 && !state.recent.includes("stress-symptoms") && draw(93777) < Math.min(.38, .08 + weeks / 160)) {
    const symptom = ["des nuits hachées et des maux de tête", "des troubles digestifs", "des palpitations qui t’inquiètent"][Math.floor(draw(93778) * 3)];
    return event("stress-symptoms", "Un stress qui s’installe", "Depuis plusieurs semaines, la pression reste élevée. Tu remarques " + symptom + ".",
      pay("Faire le point en consultation", stressConsultation.cost, "Tu demandes un avis et mets en place un suivi.", { essential: true, stress: -stressConsultation.relief }),
      decide("Prendre du repos avant de décider", "Tu te donnes du temps pour récupérer.", { care: "rest" }),
      decide("Reporter", "Les symptômes persistent. Tu pourras demander de l’aide plus tard.", { stress: 5, sleep: -8, well: -5 }));
  }
  if (state.stress >= highStress && weeks > 0 && !state.recent.includes("stress-alert") && !state.recent.includes("stress-symptoms")) {
    return event("stress-alert", "La pression monte", "Ton stress atteint " + state.stress + "/100. Tu peux te faire accompagner ou voir comment tu te sens après une pause.",
      pay("Consulter pour être accompagné", stressConsultation.cost, "Tu parles des difficultés qui s’accumulent.", { essential: true, stress: -stressConsultation.relief }),
      decide("Faire une pause et dormir", "Tu prends le temps de récupérer.", { care: "rest" }),
      decide("Continuer malgré la pression", "Tu reportes la décision.", { stress: 4 }));
  }
  if (life.age >= 45 && !state.long?.condition && draw(93781) < .00025) {
    return event("cancer-diagnosis", "Un diagnostic inattendu", "Des examens ont révélé un cancer. L’équipe médicale te propose un suivi et t’explique les prochaines étapes.",
      pay("Commencer le suivi et organiser mon budget", 45, "Tu prévois les trajets et les frais annexes du suivi.",
        { essential: true, resolve: () => ({ long: { condition: "cancer" } }) }),
      decide("En parler à un proche avant le prochain rendez-vous", "Tu demandes du soutien. Le suivi figure dans ton budget.",
        { ties: 4, resolve: () => ({ long: { condition: "cancer" } }) }));
  }
}
