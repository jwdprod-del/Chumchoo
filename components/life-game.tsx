"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { chapter, currentEvent, eventText, firstAge, isAdult, lastAge, startLife, takeTurn, type Life } from "../lib/life-game";
import { adultState, calendar, choiceBlocked, situation, takeWeek } from "../lib/life-adult";
import { EncounterProfile, SelfProfile, SocialPanel } from "./life-social";
import { MonthStatement } from "./month-statement";
import { originLabel, type LifeOrigin } from "../lib/life-origin";
import { LifePortrait, LifeScene } from "./life-portrait";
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
  const starting = useRef(false);
  const [pending, setPending] = useState(false);
  const [replayStatement, setReplayStatement] = useState(false);
  const adult = life && isAdult(life.age) ? adultState(life) : null;
  const when = adult && calendar(adult.week);
  const ended = life && (life.age >= lastAge || adult?.ended);
  const event = life && !ended ? adult ? situation(life) : currentEvent(life) : undefined;
  const statement = adult?.lastStatement;
  const unreadStatement = statement && adult.acknowledgedMonth !== statement.month;

  useEffect(() => {
    if (focusTurn.current && turnHeading.current) {
      turnHeading.current.focus();
      focusTurn.current = false;
    }
  }, [life]);

  async function newGame() {
    if (starting.current) return;
    if (life && event && !window.confirm("Remplacer la partie en cours par une nouvelle vie ?")) return;
    starting.current = true;
    setPending(true);
    let origin: LifeOrigin | undefined;
    try {
      const response = await fetch("/api/jeu-de-vie/origine", { signal: AbortSignal.timeout(2500) });
      if (response.ok) origin = await response.json() as LifeOrigin;
    } catch {
      // The local list keeps the game playable without a network response.
    }
    focusTurn.current = true;
    setReplayStatement(false);
    save(startLife(crypto.getRandomValues(new Uint32Array(1))[0], life ?? undefined, origin));
    starting.current = false;
    setPending(false);
  }

  if (!ready) return <p role="status">Chargement de la partie…</p>;

  if (!life) return <section className="game-start card">
    <div><h2>Une vie à inventer</h2><p>Ton personnage commence à 10 ans. À 18 ans, il entre dans la vie active et tu prends des décisions chaque semaine. Tous les quatre tours, tu vois ce que le mois lui a rapporté et ce qu’il lui a coûté.</p>
    <button className="button primary" disabled={pending} onClick={newGame}>{pending ? "Création du personnage…" : "Tirer un personnage et jouer"} <span aria-hidden="true">↗</span></button></div>
    <LifeScene stage="child" seed={1972} companion={9021}/>
  </section>;

  const last = life.journal[0];
  const origin = originLabel(life.countryCode ?? "FR");
  const stage = isAdult(life.age) ? "adult" : life.age >= 14 ? "teen" : "child";
  const ending = adult?.ended === "accident"
    ? "Ton personnage est décédé dans un accident de la route. Le journal conserve les décisions de sa partie."
    : life.cash < 0 ? "Ton personnage arrive à 30 ans avec un budget à rééquilibrer."
      : "Ton personnage arrive à 30 ans avec un solde positif ou à l’équilibre.";
  const choose = (index: number) => {
    focusTurn.current = true;
    save(adult ? takeWeek(life, index) : takeTurn(life, index === 0 ? 0 : 1));
  };
  return <div className="game-grid">
    <aside className="card game-profile">
      <div className="game-identity"><LifePortrait seed={life.seed}/><div><h2>{life.name}</h2><p>{life.age} ans · {life.city}, {origin.country} <span aria-hidden="true">{origin.flag}</span></p></div></div>
      <SelfProfile person={life}/>
      <dl className="game-budget">
        <div><dt>{life.cash < 0 ? "Déficit cumulé" : "Réserve"}</dt><dd>{money(life.cash)}</dd></div>
        {adult && <>
          <div><dt>Situation</dt><dd>{adult.work.status === "working" ? life.job : "En recherche d’emploi"}</dd></div>
          {adult.work.status === "working" && <div><dt>Salaire net simulé</dt><dd>{money(life.pay)} / mois</dd></div>}
          <div><dt>Revenus acquis ce mois</dt><dd>{money(adult.wages + adult.benefits + (adult.partnerWages ?? 0))}</dd></div>
          <div><dt>Loyer</dt><dd>{money(life.rent)} / mois</dd></div>
          <div><dt>Autres charges de base</dt><dd>{money(life.bills)} / mois</dd></div>
          {adult.pet && <div><dt>Animal</dt><dd>{adult.pet.kind} · santé {adult.pet.health}/100</dd></div>}
          {adult.trip && <div><dt>Vacances · mois {adult.trip.due}</dt><dd>{money(adult.trip.transport + adult.trip.stay + adult.trip.other)}</dd></div>}
        </>}
      </dl>
      {meters.map(([label, key]) => <div className="game-meter" key={key}>
        <label htmlFor={"game-" + key}>{label}<span>{life[key]} / 100</span></label>
        <meter id={"game-" + key} min={0} max={100} value={life[key]}>{life[key]} / 100</meter>
      </div>)}
      <SocialPanel playerSeed={life.seed} week={adult?.week ?? 0} stored={adult?.social}/>
      {statement && <button className="button outline" onClick={() => setReplayStatement(true)}>Revoir le dernier bilan</button>}
      <button className="text-button" disabled={pending} onClick={newGame}>{event ? "Recommencer avec un autre personnage" : "Jouer une nouvelle vie"}</button>
      {error && <p role="status">La sauvegarde locale est indisponible sur ce navigateur.</p>}
    </aside>
    <div className="game-main">
      <section className="card game-turn" aria-labelledby="turn-heading" aria-busy={pending}>
        <LifeScene stage={stage} seed={life.seed} companion={(life.seed ^ 19873) >>> 0}/>
        <p className="eyebrow">{when ? `Vie active · ${life.age} ans · Mois ${when.month} · Semaine ${when.weekInMonth}/4` : chapter(life.age) + " · " + life.age + " ans"}</p>
        <h2 id="turn-heading" ref={turnHeading} tabIndex={-1}>{event?.title ?? "Bilan de cette vie"}</h2>
        <progress value={when ? when.weekInMonth : life.age - firstAge} max={when ? 4 : 18 - firstAge} aria-label={when ? "Semaine dans le mois" : "Avancement vers la vie active"}/>
        {event ? <>
          <p>{eventText(event.story, life)}</p>
          {"person" in event && event.person && <EncounterProfile key={event.person.seed} person={event.person} playerSeed={life.seed}/>}
          <div className="game-choices">
            {event.options.map((choice, index) => {
              const blocked = adult && choiceBlocked(life, choice);
              const cost = adult && "cost" in choice ? choice.cost : undefined;
              return <button key={choice.label} className="button outline" disabled={Boolean(pending || blocked)} onClick={() => choose(index)}>
                <span>{eventText(choice.label, life)}{"detail" in choice && choice.detail && <small className="game-choice-hint">{choice.detail}</small>}{blocked && <small className="game-choice-hint">Limite de découvert atteinte</small>}</span>
                {cost ? <strong>{money(cost)}</strong> : <span aria-hidden="true">↗</span>}
              </button>;
            })}
          </div>
          {adult && <p className="hint">Les montants et règles sont fictifs. Chaque choix fait avancer d’une semaine.</p>}
        </> : <>
          <p>{ending} Consulte le journal pour retrouver les décisions qui ont compté.</p>
          <div className="actions"><button className="button primary" disabled={pending} onClick={newGame}>Jouer une nouvelle vie</button><Link className="button outline" href="/budget">Tester mon propre budget ↗</Link></div>
        </>}
      </section>
      {last && <section className="card game-feedback" aria-label="Conséquence du dernier choix">
        <p><strong>{last.week === undefined ? last.age + " ans" : "Mois " + calendar(last.week).month + " · Semaine " + calendar(last.week).weekInMonth} · {last.event}</strong></p><p>{eventText(last.note, life)}</p>
        <p className="hint">Variation du solde · {last.change > 0 ? "+" : ""}{money(last.change)}</p>
      </section>}
      {life.journal.length > 1 && <details className="card"><summary>Journal de {life.name} · {Math.min(life.journal.length, 24)} décisions récentes</summary>
        <ol className="game-journal">{life.journal.slice(0, 24).map(entry => <li key={entry.week ?? "age-" + entry.age}><strong>{entry.age} ans · {entry.event}</strong><p>{eventText(entry.note, life)} Variation de la réserve · {entry.change > 0 ? "+" : ""}{money(entry.change)}.</p></li>)}</ol>
      </details>}
    </div>
    {statement && adult && <MonthStatement statement={statement} open={Boolean(unreadStatement || replayStatement)} onClose={() => {
      setReplayStatement(false);
      if (unreadStatement) save({ ...life, adult: { ...adult, acknowledgedMonth: statement.month } });
    }}/>}
  </div>;
}
