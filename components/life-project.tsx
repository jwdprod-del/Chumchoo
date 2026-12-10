import type { Life } from "../lib/life-game";
import { projectDefinitions, type ProjectKind } from "../lib/life-projects";
import { weeksPerYear } from "../lib/life-calendar";
import { euros } from "./use-local";

export function LifeProject({ life, onChoose, onDepart }: {
  life: Life; onChoose?: (kind: ProjectKind) => void; onDepart?: () => void;
}) {
  const { project } = life;
  const definition = project && projectDefinitions[project.kind];
  const reached = project?.reached ?? [];
  const abroad = project?.abroadStarted;
  return <section className="card life-project" aria-labelledby="life-project-title">
    <h3 id="life-project-title">Mon projet de vie</h3>
    {definition && <>
      <p><strong>{definition.title}</strong> · {reached.length}/{definition.steps.length} étapes</p>
      <ul className="life-project-steps">
        {definition.steps.map((step, index) => <li key={step}>
          <span aria-hidden="true">{reached.includes(index) ? "✓" : "○"}</span>
          <span>{step}{reached.includes(index) && <span className="sr-only"> (étape validée)</span>}</span>
        </li>)}
      </ul>
      {project?.kind === "abroad" && abroad === undefined && onDepart && <>
        <p className="hint">Il faut 4 000 € de réserve pour partir. L’installation coûte 2 000 €. Tes revenus et tes dépenses continuent d’être simulés pendant le séjour.</p>
        <button className="button outline" disabled={life.cash < 4000} onClick={onDepart}>Lancer mon séjour</button>
      </>}
      {abroad !== undefined && !reached.includes(2) && <p className="hint">Séjour en cours · {Math.min(weeksPerYear, (life.adult?.week ?? abroad) - abroad)}/{weeksPerYear} semaines</p>}
    </>}
    {onChoose && <details open={!definition}>
      <summary>{definition ? "Changer de projet" : "Choisir mon projet"}</summary>
      <div className="actions">
        {Object.keys(projectDefinitions).map(raw => {
          const key = raw as ProjectKind;
          return <button key={key} className="button outline" disabled={project?.kind === key}
            onClick={() => onChoose(key)}>{projectDefinitions[key].title}</button>;
        })}
      </div>
    </details>}
  </section>;
}

export function LifeComparison({ replay }: { replay: NonNullable<Life["replay"]> }) {
  const { before, after } = replay;
  return <section className="card life-comparison" aria-labelledby="life-comparison-title">
    <h3 id="life-comparison-title">Comparer mes deux vies</h3>
    {!after ? <p>La comparaison sera prête quand tu atteindras le point de référence à {before.age} ans.</p> : <>
      <p>{before.week === after.week ? "Les deux parcours au même moment de la simulation." : "Le nouveau parcours s’est terminé avant le point de comparaison."}</p>
      <div className="life-comparison-columns">
        {([["Premier parcours", before], ["Nouveau parcours", after]] as const).map(([label, snapshot]) => {
          return <article key={label}>
            <h4>{label} · {snapshot.age} ans</h4><p>{snapshot.job}</p><p><strong>{euros.format(snapshot.cash)}</strong> de solde</p>
            <p>{euros.format(snapshot.pay)} de salaire net de référence</p>
            {snapshot.decisions.length > 0 && <ul>{snapshot.decisions.map((decision, index) => <li key={index}>{decision}</li>)}</ul>}
          </article>;
        })}
      </div>
    </>}
  </section>;
}
