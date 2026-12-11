import { FitPages } from "./fit-pages";
import { useState } from "react";
import type { Adventure } from "../lib/life-adventure";
import { adventureLength, adventureName } from "../lib/life-adventure";
import type { Gossip } from "../lib/life-gossip";
import type { Person } from "../lib/life-social";
import type { Correspondence } from "../lib/life-weekly-choice";
import { calendar } from "../lib/life-adult";
import { GamePanel } from "./game-panel";
import { EncounterProfile } from "./life-social";

export function GossipPanel({ dialogue, person, player, country, playerSeed, week, onClose, onFinish }: {
  dialogue: Gossip; person: Person; player: string; country?: string; playerSeed: number; week: number; onClose: () => void; onFinish: (input: string) => void;
}) {
  const [asked, setAsked] = useState<number[]>([]);
  function finish(action: string) {
    onFinish([action, ...asked].join(","));
  }
  const last = asked.at(-1);
  const previous = asked.slice(0, -1);
  return <GamePanel paged title={dialogue.witnessed ? "Raconter ce que tu as vu" : "Une conversation avec " + person.name} onClose={onClose}>
    <FitPages key={asked.length} label="Pages de la conversation">
      <EncounterProfile person={person} country={country} playerSeed={playerSeed} week={week}/>
      <p className="game-story-message" aria-live="polite">{last === undefined ? dialogue.opening : dialogue.questions[last][1]}</p>
      {dialogue.questions.map(([question], index) => !asked.includes(index) &&
        <div className="game-choices" key={question}><button type="button" className="button outline" onClick={() => setAsked([...asked, index])}>{question}</button></div>)}
      {dialogue.witnessed && <button className="button outline" onClick={() => finish("spread")}>Raconter à quelqu’un d’autre</button>}
      <button className="button outline" onClick={() => finish("confirm")}>Vérifier avant d’en parler</button>
      <button className="button outline" onClick={() => finish("private")}>Garder la conversation pour moi</button>
      {last !== undefined && <details>
        <summary>Relire la conversation</summary>
        <p>{dialogue.opening}</p>
        {[...previous, last].map(index => <div key={index}><p><strong>{player}</strong> · {dialogue.questions[index][0]}</p>
          <p><strong>{person.name}</strong> · {dialogue.questions[index][1]}</p></div>)}
      </details>}
    </FitPages>
  </GamePanel>;
}

export function CorrespondenceArchive({ records }: { records: Correspondence[] }) {
  return <details className="card">
    <summary>Courriers, e-mails et potins · {records.length}</summary>
    {records.length ? <ol className="game-journal">
      {records.map(record => {
        const { month, weekInMonth } = calendar(record.week);
        return <li key={record.id + "-" + record.week}>
          <strong>{record.title}</strong>
          <small> · Mois {month}, sem. {weekInMonth}</small>
          <p>{record.note}</p>
        </li>;
      })}
    </ol> : <p>Les messages reçus et les conversations de cette partie apparaîtront ici.</p>}
  </details>;
}

export function AdventureStatus({ adventure, active }: { adventure: Adventure; active: boolean }) {
  const length = adventureLength(adventure);
  return <section className="card game-feedback" aria-label="État de l’aventure">
    <strong>{adventureName(adventure)}</strong>
    <p>{active ? "Étape " + Math.min(adventure.chapter + 1, length) + " sur " + length : "Aventure terminée"} · Vitalité {adventure.vitality}/100 · Provisions {adventure.supplies} · Alliés {adventure.allies}</p>
    <details>
      <summary>Sac et indices · {adventure.items.length} objets, {adventure.clues.length} indices</summary>
      <p>{adventure.items.join(", ") || "Ton sac est vide."}</p>
      {adventure.clues.length > 0 && <ul>{adventure.clues.map(clue => <li key={clue}>{clue}</li>)}</ul>}
    </details>
  </section>;
}
