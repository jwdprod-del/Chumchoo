"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { chapter, currentEvent, firstAge, isAdult, lastAge, monthlyBalance, startLife, takeTurn, type Life } from "../lib/life-game";
import { euros, keys, useLocal } from "./use-local";

function money(value: number) { return euros.format(value); }

const meters = [
  ["Bien-être", "well"],
  ["Compétences", "skills"],
  ["Entourage", "ties"],
] as const;

export function LifeGame() {
  const { value: life, ready, save, error } = useLocal<Life | null>(keys.life, null);
  const turnHeading = useRef<HTMLHeadingElement>(null);
  const focusTurn = useRef(false);
  const event = life && currentEvent(life);

  useEffect(() => {
    if (focusTurn.current && turnHeading.current) {
      turnHeading.current.focus();
      focusTurn.current = false;
    }
  }, [life]);

  function newGame() {
    if (life && event && !window.confirm("Remplacer la partie en cours par une nouvelle vie ?")) return;
    focusTurn.current = true;
    save(startLife(crypto.getRandomValues(new Uint32Array(1))[0], life ?? undefined));
  }

  if (!ready) return <p role="status">Chargement de la partie…</p>;

  if (!life) return <section className="game-start card">
    <div><h2>Une vie à inventer</h2><p>Ton personnage commence à 10 ans. Chaque décision fait avancer d’un an. À 18 ans, il découvre son premier emploi, son loyer et ses charges. À 30 ans, tu fais le bilan de ses choix.</p>
    <button className="button primary" onClick={newGame}>Tirer un personnage et jouer <span aria-hidden="true">↗</span></button></div>
    <div className="game-ages" aria-label="De l’enfance à la vie active"><span><strong>10</strong> Enfance</span><span><strong>18</strong> Vie active</span><span><strong>30</strong> Bilan</span></div>
  </section>;

  const last = life.journal[0];
  const ending = life.cash < 0
    ? "Ton personnage arrive à 30 ans avec un budget à rééquilibrer."
    : "Ton personnage arrive à 30 ans avec une réserve disponible.";
  return <div className="game-grid">
    <aside className="card game-profile">
      <div className="game-identity"><span className="icon lilac" aria-hidden="true">{life.name[0]}</span><div><h2>{life.name}</h2><p>{life.city} · {life.age} ans</p></div></div>
      <dl className="game-budget">
        <div><dt>{life.cash < 0 ? "Déficit cumulé" : "Réserve"}</dt><dd>{money(life.cash)}</dd></div>
        {isAdult(life.age) && <>
          <div><dt>Emploi</dt><dd>{life.job}</dd></div>
          <div><dt>Salaire net simulé</dt><dd>{money(life.pay)} / mois</dd></div>
          <div><dt>Loyer</dt><dd>{money(life.rent)} / mois</dd></div>
          <div><dt>Autres charges</dt><dd>{money(life.bills)} / mois</dd></div>
          <div><dt>Solde mensuel</dt><dd>{money(monthlyBalance(life))}</dd></div>
        </>}
      </dl>
      {meters.map(([label, key]) => <div className="game-meter" key={key}>
        <label htmlFor={"game-" + key}>{label}<span>{life[key]} / 100</span></label>
        <meter id={"game-" + key} min={0} max={100} value={life[key]}>{life[key]} / 100</meter>
      </div>)}
      <button className="text-button" onClick={newGame}>{event ? "Recommencer avec un autre personnage" : "Jouer une nouvelle vie"}</button>
      {error && <p role="status">La sauvegarde locale est indisponible sur ce navigateur.</p>}
    </aside>
    <div className="game-main">
      <section className="card game-turn" aria-labelledby="turn-heading">
        <p className="eyebrow">{event ? chapter(life.age) + " · " + life.age + " ans" : "Bilan · " + lastAge + " ans"}</p>
        <h2 id="turn-heading" ref={turnHeading} tabIndex={-1}>{event?.title ?? "Une vie, vingt décisions"}</h2>
        <progress value={life.age - firstAge} max={lastAge - firstAge} aria-label="Avancement de la partie"/>
        {event ? <>
          <p>{event.story.replaceAll("{friend}", life.friend)}</p>
          <div className="game-choices">
            {event.options.map((choice, index) => <button key={choice.label} className="button outline" onClick={() => {
              focusTurn.current = true;
              save(takeTurn(life, index === 0 ? 0 : 1));
            }}>{choice.label} <span aria-hidden="true">↗</span></button>)}
          </div>
          {isAdult(life.age) && <p className="hint">Ce tour applique douze mois de revenus et de charges, avec les changements et le coût ponctuel du choix.</p>}
        </> : <>
          <p>{ending} Consulte le journal pour retrouver les décisions qui ont compté.</p>
          <div className="actions"><button className="button primary" onClick={newGame}>Jouer une nouvelle vie</button><Link className="button outline" href="/budget">Tester mon propre budget ↗</Link></div>
        </>}
      </section>
      {last && <section className="card game-feedback" aria-label="Conséquence du dernier choix">
        <p><strong>{last.age} ans · {last.event}</strong></p><p>{last.note.replaceAll("{friend}", life.friend)}</p>
        <p className="hint">Variation de la réserve{isAdult(last.age) ? " sur l’année" : ""} · {last.change > 0 ? "+" : ""}{money(last.change)}</p>
      </section>}
      {life.journal.length > 1 && <details className="card"><summary>Journal de {life.name} · {life.journal.length} décisions</summary>
        <ol className="game-journal">{life.journal.map(entry => <li key={entry.age}><strong>{entry.age} ans · {entry.event}</strong><p>{entry.note.replaceAll("{friend}", life.friend)} Variation de la réserve · {entry.change > 0 ? "+" : ""}{money(entry.change)}.</p></li>)}</ol>
      </details>}
    </div>
  </div>;
}
