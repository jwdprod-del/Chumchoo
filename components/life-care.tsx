import type { AdultLife } from "../lib/life-adult";
import { lastAge, startingAge } from "../lib/life-game";
import {
  canRecover, consultationRelief, daySleepHunger, mealRecovery, pauseRecovery, recoveryCost,
  restStressRecovery, sleepRecovery, type Gauge, type Needs, type RecoveryAction,
} from "../lib/life-needs";
import { disciplines, maximumDiscipline, skillBonus, type Discipline } from "../lib/life-training";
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

export function TrainingPanel({ adult, skills, onTrain }: { adult: AdultLife; skills: number; onTrain: (kind?: Discipline) => void }) {
  const practice = adult.practice;
  return <>
    <p>Choisis un entraînement. Il progresse de 3 à 5 points par semaine selon ton énergie. Un entourage solide peut te faire gagner un point de plus. La pratique est suspendue si ton énergie est trop basse.</p>
    <p>Bonus de compétences sur le salaire · <strong>{euros.format(skillBonus(skills))}/mois</strong></p>
    <div className="game-choices">{tracks.map(([key, track]) => {
      const level = practice?.levels[key] ?? 0;
      const active = practice?.focus === key;
      return <button key={key} className="button outline" disabled={active || level >= maximumDiscipline} onClick={() => onTrain(key)}>
        <span>{track.label}<small className="game-choice-hint">{active ? "En cours · " : ""}{level}/{maximumDiscipline}</small></span>
      </button>;
    })}</div>
    {practice?.focus && <button className="text-button" onClick={() => onTrain()}>Mettre l’entraînement en pause</button>}
  </>;
}
