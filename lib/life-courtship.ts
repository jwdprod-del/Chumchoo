import { affinity, beginBond, socialState, type Bond, type Person, type SocialState } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export type Courtship = {
  person: Person;
  steps: number;
  rapport: number;
  due: number;
  source?: Bond["source"];
};

export const courtshipLength = 5;

export function startCourtship(social: SocialState, person: Person, week: number, source?: Bond["source"]) {
  return { ...social, courtship: { person, source, steps: 0, rapport: 0, due: week + 2 } };
}

export function completeDate(courtship: Courtship, week: number, points: number): Courtship {
  const steps = courtship.steps + 1;
  return { ...courtship, steps, rapport: courtship.rapport + points, due: week + (steps >= courtshipLength ? 1 : 2) };
}

const scenes = [
  ["Un premier rendez-vous", " vous retrouve autour d’un café. La conversation démarre timidement, puis la personne te raconte ce qu’elle aime faire le week-end.",
    "M’intéresser à ce qu’elle me raconte", "Parler un peu de moi et laisser la conversation venir"],
  ["Une sortie à deux", " te propose de faire un tour au marché. À la fin de la balade, cette personne aimerait savoir si tu as passé un bon moment.",
    "Dire que j’ai envie qu’on se revoie", "Remercier et laisser les choses avancer doucement"],
  ["Une soirée improvisée", " a repéré un film et t’invite à partager la séance. En sortant, vous échangez vos impressions et le courant semble passer.",
    "Proposer de prolonger la soirée", "Rentrer après avoir dit que j’ai apprécié la sortie"],
  ["Un moment plus personnel", " te confie ce qui compte dans ses relations et te demande ce que tu attends d’une rencontre.",
    "Dire franchement que cette personne me plaît", "Dire que j’ai encore besoin de temps"],
  ["Un dernier rendez-vous avant d’en parler", " te propose de vous retrouver au calme. Vous repensez aux moments passés ensemble et à ce que vous ressentez.",
    "Dire que j’aimerais construire quelque chose ensemble", "Expliquer que je veux encore garder mes distances"],
] as const;

export function courtshipEvent({ life, state }: AdultContext) {
  const social = socialState(state.social);
  const courtship = social.courtship;
  if (!courtship || courtship.due > state.week) return;
  const { person, rapport, steps } = courtship;
  const close = { ...social, courtship: undefined };
  if (social.partner) return event("courtship-end", "La situation a changé", "Ta vie amoureuse a évolué depuis cette rencontre.",
    decide("Tourner la page", "Le flirt se termine.", { resolve: () => ({ social: close }) }));
  if (steps >= courtshipLength) {
    const score = affinity(life.seed, person.seed).score;
    const decided = { ...close, friends: close.friends.map(friend => friend.person.seed === person.seed ? { ...friend, romanceDeclined: true } : friend) };
    if (rapport + Math.floor(score / 20) < 9) return { ...event("courtship-end", "Vous n’attendez pas la même chose",
      "Après vos cinq rendez-vous, " + person.name + " préfère en rester là pour le moment.",
      decide("Respecter sa décision", "Vos rendez-vous prennent fin.", { resolve: () => ({ social: { ...decided, boundaries: { ...decided.boundaries, [person.seed]: { pressure: 0, kind: "date" } } } }) })), person };
    return { ...event("courtship-commit", "Et si on se mettait en couple ?",
      "Vos cinq rendez-vous ont permis de faire connaissance. " + person.name + " semble avoir envie de continuer. Tu peux aussi proposer de vous mettre ensemble.",
      decide("Proposer de se mettre ensemble", "Vous commencez une relation tous les deux.", {
        ties: 5, resolve: () => ({ social: { ...close, friends: close.friends.filter(friend => friend.person.seed !== person.seed),
          partner: { ...beginBond(person, state.week), source: courtship.source, status: "dating", strength: 56 + rapport } } }),
      }),
      decide("Refuser et en rester là", "Tu expliques ce que tu ressens. La personne respecte ta décision.", { resolve: () => ({ social: decided }) })), person };
  }
  const [title, description, positive, cautious] = scenes[steps];
  const next = (points: number) => ({ social: { ...social, courtship: {
    ...completeDate(courtship, state.week, points),
  } } });
  return { ...event("courtship-date", title + " · " + (steps + 1) + "/" + courtshipLength, person.name + description,
    decide(positive, "Vous vous rapprochez un peu plus.", { resolve: () => next(2) }),
    decide(cautious, "Tu poursuis les rendez-vous à ton rythme.", { resolve: () => next(1) }),
    decide("Mettre fin aux rendez-vous", "Tu expliques que tu préfères en rester là.", { resolve: () => ({ social: close }) })), person };
}
