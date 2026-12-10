import { familyFor, familyLabels, familySituations, parentalHelp } from "../lib/life-family";
import type { Life } from "../lib/life-game";

const atlasStep = 100 / 3;

export function LifeFamily({ life }: { life: Life }) {
  const family = familyFor(life);
  const { situation, parents } = family.background;
  return <section className="game-family-panel" aria-labelledby="origin-family-title">
    <h3 id="origin-family-title">Famille d’origine</h3>
    <p className="hint">{familySituations[situation]}</p>
    <ul className="origin-parents">
      {parents.map(parent => {
        const label = parent.role === "mother" ? "Mère" : "Père";
        const status = parent.deceased ? parent.role === "mother" ? "décédée" : "décédé"
          : situation === "divorced" ? parent.role === "mother" ? "divorcée" : "divorcé" : undefined;
        return <li key={parent.portrait}>
          <div className="origin-parent-photo" aria-hidden="true" style={{
            backgroundPosition: String(parent.portrait % 4 * atlasStep) + "% " + String(Math.floor(parent.portrait / 4) * atlasStep) + "%",
          }}/>
          <div>
            <strong>{parent.name}</strong>
            <span>{label}{status ? " · " + status : ""}</span>
            <span>{parent.occupation}</span>
            <span>{familyLabels[parent.means]}</span>
          </div>
        </li>;
      })}
    </ul>
    <dl className="game-budget">
      <div><dt>Milieu familial</dt><dd>{familyLabels[family.means]}</dd></div>
      {situation !== "orphan" && <div><dt>Lien avec la famille</dt><dd>{family.bond}/100</dd></div>}
      <div><dt>Aide des parents</dt><dd>{parentalHelp(life, family) ? "Possible" : "Non disponible"}</dd></div>
    </dl>
  </section>;
}
