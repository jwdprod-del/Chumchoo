import { FitPages } from "./fit-pages";
import { useState } from "react";
import type { Adventure } from "../lib/life-adventure";
import { adventureLength, adventureName } from "../lib/life-adventure";
import type { Conversation } from "../lib/life-conversations";
import { gossipKarma, type Gossip } from "../lib/life-gossip";
import type { Person } from "../lib/life-social";
import { impactText, type Correspondence } from "../lib/life-weekly-choice";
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
      {dialogue.witnessed && <button className="button outline" onClick={() => finish("spread")}>
        <span>Raconter à quelqu’un d’autre<small className="game-choice-hint">{impactText({ karma: gossipKarma.spread })}</small></span>
      </button>}
      <button className="button outline" onClick={() => finish("confirm")}>
        <span>Vérifier avant d’en parler<small className="game-choice-hint">{impactText({ karma: gossipKarma.confirm })}</small></span>
      </button>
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
          {record.reply && <blockquote className="life-letter-copy">{record.reply}</blockquote>}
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

export function ConversationPanel({ conversation, person, country, playerSeed, week, labels, disabled, onClose, onFinish }: {
  conversation: Conversation;
  person?: Person; country?: string; playerSeed: number; week: number;
  labels?: string[]; disabled?: boolean[]; onClose: () => void; onFinish: (index: number, asked: boolean) => void;
}) {
  const [picked, setPicked] = useState<number>();
  const [asked, setAsked] = useState(false);
  const reaction = picked === undefined ? undefined : conversation.reactions[picked];
  const { opinion } = conversation;
  const choices = conversation.reactions.map((item, index) => ({...item, index}));
  const available = choices.filter(item => asked || conversation.staged || item.index !== opinion.preferred);

  return <GamePanel paged title={"Discuter avec " + conversation.speaker} onClose={onClose}>
    <FitPages key={picked ?? (asked ? "opinion" : "story")} label="Pages de la discussion">
      {person && <EncounterProfile person={person} country={country} playerSeed={playerSeed} week={week}/>}
      {picked !== undefined && reaction ? <>
        <p className="game-story-message">Ta décision · {labels?.[picked] ?? reaction.label}
          {reaction.impact && <small className="game-choice-hint">{impactText(reaction.impact)}</small>}
        </p>
        <p>{reaction.reply}</p>
        <button type="button" className="button primary" onClick={() => onFinish(picked, asked)}>Confirmer ma réponse</button>
        <button type="button" className="button outline" onClick={() => setPicked(undefined)}>Choisir une autre réponse</button>
      </> : <>
        {asked ? <>
          <p className="hint">Tu demandes son avis.</p>
          <p className="game-story-message"><strong>{conversation.speaker}</strong><br/>{opinion.text}</p>
        </> : <>
          <p className="game-story-message">{conversation.topic && <><strong>{conversation.topic}</strong><br/></>}{conversation.opening}</p>
          <div className="game-choices">
            <button type="button" className="button outline" onClick={() => setAsked(true)}>Qu’est-ce que tu en penses, toi ?</button>
          </div>
        </>}
        {available.map(item => {
          const impact = item.impact && impactText(item.impact);
          return <div className="game-choices" key={item.index}>
            <button type="button" className="button outline" disabled={disabled?.[item.index]} onClick={() => setPicked(item.index)}>
              <span>{asked && item.index === opinion.preferred && "Suivre ton idée · "}{labels?.[item.index] ?? item.label}
                {impact && <small className="game-choice-hint">{impact}</small>}
                {disabled?.[item.index] && <small className="game-choice-hint">Limite de découvert atteinte</small>}
              </span>
            </button>
          </div>;
        })}
        {asked && <details><summary>Relire le début de la conversation</summary><p>{conversation.opening}</p></details>}
      </>}
    </FitPages>
  </GamePanel>;
}
