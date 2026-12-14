import { completeDate, courtshipLength } from "./life-courtship";
import { outingImpact, plannedOutings } from "./life-outings";
import { socialState, spendTime } from "./life-social";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";

export function outingGuests(state: AdultLife) {
  const social = socialState(state.social);
  const partner = social.partner?.status !== "separated" ? social.partner : undefined;
  const courtship = !partner && social.courtship && social.courtship.steps < courtshipLength ? social.courtship : undefined;
  return [...(partner ? [{ person: partner.person, type: "Partenaire" }] : []),
    ...(courtship ? [{ person: courtship.person, type: "Rendez-vous" }] : []),
    ...social.friends.filter(bond => bond.person.seed !== courtship?.person.seed && bond.person.seed !== partner?.person.seed)
      .map(bond => ({ person: bond.person, type: "Amitié" }))];
}

export function canPlanOuting(state: AdultLife) {
  return !state.ended && !state.adventure && state.justice?.case?.stage !== "custody" && !state.outing
    && !state.recent.slice(0, 2).includes("planned-outing");
}

export function planOuting(life: Life, state: AdultLife, contact: number | undefined, outing: string): Life {
  if (!canPlanOuting(state) || !plannedOutings.some(item => item.id === outing)) return life;
  if (contact !== undefined && !outingGuests(state).some(guest => guest.person.seed === contact)) return life;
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
  const skip = decide("Annuler la sortie", "Tu ne dépenses rien.", { resolve: cancel });
  if (!outing) return event("planned-outing", "La sortie n’est plus disponible", "Tu peux choisir une autre activité dans le catalogue.", skip);
  const impact = outingImpact(outing);
  const purchase = { ...impact, expense: "Activité · " + outing.title };
  const alone = pay("Faire l’activité en solo", outing.cost, "Tu profites de la sortie à ton rythme.", { ...purchase, resolve: cancel });
  if ("sharedId" in plan) return event("planned-outing", outing.title, "Ta sortie avec " + plan.guest + " a été acceptée.",
    pay("Faire la sortie", outing.cost, outing.scene, { ...purchase, ties: 4, resolve: cancel }), skip);

  const social = socialState(state.social);
  if (plan.contact === undefined) return event("planned-outing", outing.title + " en solo",
    "Tu as prévu cette activité pour toi.",
    alone, skip);

  const partner = social.partner?.status !== "separated" && social.partner?.person.seed === plan.contact ? social.partner : undefined;
  const courtship = !social.partner && social.courtship?.person.seed === plan.contact && social.courtship.steps < courtshipLength ? social.courtship : undefined;
  const bond = partner ?? social.friends.find(friend => friend.person.seed === plan.contact);
  const person = courtship?.person ?? bond?.person;
  if (!person || draw(47023) >= .64 + (bond?.strength ?? 65) / 300) return event("planned-outing", "La sortie à deux est reportée",
    person ? person.name + " décline cette semaine. Tu peux maintenir ton activité en solo." : "Cette personne n’est plus disponible pour la sortie.", alone, skip);

  return { ...event("planned-outing", outing.title, person.name + " accepte ton invitation.",
    pay("Faire la sortie ensemble", outing.cost, outing.scene, { ...purchase, ties: courtship ? 2 : 4,
      detail: courtship ? "+1 rendez-vous et +2 affinité de flirt" : "+8 au lien avec " + person.name,
      resolve: () => ({ ...cancel(), social: {
        ...social, partner: partner ? spendTime(partner, state.week, 8) : social.partner,
        courtship: courtship ? completeDate(courtship, state.week, 2) : social.courtship,
        friends: courtship ? social.friends : social.friends.map(friend => friend === bond ? spendTime(friend, state.week, 8) : friend),
      } }),
    }), skip), person };
}
