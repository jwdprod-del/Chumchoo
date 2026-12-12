import { plannedOutings } from "./life-outings";
import { socialState, spendTime } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export function planOuting(life: Life, state: AdultLife, contact: number, outing: string): Life {
  const social = socialState(state.social);
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || state.outing
    || state.recent.slice(0, 2).includes("planned-outing") || !plannedOutings.some(item => item.id === outing)) return life;
  if (!social.friends.some(bond => bond.person.seed === contact)
    && !(social.partner?.status !== "separated" && social.partner?.person.seed === contact)) return life;
  return { ...life, adult: { ...state, outing: { contact, outing } } };
}

export function planSharedOuting(life: Life, state: AdultLife, id: string, guest: string, outing: string): Life {
  if (state.ended || state.adventure || state.justice?.case?.stage === "custody" || state.outing
    || state.playedOutings?.includes(id) || !plannedOutings.some(item => item.id === outing)) return life;
  return { ...life, adult: { ...state, outing: { sharedId: id, guest, outing },
    playedOutings: [...(state.playedOutings ?? []), id] } };
}

export function plannedOutingEvent({ state, draw }: AdultContext) {
  const plan = state.outing;
  if (!plan) return;
  const outing = plannedOutings.find(item => item.id === plan.outing);
  const cancel = () => ({ outing: null });
  if ("sharedId" in plan) {
    return event("planned-outing", outing?.title ?? "Sortie partagée", "Ta sortie avec " + plan.guest + " a été acceptée.",
      ...(outing ? [pay("Faire la sortie", outing.cost, outing.scene, { well: 6, ties: 4, exertion: outing.exertion,
        sleep: outing.sleep, stress: outing.stress, expense: "Sortie · " + outing.title, resolve: cancel })] : []),
      decide("Passer cette sortie", "Tu ne dépenses rien.", { resolve: cancel }));
  }
  const social = socialState(state.social);
  const partner = social.partner?.status !== "separated" && social.partner?.person.seed === plan.contact ? social.partner : undefined;
  const bond = partner ?? social.friends.find(friend => friend.person.seed === plan.contact);
  if (!bond || !outing || draw(47023) >= .64 + bond.strength / 300) return event("planned-outing", "La sortie est reportée",
    bond ? bond.person.name + " n’est pas libre cette semaine." : "Cette personne n’est plus disponible pour la sortie.",
    decide("Continuer", "Tu ne dépenses rien.", { resolve: cancel }));
  return {
    ...event("planned-outing", outing.title, bond.person.name + " accepte ton invitation.",
      pay("Faire la sortie", outing.cost, outing.scene, { well: 6, ties: 4, exertion: outing.exertion, sleep: outing.sleep, stress: outing.stress,
        expense: "Sortie · " + outing.title, resolve: () => ({ ...cancel(), social: {
          ...social, partner: partner ? spendTime(partner, state.week, 8) : social.partner,
          friends: social.friends.map(friend => friend === bond ? spendTime(friend, state.week, 8) : friend),
        } }) }),
      decide("Annuler la sortie", "Tu proposes de remettre ça à une autre fois.", { resolve: cancel })),
    person: bond.person,
  };
}
