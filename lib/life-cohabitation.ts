import { householdBudgetLabels, householdShare } from "./life-household-budget";
import { spendTime, type Partner, type SocialState } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export function moveTogether(context: AdultContext, social: SocialState, partner: Partner, initiated = false) {
  const { person } = partner;
  const next = (budget: Partner["budget"]) => ({ ...spendTime(partner, context.state.week, 10), status: "together" as const, budget });
  const monthly = householdShare(context.life, context.state, next("income")).income;
  return { ...event("move-together", "Habiter ensemble ?",
    (initiated ? "Tu as proposé à " + person.name + " d’habiter ensemble. L’idée lui plaît."
      : person.name + " te propose d’habiter ensemble.") + " Son revenu simulé est de " + monthly + " € par mois. Vous pouvez choisir comment payer les charges communes.",
    ...(["separate", "equal", "income"] as const).map(budget => {
      const proposed = next(budget);
      const share = householdShare(context.life, context.state, proposed);
      const signed = share.contribution - share.extra;
      return pay(householdBudgetLabels[budget], 155, "Vous emménagez ensemble. La nouvelle organisation sera appliquée dès la semaine prochaine.", {
        expense: "Installation du couple", detail: "Contribution de " + person.name + " : " + share.contribution + " €/mois · effet estimé sur ton budget " + (signed >= 0 ? "+" : "") + signed + " €/mois",
        resolve: () => ({ social: { ...social, partner: proposed } }),
      });
    }),
    decide("Rester en couple, chacun chez soi", "Vous prenez votre temps et gardez deux logements.",
      { resolve: () => ({ social: { ...social, partner: { ...spendTime(partner, context.state.week, 4), moveDiscussedAt: context.state.week } } }) })), person };
}
