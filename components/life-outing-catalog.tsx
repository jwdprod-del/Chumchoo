import { useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { canPlanOuting, outingFitsGuest, outingGuests, type OutingContact, type OutingTarget } from "../lib/life-planned-outing";
import { outingImpact, plannedOutings } from "../lib/life-outings";
import { impactText } from "../lib/life-weekly-choice";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
const pageSize = 12;

export function OutingCatalog({ life, state, target, onPlan, onCards, onClose }: {
  life: Life; state: AdultLife; target: OutingTarget; onPlan: (contact: OutingContact | undefined, outing: string) => void; onClose: () => void; onCards: (contact?: OutingContact) => void;
}) {
  const guests = outingGuests(life, state).filter(guest => target.group === "all" || guest.group === target.group);
  const preferred = guests.find(guest => guest.id === target.contact) ?? (target.group !== "all" ? guests[0] : undefined);
  const [picked, setPicked] = useState(preferred ? String(preferred.id) : "");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const guest = guests.find(item => String(item.id) === picked);
  const filtered = plannedOutings.filter(item => outingFitsGuest(item.id, guest) && normalize(item.title).includes(normalize(query)));
  const pages = Math.ceil(filtered.length / pageSize);
  const available = canPlanOuting(state);
  return <GamePanel title="Catalogue d’activités" onClose={onClose}>
    <button className="button primary club-activity" type="button" onClick={() => onCards(guest?.id)}>♠ Club de cartes</button>
    <p>{guest ? "Activité proposée à " + guest.name + "." : "Sortie en solo."} Tu paies le prix affiché si tu fais la sortie.</p>
    {!available && <p role="status" className="hint">{state.outing ? "Une activité est déjà prévue. Termine-la ou annule-la avant d’en proposer une autre."
      : "Tu pourras proposer une nouvelle activité après les deux semaines qui suivent la dernière sortie."}</p>}
    {!guests.length && target.group !== "solo" && <p className="hint">Personne n’est disponible dans cette rubrique. Tu peux choisir une activité en solo.</p>}
    <div className="outing-filters">
      {guests.length > 0 && <label>Avec qui ?
        <select value={picked} onChange={event => { setPicked(event.target.value); setPage(0); }}>
          <option value="">En solo</option>
          {guests.map(({ id, name, type }) => <option key={id} value={id}>{name} · {type}</option>)}
        </select>
      </label>}
      <label>Rechercher une activité
        <input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Ex. bowling, sauna, balade"/>
      </label>
    </div>
    <div className="game-choices">
      {filtered.slice(page * pageSize, (page + 1) * pageSize).map(item => <button key={item.id} type="button" className="button outline"
        disabled={!available} onClick={() => onPlan(guest?.id, item.id)}>
        <span><strong>{item.title}</strong>
          <small className="game-choice-hint">{impactText(outingImpact(item))}{guest && (guest.type === "Rendez-vous" ? " · +1 rendez-vous si l’invitation est acceptée" : guest.type === "Enfant" ? " · +4 entourage" : guest.group === "family" ? " · +8 au lien familial si la sortie a lieu" : " · +8 au lien avec " + guest.name + " si la sortie a lieu")}</small>
        </span>
        <span>{item.cost ? euros.format(item.cost) : "Gratuit"}</span>
      </button>)}
    </div>
    {!filtered.length && <p role="status">Aucune activité ne correspond à la recherche.</p>}
    {pages > 1 && <div className="actions">
      <button type="button" className="button outline" disabled={!page} onClick={() => setPage(page - 1)}>Page précédente</button>
      <span aria-live="polite">{page + 1}/{pages} · {filtered.length} activités</span>
      <button type="button" className="button outline" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Page suivante</button>
    </div>}
  </GamePanel>;
}
