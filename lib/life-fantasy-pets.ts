import { fantasyPets, type FantasyPetKind } from "./life-pets";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

const encounters: Record<FantasyPetKind, string> = {
  frimousse: "À son mariage, le Yéti te présente une boule de poils qui laisse des glaçons sur son passage.",
  bullune: "Le martien débarque avec un petit animal qui nage dans des bulles flottantes.",
  coquille: "Une collectionneuse d’étoiles ouvre sa valise. Une petite galaxie tourne dans la coquille de son compagnon.",
  braisillon: "Le pigeon en cravate te présente un drôle d’animal qui fait griller le pain quand il éternue.",
};

export function fantasyPetGift(context: AdultContext, kind: FantasyPetKind, remaining = context.state.followUps) {
  if (context.state.pet) return;
  const animal = fantasyPets[kind];
  const clear = { followUps: remaining };
  return event("fantasy-pet-" + kind, "Un cadeau insolite · " + animal.label,
    encounters[kind] + " L’animal est offert. Prévois " + animal.monthly + " €/mois d’entretien. Les gros soins peuvent atteindre " + animal.treatment + " €, et cette espèce vit entre " + animal.lifespan[0] + " et " + animal.lifespan[1] + " ans.",
    pay("Accepter le cadeau", animal.setup, "Tu accueilles l’animal et aménages son habitat.", {
      well: 7, namePrompt: kind, detail: animal.equipment + " · " + animal.setup + " € à l’installation",
      resolve: ({ state }, name) => ({
        ...clear,
        pet: { kind, name, health: 85, portraitSeed: state.week },
        label: "Installation · " + animal.equipment + " · " + name,
        note: name + " rejoint ton foyer. Seul l’habitat est débité aujourd’hui.",
      }),
    }),
    decide("Remercier et décliner", "Le visiteur repart avec son compagnon.", { resolve: () => clear }));
}
