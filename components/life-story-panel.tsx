import { useState } from "react";
import type { Adventure } from "../lib/life-adventure";
import { adventureLength, adventureName } from "../lib/life-adventure";
import type { Gossip } from "../lib/life-gossip";
import type { Person } from "../lib/life-social";
import type { Correspondence } from "../lib/life-weekly-choice";
import { calendar } from "../lib/life-adult";
import { GamePanel } from "./game-panel";
import { ContactPortrait } from "./life-social";

export function GossipPanel({ dialogue, person, player, country, onClose, onFinish }: {
  dialogue: Gossip; person: Person; player: string; country?: string; onClose: () => void; onFinish: (input: string) => void;
}) {
  const [asked, setAsked] = useState<number[]>([]);
  function finish(action: string) {
    onFinish([action, ...asked].join(","));
  }
  return <GamePanel title={dialogue.witnessed ? "Raconter ce que tu as vu" : "Une conversation avec " + person.name} onClose={onClose}>
    <div className="game-story-speaker"><ContactPortrait person={person} country={country}/><strong>{person.name}</strong></div>
    <div aria-live="polite">
      <p className="game-story-message"><strong>{dialogue.witnessed ? player : person.name}</strong><br/>{dialogue.opening}</p>
      {asked.map(index => {
        const [question, answer] = dialogue.questions[index];
        return <div key={index}>
          <p><strong>{player}</strong> · {question}</p>
          <p className="game-story-message"><strong>{person.name}</strong> · {answer}</p>
        </div>;
      })}
    </div>
    <div className="game-choices">
      {dialogue.questions.map(([question], index) => !asked.includes(index) &&
        <button type="button" className="button outline" key={question} onClick={() => setAsked([...asked, index])}>{question}</button>)}
    </div>
    <div className="actions game-story-actions">
      {dialogue.witnessed && <button className="button outline" onClick={() => finish("spread")}>Raconter à quelqu’un d’autre</button>}
      <button className="button outline" onClick={() => finish("confirm")}>Vérifier avant d’en parler</button>
      <button className="button outline" onClick={() => finish("private")}>Garder la conversation pour moi</button>
    </div>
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
