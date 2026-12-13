import { useState } from "react";
import { childClubGain, childClubMonths, childClubs, eligibleChildClub, hobbies } from "../lib/life-leisure";
import type { Child } from "../lib/life-long";
import { disciplines, rankedSkills } from "../lib/life-training";
import { euros } from "./use-local";

export function ChildClub({ child, age, onChange }: { child: Child; age: number; onChange?: (id?: number) => void }) {
  const [picked, setPicked] = useState(childClubs[0]);
  const levels = rankedSkills(child.skills ?? {});
  const active = child.club;
  const activity = active && hobbies[active.hobby];
  const selection = hobbies[picked];
  if (!eligibleChildClub(age) && !active && !levels.length) return null;
  return <section aria-label="Clubs et compétences">
    <h4>Clubs et compétences</h4>
    {active && activity && <p><strong>{activity.label}</strong> · {active.remaining}/{childClubMonths} mois restants · {euros.format(activity.cost)}/mois</p>}
    {levels.length > 0 && <dl className="game-budget">{levels.map(({ discipline, points }) =>
      <div key={discipline}><dt>{disciplines[discipline].label}</dt><dd>{points} points</dd></div>)}</dl>}
    {active && onChange && <button className="button outline" type="button" onClick={() => onChange()}>Arrêter l’inscription</button>}
    {!active && onChange && eligibleChildClub(age) && <form className="player-form" onSubmit={event => {
      event.preventDefault();
      onChange(picked);
    }}>
      <label>Choisir un club<select value={picked} onChange={event => setPicked(Number(event.target.value))}>
        {childClubs.map(id => <option key={id} value={id}>{hobbies[id].label} · {euros.format(hobbies[id].cost)}/mois</option>)}
      </select></label>
      <p>+{childClubGain} points/mois en {disciplines[selection.discipline].label.toLowerCase()} · total de {euros.format(selection.cost * childClubMonths)} sur l’année.</p>
      <button className="button outline">Inscrire pour un an</button>
    </form>}
  </section>;
}
