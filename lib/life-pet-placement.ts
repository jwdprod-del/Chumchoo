import { karmaScore } from "./life-karma";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { petCatalog, type PetKind } from "./life-pets";
import { socialState, spendTime } from "./life-social";

const resaleValues: Record<PetKind, number> = {
  poisson: 12, lapin: 45, chat: 70, chien: 135, oiseau: 65, tortue: 135,
  serpent: 175, lézard: 150, araignée: 85, braisillon: 850, frimousse: 1700,
  bullune: 2900, coquille: 6200,
};

export function petPrices(kind: PetKind) {
  const species = petCatalog[kind];
  return { purchase: "adoption" in species ? species.adoption : 0, resale: resaleValues[kind] };
}

export type PetPlacement = { kind: "sell" | "abandon" | "kill" } | { kind: "gift"; friend: number };

export function placePet(life: Life, state: AdultLife, action: PetPlacement) {
  const pet = state.pet;
  if (!pet || state.ended || state.justice?.case?.stage === "custody") return;
  const name = pet.name ?? petCatalog[pet.kind].label;
  const social = socialState(state.social);
  const friend = action.kind === "gift" ? social.friends.find(bond => bond.person.seed === action.friend) : undefined;
  if (action.kind === "gift" && !friend) return;
  const offense = action.kind === "abandon" ? "abandon" : action.kind === "kill" ? "kill" : undefined;
  const credit = action.kind === "sell" ? petPrices(pet.kind).resale : 0;
  const note = action.kind === "sell" ? name + " a été revendu. Le montant est inscrit dans ton budget."
    : friend ? name + " vit désormais chez " + friend.person.name + "."
      : offense === "abandon" ? "Tu as abandonné " + name + ". Une enquête pourrait suivre."
        : "Tu as tué " + name + ". Une enquête pourrait suivre.";
  const next: Life = {
    ...life, cash: life.cash + credit,
    well: Math.max(0, life.well - (offense === "kill" ? 14 : offense ? 8 : 0)),
    journal: [{ age: life.age, week: state.week, event: "Départ d’un animal", note, pivotal: true, change: credit }, ...life.journal],
    adult: {
      ...state, pet: undefined,
      karma: karmaScore((state.karma ?? 0) + (offense === "kill" ? -22 : offense ? -13 : friend ? 4 : 0)),
      petMemorial: offense === "kill" ? { name, week: state.week, kind: pet.kind, oldAge: false } : undefined,
      spend: credit ? [...state.spend, { label: "Revente d’un animal · " + name, amount: credit }] : state.spend,
      social: friend ? { ...social, friends: social.friends.map(bond => bond === friend ? spendTime(bond, state.week, 5) : bond) } : state.social,
      justice: offense ? { ...state.justice, petCases: [
        ...(state.justice?.petCases ?? []), { kind: offense, due: state.week + (offense === "kill" ? 3 : 6) },
      ] } : state.justice,
    },
  };
  return { life: next, message: note };
}
