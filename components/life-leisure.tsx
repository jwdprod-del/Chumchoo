import { LifeArt } from "./life-art";
import { disciplines } from "../lib/life-training";
import { adultClubGain, hobbies, sportSupplies, takeHobby, useSportSupply } from "../lib/life-leisure";
import type { Life } from "../lib/life-game";
import type { AdultLife } from "../lib/life-adult";
import { needsFor } from "../lib/life-needs";
import { euros } from "./use-local";
import { GamePanel } from "./game-panel";

export function LeisurePanel({ life, state, onSave, onClose }: {life: Life; state: AdultLife; onSave: (life: Life) => void; onClose: () => void}) {
  const subscription = state.long?.hobby;
  return <GamePanel title="Loisirs et passions" onClose={onClose}>
    <p>{subscription === undefined ? "Choisis une activité ponctuelle ou un abonnement mensuel." : "Abonnement actif · " + hobbies[subscription].label}</p>
    {subscription !== undefined && <button className="button outline" onClick={() => onSave(takeHobby(life, state, subscription, "cancel"))}>Arrêter l’abonnement</button>}
    <div className="game-vehicle-list">{hobbies.map((item, index) => <article className="card" key={item.label}>
      <LifeArt sheet="loisirs" index={index}/>
      <h3>{item.label}</h3>
      <p>{euros.format(item.cost)} · +{item.health} santé · −{item.exertion} énergie</p>
      <p>Abonnement · +{adultClubGain} point/mois en {disciplines[item.discipline].label.toLowerCase()}</p>
      <div className="actions">
        <button className="button outline" disabled={state.hobbyWeek === state.week || life.cash < item.cost}
          onClick={() => onSave(takeHobby(life, state, index, "once"))}>Faire une sortie</button>
        <button className="button outline" disabled={subscription === index} onClick={() => onSave(takeHobby(life, state, index, "subscription"))}>
          {subscription === index ? "Abonnement actif" : subscription === undefined ? "M’abonner" : "Changer d’abonnement"}
        </button>
      </div>
    </article>)}</div>
  </GamePanel>;
}

export function SportShop({ life, state, onSave, onClose }: {life: Life; state: AdultLife; onSave: (life: Life) => void; onClose: () => void}) {
  return <GamePanel title="Boutique sportive" onClose={onClose}>
    <p>Les points d’énergie sont des effets fictifs propres au jeu.</p>
    <div className="game-choices">{sportSupplies.map(([label, cost, energy], index) => <button key={label} className="button outline"
      disabled={life.cash < cost || state.supplementWeek === state.week || needsFor(state).energy >= 100}
      onClick={() => onSave(useSportSupply(life, state, index))}><LifeArt sheet="sport" index={index} size="tile"/>
        <span>{label} · {euros.format(cost)} · +{energy} énergie</span></button>)}</div>
  </GamePanel>;
}
