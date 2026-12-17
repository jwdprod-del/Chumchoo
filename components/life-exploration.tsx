"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import {
  authorizedToOpen, canUseLock, chooseItem, discover, explorations, go, inspectPassage, interviewChoice, objectKeys, pickUp,
  placeItem, pointsFor, putDown, rememberExplorationNote, retryExploration, startExploration, tapSymbol, toggleDoor,
  type Exploration, type PointKey,
} from "../lib/life-exploration";
import { corridorName, compass, mainViews, opposite, roomCount, type Movement } from "../lib/life-exploration-map";
import { corridorEvidence, explorationInterviews } from "../lib/life-exploration-dialogues";
import { GamePanel } from "./game-panel";

type View = "hand" | "clue" | "record" | "witness" | "lock" | "bag" | "notes" | "interview-0" | "interview-1" | "corridor-clue";
const directions = [
  ["left", "↶", "Tourner à gauche"],
  ["advance", "↑", "Avancer"],
  ["right", "↷", "Tourner à droite"],
  ["back", "↺", "Faire demi-tour"],
  ["reverse", "↓", "Reculer"],
] as const;
const interactionPositions = [[72,57],[72,57],[54,55],[56,56],[55,52],[53,57],[56,46],[55,50],[51,48],[55,50]];
const keyboardDirections = { ArrowLeft: "left", ArrowUp: "advance", ArrowRight: "right", ArrowDown: "reverse" } as const;

