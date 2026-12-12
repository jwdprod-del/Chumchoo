import type { AdultLife } from "../lib/life-adult";
import { lastAge, startingAge } from "../lib/life-game";
import { mealCost, mealRecovery, sleepRecovery, type Needs } from "../lib/life-needs";
import { disciplines, skillBonus, type Discipline } from "../lib/life-training";
import { euros } from "./use-local";

const gauges = [["Santé", "food"], ["Sommeil", "sleep"], ["Énergie", "energy"]] as const;
const tracks = Object.entries(disciplines) as [Discipline, (typeof disciplines)[Discipline]][];

export function LifeTimeline({ age, needs, onNeeds }: { age: number; needs: Needs; onNeeds: () => void }) {
  const agePosition = (value: number) => 100 * (value - startingAge) / (lastAge - startingAge);
  return <div className="life-timeline">
    <div className="life-age-track" role="progressbar" aria-label="Âge du personnage" aria-valuemin={startingAge}
      aria-valuemax={lastAge} aria-valuenow={Math.min(lastAge, age)} aria-valuetext={age + " ans"}>
      <span className="life-age-marker" aria-hidden="true" style={{ left: `clamp(7px, ${agePosition(age)}%, calc(100% - 7px))` }}/>
      {[startingAge, 40, 65, lastAge].map(mark => <span className="life-age-label" key={mark} style={{ left: `${agePosition(mark)}%` }}>{mark} ans</span>)}
    </div>
    <div id="game-tour-needs" className="life-needs">{gauges.map(([label, key]) =>
      <button key={key} type="button" aria-haspopup="dialog" aria-label={label + " · " + needs[key] + "/100"} onClick={onNeeds}>
        <span>{label} <strong>{needs[key]}</strong></span><progress max={100} value={needs[key]} aria-label={label}/>
      </button>)}</div>
  </div>;
}

export function NeedsPanel({ needs, week, cash, locked, onCare, focusCare }: {
  needs: Needs; week: number; cash: number; locked: boolean; focusCare?: "eat" | "rest"; onCare: (action: "eat" | "rest") => void;
}) {
  const affordable = cash - mealCost >= -350;
  return <>
    <dl className="game-budget">{gauges.map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{needs[key]}/100</dd></div>)}</dl>
    {(needs.food < 20 || needs.sleep < 20) && <p>Un repas aide à remonter ta santé. Si tu manques de sommeil, prends le temps de te reposer avant de poursuivre la semaine.</p>}
    <div className="game-choices">
      <button className="button outline" autoFocus={focusCare === "eat"} disabled={locked || needs.ate === week || needs.food >= 100} onClick={() => onCare("eat")}>
        <span>{affordable ? "Préparer un repas · " + euros.format(mealCost) : "Cuisiner avec mes provisions"}
          <small className="game-choice-hint">+{mealRecovery} santé</small></span>
      </button>
      <button className="button outline" autoFocus={focusCare === "rest"} disabled={locked || needs.rested === week || (needs.sleep >= 100 && needs.energy >= 100)} onClick={() => onCare("rest")}>
        <span>Faire une pause et dormir<small className="game-choice-hint">+{sleepRecovery} sommeil · énergie à 100</small></span>
      </button>
    </div>
    <p className="hint" role="status">{needs.ate === week || needs.rested === week
      ? [needs.ate === week && "Repas pris", needs.rested === week && "Repos pris, énergie rechargée"].filter(Boolean).join(" · ")
      : "Tu peux manger et dormir une fois par semaine sans avancer le calendrier."}</p>
  </>;
}

export function TrainingPanel({ adult, skills, onTrain }: { adult: AdultLife; skills: number; onTrain: (kind?: Discipline) => void }) {
  const practice = adult.practice;
  return <>
    <p>Choisis un entraînement. Il progresse de 3 à 5 points par semaine selon ton énergie. Un entourage solide peut te faire gagner un point de plus. La pratique est suspendue si ton énergie est trop basse.</p>
    <p>Bonus de compétences sur le salaire · <strong>{euros.format(skillBonus(skills))}/mois</strong></p>
    <div className="game-choices">{tracks.map(([key, track]) => {
      const level = practice?.levels[key] ?? 0;
      const active = practice?.focus === key;
      return <button key={key} className="button outline" disabled={active || level >= 100} onClick={() => onTrain(key)}>
        <span>{track.label}<small className="game-choice-hint">{active ? "En cours · " : ""}{level}/100</small></span>
      </button>;
    })}</div>
    {practice?.focus && <button className="text-button" onClick={() => onTrain()}>Mettre l’entraînement en pause</button>}
  </>;
}
