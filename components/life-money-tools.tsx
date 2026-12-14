"use client";

import { VehiclePhoto } from "./life-transport";

import { useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { childAge, longState } from "../lib/life-long";
import { familySupport, loanOffers } from "../lib/life-support";
import { licenses, ownsVehicle, transitOptions, vehicleListings, vehiclePhoto, vehicleResale, type License } from "../lib/life-vehicles";
import { euros } from "./use-local";

const money = (amount: number) => euros.format(amount);

export function CloseOneLoans({ life, state, onBorrow }: {
  life: Life; state: AdultLife; onBorrow: (id: string, amount: number) => void;
}) {
  const people = loanOffers(life, state);
  const loans = state.long?.personalLoans ?? [];
  const [picked, setPicked] = useState("");
  const selected = people.find(person => person.id === picked && person.available);
  const [amount, setAmount] = useState(0);
  return <>
    <p>Les prêts entre proches sont sans intérêts dans le jeu. Les remboursements passent dans ton bilan mensuel.</p>
    {!people.length && <p>Tu n’as pas encore de proche à qui demander un prêt.</p>}
    {loans.length >= 3 && <p>Tu as déjà trois prêts en cours.</p>}
    {people.length > 0 && <form onSubmit={event => {
      event.preventDefault();
      if (selected && amount >= 60 && amount <= selected.limit) onBorrow(selected.id, amount);
    }}>
      <label>À qui demander ?
        <select value={selected?.id ?? ""} onChange={event => {
          setPicked(event.target.value);
          setAmount(people.find(person => person.id === event.target.value)?.limit ?? 0);
        }}>
          <option value="">Choisir un proche</option>
          {people.map(person => <option key={person.id} value={person.id} disabled={!person.available}>
            {person.lender} · {person.relation} · {person.available ? "jusqu’à " + money(person.limit) : "indisponible"}
          </option>)}
        </select>
      </label>
      {selected && <>
        <label>Montant du prêt <input type="number" min={60} max={selected.limit} step={1} required value={amount || ""}
          onChange={event => setAmount(Number(event.target.value))}/></label>
        <p className="hint">{amount <= 240 ? 4 : 6} mensualités · sans intérêts</p>
        <button type="submit" className="button outline" disabled={loans.length >= 3}>Confirmer le prêt</button>
      </>}
    </form>}
  </>;
}

export function FamilyBudget({ life, state, onRequest }: { life: Life; state: AdultLife; onRequest?: () => void }) {
  const long = longState(state.long);
  if (!long.children.some(child => childAge(child, state.week) < 18)) return null;
  const { allowance, pensions } = familySupport(life, state, state.week);
  const file = long.allowance;
  const canRequest = !file || file.status === "declined" && state.week - file.week >= 16;
  return <section aria-label="Budget familial">
    <h3>Budget familial</h3>
    <dl className="game-budget">
      <div><dt>Allocations familiales simulées</dt><dd>{file?.status === "pending" ? "Demande en cours" : file?.status === "declined" ? "Demande refusée"
        : file?.status === "approved" ? money(allowance) + " / mois" : "Aucune demande déposée"}</dd></div>
      {(long.custody ?? []).filter(rule => long.children.some(child => rule.children.includes(child.born) && childAge(child, state.week) < 18)).map((rule, index) =>
        <div key={index}><dt>Garde avec {rule.other}</dt><dd>{rule.mode === "shared" ? "Alternée" : rule.mode === "main"
          ? "Principalement chez toi" : rule.mode === "other" ? "Principalement chez l’autre parent" : "À organiser"}</dd></div>)}
      {pensions.map((item, index) => <div key={index}><dt>Pension alimentaire · {item.name}</dt>
        <dd>{money(Math.abs(item.amount))} {item.amount < 0 ? "à verser" : "à recevoir"} / mois</dd></div>)}
    </dl>
    {onRequest && canRequest && <button className="button outline" onClick={onRequest}>Demander les allocations familiales</button>}
  </section>;
}

export function VehicleMarket({ life, state, onBuy, onExam, onSell, onTransit }: {
  life: Life; state: AdultLife; onBuy: (id: number, financed: boolean) => void; onExam: (kind: License) => void;
  onSell: () => void; onTransit: (kind: "bus" | "metro" | "train") => void;
}) {
  const long = longState(state.long);
  const transport = long.transport;
  const locked = ownsVehicle(transport);
  const resale = transport && vehicleResale(transport, state.week);
  const current = transport && vehiclePhoto(transport);
  const [filter, setFilter] = useState("Tout");
  const listings = vehicleListings(life, state).filter(item => filter === "Tout" || item.condition === filter);
  const exam = long.licenseExam;
  const driving = long.driving;
  return <>
    <section aria-label="Permis et CACES">
      <h3>Permis et CACES</h3>
      <p className="hint">Les qualifications demandées débloquent les annonces et les métiers correspondants.</p>
      {driving?.suspended ? <p>Permis suspendu · {driving.rehabilitation ? "étape suivante : repasser les épreuves" : "un stage sera proposé dans les événements"}</p>
        : long.licenses?.some(kind => kind !== "caces") && <p>{driving?.points ?? 12}/12 points · Conduite {(driving?.style ?? 0) >= 6 ? "très risquée" : (driving?.style ?? 0) > 0 ? "rapide" : "respectueuse"}</p>}
      {exam && <p>Examen en cours · {licenses[exam.kind].title} · {Math.max(0, exam.due - state.week)} sem.</p>}
      <div className="game-choices">{(Object.keys(licenses) as License[]).map(kind => {
        const plan = licenses[kind];
        const acquired = long.licenses?.includes(kind);
        const prerequisite = kind === "c" && !long.licenses?.includes("b");
        return <button key={kind} type="button" className="button outline"
          disabled={acquired || kind !== "caces" && Boolean(driving?.suspended) || Boolean(exam) || life.age < plan.minimumAge || prerequisite} onClick={() => onExam(kind)}>
          <span>{plan.title}<small className="game-choice-hint">{acquired ? "Obtenu" : prerequisite ? "Permis B requis"
            : plan.weeks + " semaines · à partir de " + plan.minimumAge + " ans"}</small></span>
          {!acquired && <strong>{money(plan.cost)}</strong>}
        </button>;
      })}</div>
    </section>
    <section aria-label="Transport actuel">
      <h3>Mon transport</h3>
      {current && <div className="game-transport-card">
        <VehiclePhoto cell={current.cell} title={current.title}/>
        <div>
          <strong>{current.title}</strong>
          {transport?.lease && <p>Véhicule en leasing. L’option d’achat est proposée à la fin du contrat.</p>}
          {resale && <>
            <p>Prix de revente · {money(resale.gross)}</p>
            {resale.balance > 0 && <p>Crédit à solder · {money(resale.balance)} · {resale.net < 0 ? "Reste à payer" : "Montant net reçu"} {money(Math.abs(resale.net))}</p>}
            <button type="button" className="button outline" disabled={resale.net < 0 && life.cash + resale.net < 0} onClick={() => {
              if (window.confirm("Confirmer la revente de ton véhicule ?")) onSell();
            }}>Revendre mon véhicule</button>
          </>}
        </div>
      </div>}
      {!locked && <div className="actions">
        {transitOptions(life, state).map(kind => <button key={kind} className="button outline"
          disabled={transport?.kind === kind} onClick={() => onTransit(kind)}>{{ bus: "Bus", metro: "Métro", train: "Train" }[kind]}</button>)}
      </div>}
    </section>
    <section aria-label="Véhicules à acheter">
      <h3>Annonces de véhicules</h3>
      {locked && <p>Tu ne peux avoir qu’un seul véhicule. Revends ton véhicule actif ou termine ton leasing avant un nouvel achat.</p>}
      <div className="expense-select">
        <label htmlFor="vehicle-filter">État du véhicule</label>
        <select id="vehicle-filter" value={filter} onChange={event => setFilter(event.target.value)}>
          {["Tout", "Neuf", "Occasion", "Reconditionné", "Collection"].map(option => <option key={option}>{option}</option>)}
        </select>
      </div>
      <div className="game-vehicle-list game-vehicle-market">{listings.map(item =>
        <article className="card" key={item.id}>
          <VehiclePhoto cell={item.photo} title={item.title}/>
          <h4>{item.title} · {money(item.price)}</h4>
          <p>{item.condition}</p>
          <p>Entretien et usage {money(item.running)}/mois</p>
          <p className="hint">Apport {money(item.down)} · {money(item.credit.payment)}/mois pendant {item.credit.remaining} mois</p>
          {item.license && !item.hasLicense && <p className="hint">{licenses[item.license].title} requis</p>}
          {life.cash - item.price < 0 && <p className="hint">Solde après achat comptant · {money(life.cash - item.price)}</p>}
          <div className="actions">
            <button type="button" className="button outline" aria-label={"Acheter comptant · " + item.title}
              disabled={locked || !item.hasLicense} onClick={() => onBuy(item.id, false)}>Acheter comptant</button>
            <button type="button" className="button outline" aria-label={"Acheter à crédit · " + item.title}
              disabled={locked || !item.creditEligible} onClick={() => onBuy(item.id, true)}>Acheter à crédit</button>
          </div>
        </article>)}</div>
    </section>
  </>;
}
