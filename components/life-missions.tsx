"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { nightShift, sideJobs } from "../lib/life-side-jobs";
import {
  answerMysteryMission, missionArtifactEffect, missionFor, mysteryMissions, startMysteryMission,
} from "../lib/life-mystery-missions";
import { GamePanel } from "./game-panel";

const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export function MysteryPortrait() {
  return <Image className="mystery-portrait" src="/images/pixel/mystery/contact.webp" width={80} height={80}
    alt="" unoptimized/>;
}

export function SideJobPanel({ onClose, onDay, onNight, onMystery }: {
  onClose: () => void; onDay: (job: typeof sideJobs[number]) => void; onNight: () => void; onMystery: () => void;
}) {
  return <GamePanel title="Trouver une mission" onClose={onClose}>
    <p>Les missions rémunérées s’ajoutent à ton emploi actuel.</p>
    <div className="side-job-list">
      {sideJobs.map(job => <button type="button" className="button outline side-job" key={job.title} onClick={() => onDay(job)}>
        <strong>{job.title} · {euros.format(job.pay)}</strong>
        <span>{job.description}</span>
        <small>−{job.health} santé · −{job.sleep} sommeil · −{job.energy} énergie · +{job.stress} stress</small>
      </button>)}
      <button type="button" className="button outline side-job" onClick={onNight}>
        <strong>Travail de nuit · {euros.format(nightShift.pay)}</strong>
        <span>De 21 h à 5 h. Fait avancer la partie d’une semaine.</span>
        <small>Santé, sommeil et énergie à {nightShift.cap} au maximum · +{nightShift.stress} stress lié à la mission</small>
      </button>
      <button type="button" className="button outline side-job side-job-contact" onClick={onMystery}>
        <MysteryPortrait/>
        <span><strong>Le contact mystère</strong><br/>Choisis une aventure illustrée. Une mission réussie peut rapporter de l’argent et un artefact.</span>
      </button>
    </div>
  </GamePanel>;
}

function MissionArt({ index }: { index: number }) {
  return <div className="mystery-art" aria-hidden="true">
    <div style={{ backgroundPosition: (index % 3) * 50 + "% " + Math.floor(index / 3) * 100 + "%" }}/>
  </div>;
}

function MissionScene({ mission, frame }: { mission: string; frame: number }) {
  return <div className="mystery-chapter-art" aria-hidden="true" style={{
    backgroundImage: `url("/images/pixel/mystery/${mission}.webp")`,
    backgroundPosition: (frame % 2) * 100 + "% " + Math.floor(frame / 2) * 50 + "%",
  }}/>;
}

export function MysteryBoard({ life, state, onSave, onClose, onReturn }: {
  life: Life; state: AdultLife; onSave: (life: Life) => void; onClose: () => void; onReturn: () => void;
}) {
  const chapterHeading = useRef<HTMLHeadingElement>(null);
  const [now, setNow] = useState(() => Date.now());
  const [selected, setSelected] = useState<string>();
  const [result, setResult] = useState<{ id: string; won: boolean; abandoned: boolean }>();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const active = state.mystery?.active;
  const mission = missionFor(result?.id ?? active?.id ?? selected);
  const scene = active && mission?.chapters[active.chapter];
  useEffect(() => {
    chapterHeading.current?.focus();
  }, [active?.chapter, result]);

  function answer(index: number) {
    const updated = answerMysteryMission(life, state, index, Date.now());
    if (updated === life || !active) return;
    if (!updated.adult?.mystery?.active) {
      setResult({ id: active.id, won: updated.adult?.mystery?.completed?.includes(active.id) ?? false, abandoned: index === -1 });
    }
    onSave(updated);
  }

  return <GamePanel title="Le contact mystère" onClose={onClose} gamebook>
    {mission ? <article className="mystery-reader">
      <p className="eyebrow">{mission.genre}</p>
      <h3>{mission.title}</h3>
      {result ? <section role="status" className="mystery-story">
        <h4 ref={chapterHeading} tabIndex={-1}>{result.won ? "Mission réussie" : result.abandoned ? "Mission abandonnée" : "Mission échouée"}</h4>
        {result.abandoned ? <MysteryPortrait/> : <MissionScene mission={mission.id} frame={result.won ? 3 : 4}/>}
        <p>{result.won ? mission.success : result.abandoned ? "Tu as interrompu la mission." : mission.failure}</p>
        <p>{result.won ? euros.format(mission.pay) + " crédités · " + mission.artifact + " · " + missionArtifactEffect(mission)
          : "Aucune récompense. Tu pourras retenter cette mission dans une heure."}</p>
        <button type="button" className="button primary" onClick={onReturn}>Revenir à ma vie</button>
      </section> : scene ? <section key={active.chapter} className="mystery-story">
        <h4 ref={chapterHeading} tabIndex={-1}>{scene.title}</h4>
        <MissionScene mission={mission.id} frame={scene.art}/>
        <p>{scene.text}</p>
        <div className="side-job-list">{scene.choices.map((choice, index) => <button type="button" className="button outline" key={choice.label} onClick={() => answer(index)}>{choice.label}</button>)}</div>
        <button type="button" className="text-button" onClick={() => answer(-1)}>Abandonner la mission</button>
      </section> : <section className="mystery-story">
        <MissionScene mission={mission.id} frame={5}/>
        <p>{mission.brief}</p>
        <p><strong>Objectif</strong> · {mission.goal}</p>
        <p>Récompense · {euros.format(mission.pay)} et un artefact</p>
        <p>Jusqu’à 5 min. En cas d’échec, tu retrouves ta vie et tu attends une heure pour retenter cette mission.</p>
        <div className="actions">
          <button type="button" className="button primary" onClick={() => onSave(startMysteryMission(life, state, mission.id, Date.now()))}>Accepter la mission</button>
          <button type="button" className="button outline" onClick={() => setSelected(undefined)}>Revenir aux missions</button>
        </div>
      </section>}
    </article> : <>
      <div className="mystery-intro"><MysteryPortrait/><p>Un message anonyme. Six dossiers à ouvrir. À toi de choisir la suite.</p></div>
      <div className="mystery-catalog">
        {mysteryMissions.map(item => {
          const complete = state.mystery?.completed?.includes(item.id);
          const waiting = Math.max(0, Math.ceil(((state.mystery?.retryAt?.[item.id] ?? 0) - now) / 60000));
          return <article className="mystery-card" key={item.id}>
            <MissionArt index={item.art}/>
            <div><p className="eyebrow">{item.genre}</p><h3>{item.title}</h3>
            <p>{item.brief}</p><p>{euros.format(item.pay)} · jusqu’à 5 min</p>
            <button type="button" className="button outline" disabled={complete || waiting > 0} onClick={() => setSelected(item.id)}>
              {complete ? "Mission accomplie" : waiting ? "Nouvel essai dans " + waiting + " min" : "Ouvrir le dossier"}
            </button></div>
          </article>;
        })}
      </div>
    </>}
  </GamePanel>;
}