export function LifeExploration({ progress, onSave, onClose }: {
  progress?: Exploration; onSave: (state: Exploration) => void; onClose: () => void;
}) {
  const state = progress ?? startExploration();
  const chapter = explorations[state.chapter];
  const [view, setView] = useState<View>();
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState<string>();
  const detail = useRef<HTMLElement>(null);
  useEffect(() => {
    if (view) detail.current?.scrollIntoView({ block: "nearest" });
  }, [view]);
  const [roomName, roomDescription] = chapter.rooms[state.room] ?? [corridorName(state.room), "Ce passage relie deux pièces. Regarde autour de toi pour vérifier les issues."];
  const points = pointsFor(state);
  const passage = inspectPassage(state);
  const targetName = (room: number) => chapter.rooms[room]?.[0] ?? corridorName(room);
  const lastChapter = state.chapter + 1 === explorations.length;
  const roomView = state.room < roomCount && state.facing === mainViews[state.room] && !passage.door;
  const viewColumn = passage.door ? (passage.open ? 3 : 2) : passage.room < 0 ? 1 : 0;
  const evidenceView = points.some(point => point.key === "interview-0") ? 0
    : points.some(point => point.key === "interview-1") ? 1
    : points.some(point => point.key === "corridor-clue") ? 2 : undefined;
  const illustration: CSSProperties = evidenceView !== undefined ? {
    backgroundImage: 'url("/images/pixel/exploration/evidence.webp")',
    backgroundSize: "300% 500%", backgroundPosition: evidenceView * 50 + "% " + state.chapter * 25 + "%",
  } : roomView ? {
    backgroundImage: 'url("/images/pixel/exploration/' + chapter.id + '.webp")',
    backgroundSize: "200% 500%", backgroundPosition: (state.room % 2) * 100 + "% " + Math.floor(state.room / 2) * 25 + "%",
  } : {
    backgroundImage: 'url("/images/pixel/exploration/corridors.webp")',
    backgroundSize: "400% 500%", backgroundPosition: viewColumn * 100 / 3 + "% " + state.chapter * 25 + "%",
  };
  const contact = view === "interview-0" ? 0 : view === "interview-1" ? 1 : undefined;
  const person = contact !== undefined ? explorationInterviews[state.chapter][contact] : undefined;

  function move(movement: Movement) {
    const next = go(state, movement);
    setReply(undefined);
    setView(undefined);
    if (next === state) {
      const travel = inspectPassage(state, movement === "reverse" ? opposite(state.facing) : state.facing);
      const side = movement === "reverse" ? "derrière toi" : "devant toi";
      setMessage(travel.room < 0 ? "Un mur bloque le passage " + side + "."
        : (travel.locked ? "La porte est verrouillée " : "La porte est fermée ") + side + ".");
    } else {
      onSave(next);
      setMessage("");
    }
  }

  function interact(key: PointKey) {
    setMessage("");
    if (key === "object" || key === "tool") {
      onSave(pickUp(state, key));
      setMessage(chapter[key].name + " ajouté à l’inventaire.");
      setView(undefined);
    } else if (key === "fixture-object" || key === "fixture-tool") {
      const fixture = key === "fixture-object" ? "object" : "tool";
      const changed = placeItem(state, fixture);
      if (changed === state) {
        setMessage(state.selected === fixture
          ? "Prépare d’abord « " + chapter.object.fixture + " » avec l’autre objet."
          : state.selected ? "L’objet en main ne s’ajuste pas à cet emplacement." : "Sélectionne un objet de ton inventaire avant de le placer ici.");
      } else {
        onSave(changed);
        setMessage(chapter[fixture].success);
        setView(undefined);
      }
    } else if (key === "door") {
      const changed = toggleDoor(state);
      if (changed !== state) {
        onSave(changed);
        setMessage(passage.open ? "Tu refermes la porte." : "Tu ouvres la porte.");
        setView(undefined);
      }
    } else if (key === "discover") {
      onSave(discover(state));
      setView(undefined);
    } else {
      if (key === "clue" || key === "record") {
        const [title, text] = chapter[key];
        onSave(rememberExplorationNote(state, key, title, text));
      }
      if (key === "corridor-clue") {
        const [title, text] = corridorEvidence[state.chapter];
        onSave(rememberExplorationNote(state, key, title, text));
      }
      setReply(undefined);
      setView(key);
    }
  }

  function hand() {
    if (points.length === 1) interact(points[0].key);
    else if (points.length) setView("hand");
    else setMessage("Rien à examiner ou à ramasser ici. Regarde les passages autour de toi.");
  }

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || view) return;
    if (event.key in keyboardDirections) {
      event.preventDefault();
      move(keyboardDirections[event.key as keyof typeof keyboardDirections]);
    }
    if (event.key.toLowerCase() === "e") {
      event.preventDefault();
      hand();
    }
  }

  function pressSymbol(index: number) {
    const changed = tapSymbol(state, index);
    if (changed === state) return;
    onSave(changed);
    if (changed.unlocked) {
      setMessage("Le verrou s’ouvre. Le passage est libre.");
      setView(undefined);
    } else if (changed.symbols.length === 0) {
      setMessage("La combinaison est incorrecte. Les commandes se réinitialisent.");
    } else {
      setMessage("");
    }
  }

  return <GamePanel title="Enquêtes en vue subjective" onClose={onClose} gamebook>
    <section className="exploration" onKeyDown={handleKeys} aria-label="Exploration case par case">
      <header className="exploration-heading">
        <div><p>Enquête {state.chapter + 1}/{explorations.length}</p><h3>{chapter.title}</h3></div>
        <span aria-label={"Orientation " + compass[state.facing]}>{compass[state.facing]}</span>
      </header>

      {state.failure ? <section className="exploration-complete" role="status">
        <h4>Enquête interrompue</h4>
        <p>{state.failure}</p>
        <div className="actions">
          <button type="button" className="button primary" onClick={() => {
            onSave(retryExploration(state));
            setView(undefined);
            setReply(undefined);
            setMessage("");
          }}>Recommencer cette enquête</button>
          <button type="button" className="button outline" onClick={onClose}>Revenir à ma partie</button>
        </div>
      </section> : state.completed ? <section className="exploration-complete">
        <h4>{lastChapter ? "Toutes les enquêtes sont résolues" : "Enquête résolue"}</h4>
        <p>{chapter.discovery} La découverte est inscrite dans le journal de ta partie.</p>
        <button type="button" className="button primary" onClick={lastChapter ? onClose : () => {
          onSave(startExploration(state.chapter + 1, state.notes));
          setView(undefined);
          setMessage("");
        }}>{lastChapter ? "Revenir à ma partie" : "Enquête suivante"}</button>
      </section> : <>
        <figure className="exploration-scene" data-view={evidenceView !== undefined ? "evidence" : roomView ? "room" : viewColumn === 1 ? "wall" : "passage"} data-facing={state.facing} style={{
          "--spot-x": (roomView ? interactionPositions[state.room][0] : 51) + "%",
          "--spot-y": (roomView ? interactionPositions[state.room][1] : 56) + "%",
        } as CSSProperties}>
          <div className="exploration-scene-picture" style={illustration} aria-hidden="true"/>
          <figcaption>{roomName} <span>{state.room < roomCount ? "Tableau " + (state.chapter * roomCount + state.room + 1) + "/" + explorations.length * roomCount : "Couloir"}</span></figcaption>
          {points.length > 0 && <button className="exploration-spot" type="button" onClick={hand} aria-label={points.length === 1 ? points[0].label : "Interactions dans le décor"}>✋</button>}
        </figure>
        <p className="exploration-description">{roomDescription}</p>
        <p className="exploration-passage" role="status">Devant toi · {evidenceView === 0 || evidenceView === 1 ? explorationInterviews[state.chapter][evidenceView].name : passage.room < 0 ? "mur"
          : passage.locked ? "porte verrouillée"
          : !passage.open ? "porte fermée vers " + targetName(passage.room)
          : (passage.door ? "porte ouverte vers " : "") + targetName(passage.room)}</p>

        <div className="exploration-controls" aria-label="Déplacements et interaction" role="group">
          {directions.map(([id, icon, label]) => <button key={id} type="button" onClick={() => move(id)} title={label}>
            <span aria-hidden="true">{icon}</span>{label}
          </button>)}
          <button type="button" onClick={hand} className="exploration-hand"><span aria-hidden="true">✋</span>Interagir</button>
        </div>
      </>}

      <div className="exploration-tabs">
        <button type="button" className="button outline" aria-expanded={view === "bag"} onClick={() => setView(view === "bag" ? undefined : "bag")}>
          Inventaire · {objectKeys.filter(key => state.items[key] === "bag").length}
        </button>
        <button type="button" className="button outline" aria-expanded={view === "notes"} onClick={() => setView(view === "notes" ? undefined : "notes")}>
          Carnet · {state.notes.length}
        </button>
        {state.selected && <span>En main <strong>{chapter[state.selected].name}</strong></span>}
      </div>
      <p className="exploration-feedback" role="status">{message}</p>

      {view && !state.failure && <section ref={detail} className="exploration-detail" aria-label="Détail de l’interaction">
        {view === "hand" && <><h4>À portée de main</h4>
          <div className="actions">{points.map(point => <button key={point.key} className="button outline" type="button"
            onClick={() => interact(point.key)}>{point.label}</button>)}</div>
        </>}
        {(view === "clue" || view === "record") && <article className="exploration-document">
          <h4>{chapter[view][0]}</h4>
          {view === "clue" && <div className="exploration-document-art" style={{ backgroundImage: 'url("/images/pixel/exploration/' + chapter.id + '.webp")' }} aria-hidden="true"/>}
          <p>{chapter[view][1]}</p>
          <p className="hint">Indice consigné dans ton carnet.</p>
        </article>}
        {view === "witness" && <><h4>{chapter.witness.name}</h4><p>{chapter.witness.introduction}</p>
          <div className="exploration-questions">{chapter.witness.questions.map(([question, answer], index) =>
            <button type="button" key={question} className="button outline" onClick={() => {
              setReply(answer);
              onSave(rememberExplorationNote(state, "witness-" + index, chapter.witness.name + " · " + question, answer));
            }}>{question}</button>)}</div>
          {reply && <blockquote role="status">{reply}</blockquote>}
        </>}
        {person && contact !== undefined && <><h4>{person.name}</h4>
          <div className="exploration-evidence-art" style={{ backgroundPosition: contact * 50 + "% " + state.chapter * 25 + "%" }} aria-hidden="true"/>
          <p>{person.introduction}</p>
          {state.interviews?.[contact] === undefined
            ? <div className="exploration-questions">{person.choices.map((choice, index) =>
              <button type="button" key={choice.label} className="button outline" onClick={() => onSave(interviewChoice(state, contact, index))}>{choice.label}</button>)}</div>
            : <blockquote role="status">{person.choices[state.interviews[contact]].answer}</blockquote>}
        </>}
        {view === "corridor-clue" && <article className="exploration-document">
          <h4>{corridorEvidence[state.chapter][0]}</h4>
          <div className="exploration-evidence-art" style={{ backgroundPosition: "100% " + state.chapter * 25 + "%" }} aria-hidden="true"/>
          <p>{corridorEvidence[state.chapter][1]}</p>
          <p className="hint">Indice consigné dans ton carnet.</p>
        </article>}
        {view === "lock" && <><h4>{chapter.lock}</h4>
          {canUseLock(state) ? <>
            <p>Choisis les trois commandes dans le bon ordre.</p>
            <div className="actions">{chapter.symbols.map((label, index) =>
              <button type="button" key={label} className="button outline" onClick={() => pressSymbol(index)}>{label}</button>)}</div>
            <p aria-live="polite">{state.symbols.map(symbol => chapter.symbols[symbol]).join(" → ") || "Aucune commande activée."}</p>
          </> : <p>{authorizedToOpen(state) ? "Le mécanisme doit être préparé avant de répondre aux commandes."
            : "L’accès est réservé à l’équipe. Parle à l’un des contacts dans la galerie ou dans le couloir du mécanisme."}</p>}
        </>}
        {view === "bag" && <><h4>Inventaire</h4>
          {objectKeys.every(key => state.items[key] !== "bag") && <p>Ton sac est vide. Utilise la main pour récupérer un objet dans le décor.</p>}
          <ul className="exploration-items">{objectKeys.filter(key => state.items[key] === "bag").map(item => <li key={item}>
            <strong>{chapter[item].name}</strong><p>{chapter[item].description}</p>
            <div className="actions">
              <button type="button" className="button outline" aria-pressed={state.selected === item}
                onClick={() => onSave(chooseItem(state, item))}>{state.selected === item ? "Ranger dans le sac" : "Prendre en main"}</button>
              <button type="button" className="button outline" onClick={() => {
                onSave(putDown(state, item));
                setMessage(chapter[item].name + " laissé dans ce tableau. Tu peux le récupérer avec la main.");
              }}>Déposer au sol</button>
            </div>
          </li>)}</ul>
          {state.selected && <p>Ferme l’inventaire et utilise la main sur l’emplacement voulu.</p>}
        </>}
        {view === "notes" && <><h4>Carnet d’enquête</h4>
          {!state.notes.length && <p>Les documents que tu lis et les réponses des personnages apparaissent ici.</p>}
          <ul className="exploration-items">{state.notes.map(note => <li key={note.key}><strong>{note.title}</strong><p>{note.text}</p></li>)}</ul>
        </>}
        <button type="button" className="button outline" onClick={() => setView(undefined)}>Revenir au tableau</button>
      </section>}
    </section>
  </GamePanel>;
}
