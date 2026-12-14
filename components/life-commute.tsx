import { LifeArt } from "./life-art";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { commuteDistance, commuteLimit, commuteOptions, currentCommute, distanceLabel, type CommuteMode } from "../lib/life-commute";
import { euros } from "./use-local";

export function CommuteOverview({ life, state }: { life: Life; state: AdultLife }) {
  const route = currentCommute(life, state.long);
  return <>{distanceLabel(commuteDistance(life, state.long))} · {route.label} · {route.reason ?? route.minutes + " min aller"}</>;
}

export function CommutePanel({ life, state, onSelect, onMarket }: {
  life: Life; state: AdultLife; onSelect: (mode: CommuteMode) => void; onMarket: () => void;
}) {
  const distance = commuteDistance(life, state.long);
  const selected = currentCommute(life, state.long);
  return <>
    <LifeArt sheet="outils" index={0}/>
    <p><strong>{life.job}</strong> · {distanceLabel(distance)} depuis ton domicile.</p>
    <p className="hint">Les trajets de plus d’une heure à l’aller sont masqués. Deux semaines d’absence sans trajet compatible entraînent la perte du poste.</p>
    <div className="game-choices">
      {commuteOptions(distance, state.long).filter(option => option.minutes <= commuteLimit).map(option => <button key={option.mode} type="button" className="button outline"
        disabled={Boolean(option.reason)} aria-pressed={option.mode === selected.mode} onClick={() => onSelect(option.mode)}>
        <span><strong>{option.label}{option.mode === selected.mode ? " · sélectionné" : ""}</strong>
          <small className="game-choice-hint">{option.reason ?? [
            option.minutes + " min aller",
            option.extraCost ? euros.format(option.extraCost) + "/mois" : undefined,
            option.energy ? "−" + option.energy + " énergie par semaine travaillée" : undefined,
          ].filter(Boolean).join(" · ")}</small>
        </span>
      </button>)}
    </div>
    <button className="button outline game-market-link" type="button" onClick={onMarket}>Véhicules et permis</button>
  </>;
}
