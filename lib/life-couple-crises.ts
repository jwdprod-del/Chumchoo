import { reactToConflict, separatePartners, type Partner, type SocialState } from "./life-social";
import { decide, event, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";

type Scenario = {
  id: string;
  title: string;
  reason: string;
  story: (name: string) => string;
  response: string;
  responseNote: string;
  strength: number;
};

const scenarios: Scenario[] = [
  {
    id: "alcohol", title: "L’alcool pèse sur le quotidien", reason: "Séparation · difficultés liées à l’alcool",
    story: name => name + " a manqué plusieurs engagements après avoir bu. La situation pèse sur ton quotidien et tu dois décider quelles limites poser.",
    response: "Poser des limites et proposer un soutien extérieur",
    responseNote: "Tu expliques les conséquences pour toi et proposes de faire appel à une aide extérieure.",
    strength: 2,
  },
  {
    id: "drugs", title: "Une consommation qui bouleverse le foyer", reason: "Séparation · difficultés liées à la consommation de drogues",
    story: name => name + " te parle d’une consommation de drogues devenue difficile à maîtriser. Des engagements communs ont été mis de côté et tu te sens dépassé.",
    response: "Proposer un accompagnement et protéger mon budget",
    responseNote: "Tu gardes des limites claires sur les dépenses et encourages ton partenaire à demander de l’aide.",
    strength: 2,
  },
  {
    id: "depression", title: "Traverser un épisode dépressif", reason: "Séparation · épuisement dans la relation",
    story: name => name + " traverse un épisode dépressif et s’isole. Tu tiens à cette personne, et tu as aussi besoin de soutien pour ne pas porter seul la situation.",
    response: "Proposer du soutien et préserver mes propres limites",
    responseNote: "Tu offres une présence et proposes de chercher du soutien. Chacun peut demander de l’aide.",
    strength: 6,
  },
  {
    id: "cheating", title: "La confiance est ébranlée", reason: "Séparation · tromperie",
    story: name => name + " te révèle avoir eu une aventure alors que vous aviez convenu d’être exclusifs. Tu peux choisir de discuter ou de partir.",
    response: "Écouter sa version et rappeler ce que j’attends de la relation",
    responseNote: "Vous débutez une discussion difficile. Il faudra du temps pour retrouver de la confiance.",
    strength: -3,
  },
  {
    id: "affair", title: "Une liaison cachée", reason: "Séparation · liaison cachée",
    story: name => "Tu apprends que " + name + " entretient depuis plusieurs mois une relation parallèle que votre accord de couple ne prévoyait pas.",
    response: "Demander une explication et prendre le temps de réfléchir",
    responseNote: "Vous parlez de ce qui a été caché. Tu gardes la possibilité de partir plus tard.",
    strength: -7,
  },
];

export function coupleCrisis(context: AdultContext, social: SocialState, partner: Partner): WeeklyEvent | undefined {
  const { week, recent } = context.state;
  if (partner.status === "separated" || week - partner.since < 5
    || recent.some(id => id.startsWith("couple-crisis-")) || context.draw(7349) >= 0.12) return;
  const { person } = partner;
  const close = (reason: string, well: number) => ({ social: separatePartners(social, reason, week), well });

  if (context.draw(7351) < 0.10) {
    const reason = "Séparation · violences conjugales";
    return { ...event("couple-crisis-violence", "Se mettre en sécurité",
      person.name + " t’a frappé. Tu peux te mettre à l’abri et quitter la relation dès maintenant.",
      decide("Me mettre à l’abri et demander de l’aide", "Tu te mets en sécurité et demandes du soutien. La vie de couple s’arrête.", { ties: 3, resolve: () => close(reason, -5) }),
      decide("Quitter la relation et rejoindre un lieu sûr", "Tu te mets à l’abri. Tu pourras régler les démarches ensuite, sans partager le foyer.", { resolve: () => close(reason, -7) })),
    person };
  }

  const eligible = scenarios.filter(scene => scene.id !== "affair" || week - partner.since >= 12);
  const scene = eligible[Math.floor(context.draw(7353) * eligible.length)];
  const adultery = scene.id === "affair" && partner.status === "married";
  const reason = adultery ? "Séparation · liaison adultère" : scene.reason;
  const react = (strength: number, tension: number) => ({
    social: { ...social, partner: reactToConflict(partner, week, strength, tension) },
  });
  return { ...event("couple-crisis-" + scene.id, adultery ? "Une liaison adultère" : scene.title, scene.story(person.name),
    decide(scene.response, scene.responseNote, { resolve: () => react(scene.strength, scene.strength > 0 ? -1 : 1) }),
    decide("Prendre de la distance avant de décider", "Tu prends du temps pour réfléchir à ce dont tu as besoin.", { resolve: () => react(-5, 0) }),
    decide("Mettre fin à la relation", "Tu choisis de quitter la relation. Le motif reste dans l’historique.", { resolve: () => close(reason, -5) })),
  person };
}
