import { useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import { outingGuests } from "../lib/life-planned-outing";
import { outingImpact, plannedOutings } from "../lib/life-outings";
import { impactText } from "../lib/life-weekly-choice";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
const pageSize = 12;

export function OutingCatalog({ state, preferred, onPlan, onClose }: {
  state: AdultLife; preferred?: number; onPlan: (contact: number | undefined, outing: string) => void; onClose: () => void;
}) {
  const guests = outingGuests(state);
  const [picked, setPicked] = useState(preferred !== undefined && guests.some(guest => guest.person.seed === preferred) ? String(preferred) : "");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const filtered = plannedOutings.filter(item => normalize(item.title).includes(normalize(query)));
  const pages = Math.ceil(filtered.length / pageSize);
  const guest = guests.find(item => String(item.person.seed) === picked);
  return <GamePanel title="Catalogue d’activités" onClose={onClose}>
    <p>Choisis une activité pour une prochaine décision de la semaine. Le tarif affiché est le montant que tu paies si tu fais la sortie.</p>
    <div className="outing-filters">
      <label>Avec qui ?
        <select value={picked} onChange={event => setPicked(event.target.value)}>
          <option value="">En solo</option>
          {guests.map(({ person, type }) => <option key={person.seed} value={person.seed}>{person.name} · {type}</option>)}
        </select>
      </label>
      <label>Rechercher une activité
        <input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Ex. bowling, sauna, balade"/>
      </label>
    </div>
    <div className="game-choices">
      {filtered.slice(page * pageSize, (page + 1) * pageSize).map(item => <button key={item.id} type="button" className="button outline"
        onClick={() => onPlan(guest?.person.seed, item.id)}>
        <span><strong>{item.title}</strong>
          <small className="game-choice-hint">{impactText(outingImpact(item))}{guest && (guest.type === "Rendez-vous" ? " · +1 rendez-vous si l’invitation est acceptée" : " · +8 au lien avec " + guest.person.name + " si la sortie a lieu")}</small>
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
