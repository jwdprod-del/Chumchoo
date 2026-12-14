import { useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import { lastAge, startingAge } from "../lib/life-game";
import {
  canRecover, consultationRelief, daySleepHunger, mealRecovery, pauseRecovery, recoveryCost,
  restStressRecovery, sleepRecovery, type Gauge, type Needs, type RecoveryAction,
} from "../lib/life-needs";
import { disciplines, maximumDiscipline, skillBonus, trainingMinimumEnergy, trainingPoints, trainingWeeks, type Discipline } from "../lib/life-training";
import { adultClubGain } from "../lib/life-leisure";
import { euros } from "./use-local";

const gauges = [["Santé", "food", "eat"], ["Sommeil", "sleep", "sleep"], ["Énergie", "energy", "pause"], ["Stress", "stress", "spa"]] as const;
const tracks = Object.entries(disciplines) as [Discipline, (typeof disciplines)[Discipline]][];

export function LifeTimeline({ age, needs, stress, onNeeds }: {
  age: number; needs: Needs; stress: number; onNeeds: (action: RecoveryAction) => void;
}) {
  const values = { ...needs, stress };
  const agePosition = (value: number) => 100 * (value - startingAge) / (lastAge - startingAge);
  return <div className="life-timeline">
    <div className="life-age-track" role="progressbar" aria-label="Âge du personnage" aria-valuemin={startingAge}
      aria-valuemax={lastAge} aria-valuenow={Math.min(lastAge, age)} aria-valuetext={age + " ans"}>
      <span className="life-age-marker" aria-hidden="true" style={{ left: `clamp(7px, ${agePosition(age)}%, calc(100% - 7px))` }}/>
      {[startingAge, 40, 65, lastAge].map(mark => <span className="life-age-label" key={mark} style={{ left: `${agePosition(mark)}%` }}>{mark} ans</span>)}
    </div>
    <div id="game-tour-needs" className="life-needs">{gauges.map(([label, key, action]) =>
      <button key={key} type="button" aria-haspopup="dialog" aria-label={label + " · " + values[key] + "/100"} onClick={() => onNeeds(action)}>
        <span>{label} <strong>{values[key]}</strong></span><progress max={100} value={values[key]} aria-label={label}/>
      </button>)}</div>
  </div>;
}

const recoveryChoices: { id: RecoveryAction; zones: Gauge[]; label: string; detail: string }[] = [
  { id: "eat", zones: ["food"], label: "Prendre un repas moyen", detail: "+" + mealRecovery + " santé" },
  { id: "large-meal", zones: ["food"], label: "Prendre un gros repas", detail: "Santé à 100" },
  { id: "nap", zones: ["sleep", "energy"], label: "Dormir une demi-journée", detail: "+50 sommeil · +50 énergie · Santé stable" },
  { id: "day-rest", zones: ["sleep", "energy", "stress"], label: "Dormir une journée entière", detail: "Sommeil et énergie à 100 · Stress à 0 · −" + daySleepHunger + " santé, tu te réveilles avec faim" },
  { id: "sleep", zones: ["sleep"], label: "Dormir une nuit complète", detail: "Sommeil et énergie à 100 · −" + daySleepHunger + " santé" },
  { id: "pause", zones: ["energy"], label: "Faire une pause", detail: "+" + pauseRecovery + " énergie" },
  { id: "energy-drink", zones: ["energy"], label: "Boire une boisson énergisante", detail: "Jusqu’à +35 énergie · À force, une dépendance peut se développer et le gain diminue" },
  { id: "yoga", zones: ["stress"], label: "Prendre l’abonnement yoga", detail: "Stress maintenu à 0 pendant trois mois de jeu" },
  { id: "doctor", zones: ["stress"], label: "Consulter et organiser un suivi", detail: "−" + consultationRelief + " stress dans le jeu · Suivi médical et traitement si indiqué" },
  { id: "spa", zones: ["stress"], label: "Passer une journée au spa", detail: "Stress ramené à 0" },
  { id: "rest", zones: ["sleep", "stress"], label: "Faire une pause et dormir", detail: "+" + sleepRecovery + " sommeil · Énergie à 100 · −" + restStressRecovery + " stress · −" + daySleepHunger + " santé" },
];

export function RecoveryChoices({ needs, week, cash, stress, zones, locked, onCare }: {
  needs: Needs; week: number; cash: number; stress: number; zones: readonly Gauge[]; locked?: boolean;
  onCare: (action: RecoveryAction) => void;
}) {
  return <div className="game-choices recovery-choices">
    {recoveryChoices.filter(choice => choice.zones.some(zone => zones.includes(zone))).map(({ id, label, detail }) => {
      const cost = recoveryCost(id);
      return <button key={id} type="button" className="button outline"
        disabled={locked || !canRecover(needs, week, cash, stress, id)} onClick={() => onCare(id)}>
        <span>{label} · {cost ? euros.format(cost) : "Gratuit"}<small className="game-choice-hint">{detail}</small></span>
      </button>;
    })}
  </div>;
}

export function NeedsPanel({ needs, week, cash, stress, locked, onCare, focusCare, onTravel, yogaRemaining }: {
  needs: Needs; week: number; cash: number; stress: number; locked: boolean; focusCare?: RecoveryAction;
  onCare: (action: RecoveryAction) => void; onTravel: () => void; yogaRemaining: number;
}) {
  const values = { ...needs, stress };
  const focusedGauge = gauges.find(([, , action]) => action === focusCare)?.[1];
  return <>
    <dl className="game-budget">{gauges.map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{values[key]}/100</dd></div>)}</dl>
    {yogaRemaining > 0 && <p>Yoga actif · stress à 0 pendant encore {yogaRemaining} semaine{yogaRemaining > 1 ? "s" : ""}.</p>}
    <RecoveryChoices needs={needs} week={week} cash={cash} stress={stress} zones={focusedGauge ? [focusedGauge] : gauges.map(([, key]) => key)}
      locked={locked} onCare={onCare}/>
    {!locked && focusCare === "spa" && <button className="button outline" onClick={onTravel}>Voir les vacances</button>}
    <p className="hint">Les actions de récupération sur cette page n’avancent pas le calendrier.</p>
  </>;
}

