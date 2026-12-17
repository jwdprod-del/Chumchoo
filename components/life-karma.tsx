import type { AdultLife } from "../lib/life-adult";
import { calendar } from "../lib/life-adult";
import { euros } from "./use-local";

export function KarmaBadge({ score, onClick }: { score: number; onClick: () => void }) {
  const display = score > 0 ? "+" + score : String(score);
  return <button className="game-karma-badge" type="button" aria-haspopup="dialog" aria-label={"Karma " + display + ", ouvrir Attitude et Karma"}
    data-karma={Math.sign(score)} onClick={onClick}><span aria-hidden="true">✦</span> {display}</button>;
}

export function KarmaRecord({ adult }: { adult: AdultLife }) {
  const score = adult.karma ?? 0;
  const convictions = adult.justice?.convictions ?? 0;
  const record = adult.justice?.record ?? [];
  return <section className="social-panel" aria-label="Karma et casier judiciaire">
    <h3>Karma et casier judiciaire</h3>
    <dl className="game-budget">
      <div><dt>Karma</dt><dd>{score > 0 ? "+" : ""}{score} / 100</dd></div>
      {(adult.riskySkill ?? 0) > 0 && <div><dt>Influence dans les réseaux à risque</dt><dd>{adult.riskySkill} / 100</dd></div>}
      <div><dt>Casier judiciaire</dt><dd>{convictions ? convictions + (convictions === 1 ? " condamnation" : " condamnations") : "Aucune condamnation"}</dd></div>
      {adult.justice?.rehabilitation && <div><dt>Accompagnement</dt><dd>Parcours de réinsertion en cours</dd></div>}
    </dl>
    {record.map(({ week, offenses, fine, months }, i) => <details className="social-history" key={week + "-" + i}>
      <summary>Mois {calendar(week).month} · {offenses.map(item => item.label).join(", ")}</summary>
      <ul>{offenses.map(item => <li key={item.label}>{item.label} · {item.count} {item.count === 1 ? "fait" : "faits"}</li>)}</ul>
      <p>Amende de {euros.format(fine)}{months > 0 && " · " + months + " mois de prison"}</p>
    </details>)}
    {convictions > record.length && <p className="hint">L’ancienne sauvegarde contient {convictions - record.length} {convictions - record.length === 1 ? "condamnation antérieure" : "condamnations antérieures"} dont le détail n’était pas enregistré.</p>}
  </section>;
}
