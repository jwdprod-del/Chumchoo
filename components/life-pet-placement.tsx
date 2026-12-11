import { useState } from "react";
import type { AdultLife, Pet } from "../lib/life-adult";
import { petCatalog } from "../lib/life-pets";
import { petPrices, type PetPlacement } from "../lib/life-pet-placement";
import { euros } from "./use-local";

export function PetPlacementMenu({ pet, social, onPlace }: {
  pet: Pet; social: AdultLife["social"]; onPlace: (action: PetPlacement) => void;
}) {
  const [picked, setPicked] = useState<{ action: PetPlacement; label: string }>();
  const species = petCatalog[pet.kind];
  const name = pet.name ?? species.label;
  const { purchase, resale } = petPrices(pet.kind);

  if (picked) return <div className="pet-placement">
    <h3>{picked.label}</h3>
    <p>{picked.action.kind === "abandon" || picked.action.kind === "kill"
      ? "Dans le jeu, une enquête peut conduire à un procès, une amende et une peine de prison."
      : name + " quittera ton foyer. Ce choix est définitif."}</p>
    <div className="actions">
      <button type="button" className="button outline" onClick={() => setPicked(undefined)}>Retour</button>
      <button type="button" className="button outline" onClick={() => onPlace(picked.action)}>Confirmer</button>
    </div>
  </div>;

  return <div className="pet-placement">
    <p><strong>{name}</strong> · {species.label}</p>
    <dl className="game-budget">
      <div><dt>Valeur à l’adoption</dt><dd>{purchase ? euros.format(purchase) : "Animal offert"}</dd></div>
      <div><dt>Valeur de revente</dt><dd>{euros.format(resale)}</dd></div>
      <div><dt>Entretien</dt><dd>{euros.format(species.monthly)} / mois</dd></div>
    </dl>
    <div className="game-choices">
      <button type="button" className="button outline" onClick={() => setPicked({
        action: { kind: "sell" }, label: "Revendre " + name,
      })}>Revendre l’animal <strong>{euros.format(resale)}</strong></button>
      {social?.friends.map(friend => <button key={friend.person.seed} type="button" className="button outline" onClick={() => setPicked({
        action: { kind: "gift", friend: friend.person.seed }, label: "Donner " + name + " à " + friend.person.name,
      })}>Donner à {friend.person.name}</button>)}
      <button type="button" className="button outline" onClick={() => setPicked({
        action: { kind: "abandon" }, label: "Abandonner " + name,
      })}>Abandonner l’animal</button>
      <button type="button" className="button outline" onClick={() => setPicked({
        action: { kind: "kill" }, label: "Tuer " + name,
      })}>Tuer l’animal</button>
    </div>
  </div>;
}
