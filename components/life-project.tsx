import type { Life } from "../lib/life-game";
import { euros } from "./use-local";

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
