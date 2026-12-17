"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import {
  ahead, canUseLock, chooseItem, compass, discover, explorations, go, objectKeys, pickUp,
  placeItem, pointsFor, putDown, rememberExplorationNote, startExploration, tapSymbol,
  type Exploration, type PointKey,
} from "../lib/life-exploration";
import { GamePanel } from "./game-panel";

type View = "hand" | "clue" | "record" | "witness" | "lock" | "bag" | "notes";
const directions = [
  ["left", "↶", "Tourner à gauche"],
  ["advance", "↑", "Avancer"],
  ["right", "↷", "Tourner à droite"],
  ["back", "↺", "Faire demi-tour"],
] as const;
const interactionPositions = [[72,57],[72,57],[54,55],[56,56],[55,52],[53,57],[56,46],[55,50],[51,48],[55,50]];
const keyboardDirections = { ArrowLeft: "left", ArrowUp: "advance", ArrowRight: "right", ArrowDown: "back" } as const;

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
  const [roomName, roomDescription] = chapter.rooms[state.room];
  const points = pointsFor(state);
  const target = ahead(state.room, state.facing);
  const blocked = target < 0 || target === 9 && !state.unlocked;
  const lastChapter = state.chapter + 1 === explorations.length;
  const illustration = state.room === 8 && state.unlocked && state.facing === 0 ? 9 : state.room;

  function move(movement: typeof directions[number][0]) {
    const next = go(state, movement);
    setReply(undefined);
    setView(undefined);
    if (next === state) {
      setMessage(target < 0 ? "Un mur bloque le passage." : "Le verrou retient encore la porte.");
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
    } else if (key === "discover") {
      onSave(discover(state));
      setView(undefined);
    } else {
      if (key === "clue" || key === "record") {
        const [title, text] = chapter[key];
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

      {state.completed ? <section className="exploration-complete">
        <h4>{lastChapter ? "Toutes les enquêtes sont résolues" : "Enquête résolue"}</h4>
        <p>{chapter.discovery} La découverte est inscrite dans le journal de ta partie.</p>
        <button type="button" className="button primary" onClick={lastChapter ? onClose : () => {
          onSave(startExploration(state.chapter + 1, state.notes));
          setView(undefined);
          setMessage("");
        }}>{lastChapter ? "Revenir à ma partie" : "Enquête suivante"}</button>
      </section> : <>
        <figure className="exploration-scene" data-facing={state.facing} style={{
          "--spot-x": interactionPositions[state.room][0] + "%",
          "--spot-y": interactionPositions[state.room][1] + "%",
        } as CSSProperties}>
          <div className="exploration-scene-picture" style={{ backgroundImage: 'url("/images/pixel/exploration/' + chapter.id + '.webp")',
            backgroundPosition: (illustration % 2) * 100 + "% " + Math.floor(illustration / 2) * 25 + "%" }} aria-hidden="true"/>
          <figcaption>{roomName} <span>Tableau {state.chapter * 10 + state.room + 1}/{explorations.length * 10}</span></figcaption>
          {points.length > 0 && <button className="exploration-spot" type="button" onClick={hand} aria-label={points.length === 1 ? points[0].label : "Interactions dans le décor"}>✋</button>}
        </figure>
        <p className="exploration-description">{roomDescription}</p>
        <p className="exploration-passage" role="status">{blocked ? target < 0 ? "Devant toi · mur" : "Devant toi · porte verrouillée"
          : "Devant toi · " + chapter.rooms[target][0]}</p>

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

      {view && <section ref={detail} className="exploration-detail" aria-label="Détail de l’interaction">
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
        {view === "lock" && <><h4>{chapter.lock}</h4>
          {canUseLock(state) ? <>
            <p>Choisis les trois commandes dans le bon ordre.</p>
            <div className="actions">{chapter.symbols.map((label, index) =>
              <button type="button" key={label} className="button outline" onClick={() => pressSymbol(index)}>{label}</button>)}</div>
            <p aria-live="polite">{state.symbols.map(symbol => chapter.symbols[symbol]).join(" → ") || "Aucune commande activée."}</p>
          </> : <p>Le mécanisme doit être préparé avant de répondre aux commandes.</p>}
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
