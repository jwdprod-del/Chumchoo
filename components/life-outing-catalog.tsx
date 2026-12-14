import { useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { outingGuests, type OutingContact, type OutingTarget } from "../lib/life-planned-outing";
import { outingImpact, plannedOutings } from "../lib/life-outings";
import { impactText } from "../lib/life-weekly-choice";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
const pageSize = 12;

export function OutingCatalog({ life, state, target, onPlan, onClose }: {
  life: Life; state: AdultLife; target: OutingTarget; onPlan: (contact: OutingContact | undefined, outing: string) => void; onClose: () => void;
}) {
  const guests = outingGuests(life, state).filter(guest => guest.group === target.group);
  const preferred = guests.find(guest => guest.id === target.contact) ?? guests[0];
  const [picked, setPicked] = useState(preferred ? String(preferred.id) : "");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const filtered = plannedOutings.filter(item => normalize(item.title).includes(normalize(query)));
  const pages = Math.ceil(filtered.length / pageSize);
  const guest = guests.find(item => String(item.id) === picked);
  return <GamePanel title="Catalogue d’activités" onClose={onClose}>
    <p>{target.group === "solo" ? "Sortie en solo." : guest ? "Activité proposée à " + guest.name + "." : "Personne n’est disponible dans cette rubrique."} Tu paies le prix affiché si tu fais la sortie.</p>
    <div className="outing-filters">
      {guests.length > 1 && <label>Avec qui ?
        <select value={picked} onChange={event => setPicked(event.target.value)}>
          {guests.map(({ id, name, type }) => <option key={id} value={id}>{name} · {type}</option>)}
        </select>
      </label>}
      <label>Rechercher une activité
        <input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Ex. bowling, sauna, balade"/>
      </label>
    </div>
    <div className="game-choices">
      {filtered.slice(page * pageSize, (page + 1) * pageSize).map(item => <button key={item.id} type="button" className="button outline"
        disabled={target.group !== "solo" && !guest} onClick={() => onPlan(guest?.id, item.id)}>
        <span><strong>{item.title}</strong>
          <small className="game-choice-hint">{impactText(outingImpact(item))}{guest && (guest.type === "Rendez-vous" ? " · +1 rendez-vous si l’invitation est acceptée" : guest.group === "family" ? " · +8 au lien familial si la sortie a lieu" : " · +8 au lien avec " + guest.name + " si la sortie a lieu")}</small>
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
