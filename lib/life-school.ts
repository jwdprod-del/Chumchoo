import { childAge, longState, type Child } from "./life-long";
import { hash } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export function schoolScore(child: Child, seed: number) {
  return child.schoolScore ?? 25 + hash(seed ^ Math.imul(child.born + 1, 23719)) % 70;
}

export function schoolLevel(age: number) {
  return age < 3 || age >= 18 ? undefined : age < 6 ? "Maternelle" : age < 11 ? "Primaire" : age < 15 ? "Collège" : "Lycée";
}

export function schoolResult(score: number) {
  return score >= 82 ? "Excellent bulletin" : score >= 65 ? "Très bon niveau" : score >= 48 ? "S’en sort bien" : score >= 33 ? "En difficulté" : "Gros décrochage";
}

export function childInteraction(context: AdultContext, child: Child) {
  const { state, life, draw } = context;
  const age = childAge(child, state.week);
  if (age >= 18) return;
  const long = longState(state.long);
  const score = schoolScore(child, life.seed);
  const improve = (change: number) => ({ long: { children: long.children.map(item => item.born === child.born
    ? { ...item, schoolScore: Math.min(100, Math.max(0, score + change)) } : item) } });
  if (age >= 3 && draw(67903) < .38) {
    const mishaps = age < 8 ? [
      ["Un dessin grandeur nature", "a redécoré le mur du salon au feutre.", 28],
      ["Le match dans le salon", "a cassé un cadre en jouant au ballon dans le salon.", 42],
    ] as const : age < 12 ? [
      ["Une bêtise à la récré", "a fissuré une vitre pendant un défi à la récré.", 68],
      ["La commande surprise", "a utilisé ton téléphone pour passer une commande sans demander.", 54],
      ["Une mauvaise idée entre amis", "a abîmé le vélo d’un voisin pour faire rire la bande.", 76],
    ] as const : [
      ["Le studio improvisé", "a emprunté le matériel de son club pour enregistrer un clip. Un pied de micro est cassé.", 95],
      ["La soirée qui déborde", "a invité toute la bande sans prévenir. Une porte et un luminaire sont à réparer.", 160],
      ["Un défi de skate mal calculé", "a endommagé le portail du voisin en tournant une vidéo.", 125],
    ] as const;
    const [title, story, cost] = mishaps[Math.floor(draw(67907) * mishaps.length)];
    return event("child-mishap", title + " avec " + child.name, child.name + " " + story + " Tu peux choisir comment vous gérez la suite.",
      pay("En parler et réparer ensemble", cost, "Vous réparez et discutez des conséquences.", { essential: true, ties: 5, expense: "Réparation après une bêtise" }),
      pay("Payer et passer à autre chose", cost, "Tu règles les dégâts et remets la discussion à plus tard.", { essential: true, expense: "Réparation après une bêtise" }));
  }
  if (age < 6) return;
  return event("child-report", "Le bulletin de " + child.name,
    schoolLevel(age) + " · " + schoolResult(score) + ". " + (score >= 65 ? "Ton enfant te montre ses résultats avec fierté."
      : "Ton enfant hésite à t’en parler. Vous pouvez choisir comment avancer."),
    decide(score >= 65 ? "Fêter les progrès et parler de la suite" : "Revoir les devoirs ensemble", "Ton enfant se sent écouté et trouve ses repères.", { ties: 4, resolve: () => improve(8) }),
    pay("Payer quelques séances de soutien", 52, "Ton enfant travaille les points qui lui posent problème.", { resolve: () => improve(16) }),
    decide("Faire le point plus tard", "La situation scolaire évolue sans accompagnement cette fois.", { resolve: () => improve(score < 50 ? -7 : 0) }));
}
