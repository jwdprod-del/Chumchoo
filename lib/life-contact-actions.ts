import type { Life } from "./life-game";
import type { AdultLife } from "./life-adult";
import { familyFor } from "./life-family";
import { gifts } from "./life-gifts";
import { longState } from "./life-long";
import type { OutingContact } from "./life-planned-outing";
import { separatePartners, socialState, spendTime } from "./life-social";
import { custodyAfterSeparation } from "./life-support";

export function offerContactGift(life: Life, state: AdultLife, contact: OutingContact, name: string, giftId: number) {
  const gift = gifts.find(item => item.id === giftId);
  const eventId = "contact-gift-" + contact;
  if (!gift || life.cash < gift.cost || life.journal.some(entry => entry.eventId === eventId && entry.week === state.week)) return life;
  const social = socialState(state.social);
  const partner = social.partner;
  const family = familyFor(life);
  return {
    ...life, cash: life.cash - gift.cost, ties: Math.min(100, life.ties + 2),
    family: typeof contact === "string" ? { ...family, bond: Math.min(100, family.bond + 5) } : life.family,
    adult: { ...state, social: { ...social,
      partner: partner?.person.seed === contact ? spendTime(partner, state.week, 6) : partner,
      friends: social.friends.map(friend => friend.person.seed === contact ? spendTime(friend, state.week, 6) : friend),
      contacts: social.contacts?.map(item => item.person.seed === contact ? spendTime(item, state.week, 6) : item),
    }, spend: [...state.spend, { label: "Cadeau pour " + name, amount: -gift.cost }] },
    journal: [{ age: life.age, week: state.week, eventId, event: "Un cadeau pour " + name, note: "Tu offres « " + gift.name + " » à " + name + ".", change: -gift.cost }, ...life.journal],
  };
}

export function endContactRelationship(life: Life, state: AdultLife, seed: number): Life {
  const social = socialState(state.social);
  const partner = social.partner;
  const name = partner?.person.seed === seed && partner.status !== "separated" ? partner.person.name
    : social.affair?.person.seed === seed ? social.affair.person.name
    : social.courtship?.person.seed === seed ? social.courtship.person.name
    : social.friends.find(friend => friend.person.seed === seed)?.person.name;
  if (!name) return life;
  const next = partner?.person.seed === seed && partner.status !== "separated"
    ? { ...separatePartners(social, "Séparation à ton initiative", state.week), pendingApproach: undefined, pendingFlirt: undefined }
    : social.affair?.person.seed === seed ? { ...social, affair: undefined }
    : social.courtship?.person.seed === seed ? { ...social, courtship: undefined }
    : { ...social, friends: social.friends.filter(friend => friend.person.seed !== seed) };
  return { ...life, adult: { ...state, social: next, long: custodyAfterSeparation(longState(state.long), partner, next, state.week) },
    journal: [{ age: life.age, week: state.week, eventId: "contact-separation", event: "Relation terminée",
      note: "Tu mets fin à ta relation avec " + name + ".", change: 0 }, ...life.journal] };
}