export function SkillGuide() {
  return <ul>
    <li><strong>Entraînement.</strong> Choisis une discipline. Un cycle de {trainingWeeks} semaines de pratique donne {trainingPoints} points dans cette discipline. Il avance quand ton énergie atteint au moins {trainingMinimumEnergy}/100. Une pause conserve ta progression.</li>
    <li><strong>Loisirs et décisions.</strong> Un abonnement de loisir donne {adultClubGain} point par mois dans la compétence associée. Certaines décisions affichent aussi un gain de compétences générales.</li>
    <li><strong>À quoi servent les points ?</strong> Les disciplines ouvrent des postes et améliorent la pertinence de ton profil. Tous les 10 points de compétences générales ajoutent 15 € par mois au salaire simulé.</li>
  </ul>;
}

export function TrainingPanel({ adult, skills, locked, onTrain }: { adult: AdultLife; skills: number; locked?: boolean; onTrain: (kind?: Discipline) => void }) {
  const [query, setQuery] = useState("");
  const [practicedOnly, setPracticedOnly] = useState(false);
  const practice = adult.practice;
  const focus = practice?.focus;
  const elapsed = focus ? practice?.progress?.[focus] ?? 0 : 0;
  const energyLow = (adult.needs?.energy ?? 100) < trainingMinimumEnergy;
  const gain = focus ? Math.min(trainingPoints, maximumDiscipline - (practice?.levels[focus] ?? 0)) : trainingPoints;
  const search = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  const shown = tracks.filter(([key, track]) => (!practicedOnly || key === focus || Boolean(practice?.levels[key] || practice?.progress?.[key]))
    && search(track.label).includes(search(query)))
    .sort(([a], [b]) => Number(b === focus) - Number(a === focus) || (practice?.levels[b] ?? 0) - (practice?.levels[a] ?? 0));
  return <>
    <div className="skill-overview">
      <div><small>Compétences générales</small><strong>{skills}/100</strong></div>
      <div><small>Bonus de salaire</small><strong>{euros.format(skillBonus(skills))}<small>/mois</small></strong></div>
    </div>
    <details className="card"><summary>Comment gagner des points de compétence ?</summary><SkillGuide/></details>
    {focus && <section className="card training-progress" aria-label="Entraînement en cours">
      <div className="training-sprite" data-paused={Boolean(locked || energyLow)} aria-hidden="true">
        <i className="training-head"/><i className="training-shirt"/><i className="training-arm left"/><i className="training-arm right"/><i className="training-leg left"/><i className="training-leg right"/>
      </div>
      <div>
        <h3>{disciplines[focus].label} · +{gain} points</h3>
        <progress value={elapsed} max={trainingWeeks} aria-label="Progression du cycle"/>
        <p>{elapsed}/{trainingWeeks} semaines · {trainingWeeks - elapsed} restantes</p>
        {(locked || energyLow) && <p>{locked ? "Entraînement suspendu dans cette situation." : "Entraînement suspendu jusqu’à récupération de ton énergie."}</p>}
      </div>
    </section>}
    {focus && <button className="text-button" disabled={locked} onClick={() => onTrain()}>Mettre l’entraînement en pause</button>}
    <section className="skill-catalog" aria-label="Choisir une discipline">
      <label htmlFor="skill-search">Chercher une discipline</label>
      <input id="skill-search" type="search" placeholder="Ex. Cuisine, secourisme…" value={query} onChange={event => setQuery(event.target.value)}/>
      <div className="actions">
        <button type="button" className={practicedOnly ? "button outline" : "button primary"} aria-pressed={!practicedOnly} onClick={() => setPracticedOnly(false)}>Toutes</button>
        <button type="button" className={practicedOnly ? "button primary" : "button outline"} aria-pressed={practicedOnly} onClick={() => setPracticedOnly(true)}>Mes acquis</button>
      </div>
      <div className="skill-grid">{shown.map(([key, track]) => {
        const level = practice?.levels[key] ?? 0;
        const active = focus === key;
        const saved = practice?.progress?.[key] ?? 0;
        return <article className="skill-option" key={key} data-active={active}>
          <div className="skill-option-title"><strong>{track.label}</strong><small>{level}/{maximumDiscipline} pts</small></div>
          <progress value={level} max={maximumDiscipline} aria-label={"Niveau · " + track.label}/>
          <button type="button" className="button outline" disabled={locked || active || level >= maximumDiscipline} onClick={() => onTrain(key)}
            aria-label={(saved ? "Reprendre " : "Entraîner ") + track.label}>
            {active ? "En cours" : level >= maximumDiscipline ? "Niveau maximum" : saved ? "Reprendre · " + saved + " sem." : "S’entraîner"}
          </button>
        </article>;
      })}</div>
      {!shown.length && <p role="status">{query ? "Aucune discipline ne correspond." : "Tes disciplines pratiquées apparaîtront ici."}</p>}
    </section>
  </>;
}
