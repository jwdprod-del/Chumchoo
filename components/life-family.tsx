import { NpcCard } from "./npc-card";
import { parentAge, parentBirthday } from "../lib/life-relatives";
import { familyFor, familyLabels, familySituations, parentalHelpLabel } from "../lib/life-family";
import { ageAtWeek, birthdayLabel } from "../lib/life-calendar";
import type { Life } from "../lib/life-game";
import { LifeFamilyPhoto } from "./life-family-photo";

const atlasStep = 100 / 3;

export function LifeFamily({ life, week }: { life: Life; week: number }) {
  const family = familyFor(life);
  const { situation, parents, siblings } = family.background;
  return <section className="game-family-panel" aria-labelledby="origin-family-title">
    <h3 id="origin-family-title">Famille d’origine</h3>
    <p className="hint">{familySituations[situation]}</p>
    <ul className="origin-parents">
      {parents.map(parent => {
        const label = parent.role === "mother" ? "Mère" : "Père";
        const status = (parent.deceased || parent.deathWeek !== undefined) ? parent.role === "mother" ? "décédée" : "décédé"
          : situation === "divorced" ? parent.role === "mother" ? "divorcée" : "divorcé" : undefined;
        const subtitle = label + (status ? " · " + status : "")
          + (!parent.deceased || parent.deathWeek !== undefined ? " · " + parentAge(parent, life.seed, week) + " ans" : "");
        return <li key={parent.portrait}>
          <NpcCard name={parent.name} subtitle={subtitle}
            portrait={<span className="origin-parent-photo" aria-hidden="true" style={{
              backgroundPosition: String(parent.portrait % 4 * atlasStep) + "% " + String(Math.floor(parent.portrait / 4) * atlasStep) + "%",
            }}/>}>
            <p>Anniversaire · {birthdayLabel(parentBirthday(parent, life.seed))}</p>
            <p>{parent.occupation}</p>
            {parent.incarcerated && <p>En prison</p>}
            <p>{familyLabels[parent.means]}</p>
          </NpcCard>
        </li>;
      })}
    </ul>
    <h4 className="origin-siblings-title">Frères et sœurs</h4>
    {siblings.length ? <ul className="origin-parents origin-siblings">
      {siblings.map(sibling => {
        const age = ageAtWeek(sibling.birthDate, week);
        const sister = sibling.role === "sister";
        return <li key={sibling.name}>
          <NpcCard name={sibling.name} subtitle={(sister ? "Sœur" : "Frère") + " · " + age + " ans"}
            portrait={<LifeFamilyPhoto album="jeunes" cell={sibling.portrait}/>}>
            <p>Anniversaire · {birthdayLabel(sibling.birthDate)}</p>
            {sibling.married && <p>{sister ? "Mariée" : "Marié"}</p>}
            <p>{age >= 18 ? sibling.occupation : sister ? "Étudiante" : "Étudiant"}</p>
          </NpcCard>
        </li>;
      })}
    </ul> : <p className="hint">Enfant unique</p>}
    <dl className="game-budget">
      <div><dt>Milieu familial</dt><dd>{familyLabels[family.means]}</dd></div>
      {situation !== "orphan" && <div><dt>Lien avec la famille</dt><dd>{family.bond}/100</dd></div>}
      <div><dt>Aide des parents</dt><dd>{parentalHelpLabel(life, family)}</dd></div>
    </dl>
  </section>;
}
