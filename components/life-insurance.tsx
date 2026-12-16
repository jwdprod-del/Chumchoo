import { LifeArt } from "./life-art";
import { useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import { calendarMonthLabel, weeksPerMonth } from "../lib/life-calendar";
import type { Life } from "../lib/life-game";
import {
  changeInsurance, insurable, insuranceCompanies, insuranceLabels, insurancePolicy, insuranceQuote,
  insuranceTiers, riskLabels, type InsuranceKind, type Risk,
} from "../lib/life-insurance";
import { longState } from "../lib/life-long";
import { adjustSavings, emptySavings, maxMonthlySavings, savingsKinds, savingsProducts, savingsRoom, type SavingsKind } from "../lib/life-savings";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";

function InsuranceOffers({ kind, life, state, onSave }: {
  kind: InsuranceKind; life: Life; state: AdultLife; onSave: (life: Life) => void;
}) {
  const long = longState(state.long);
  const current = insurancePolicy(long, kind, state.week);
  const pending = long.insurance?.[kind]?.pending;
  const scheduled = pending && pending.week > state.week ? pending : undefined;
  const [company, setCompany] = useState(scheduled?.policy.company ?? current.company);
  const currentQuote = insuranceQuote(kind, current, long.transport);
  if (!insurable(long, kind)) return <section className="card">
    <h3>{insuranceLabels[kind]}</h3>
    <p>{kind === "motor" ? "Les contrats sont disponibles quand tu possèdes une voiture, une moto ou un scooter." : "Tu habites en maison de retraite."}</p>
  </section>;
  return <section aria-label={insuranceLabels[kind]}>
    <LifeArt sheet="outils" index={kind === "home" ? 2 : 3}/>
    <h3>{insuranceLabels[kind]}</h3>
    <p>Contrat actif · {insuranceCompanies[current.company].name} · {insuranceTiers[current.tier]} · {euros.format(currentQuote.premium)}/mois</p>
    {scheduled && <p role="status">À partir de {calendarMonthLabel(scheduled.week / weeksPerMonth + 1)} · {insuranceCompanies[scheduled.policy.company].name} · {insuranceTiers[scheduled.policy.tier]}</p>}
    <label className="market-filter">Compagnie · {kind === "home" ? "habitation" : "véhicule"}
      <select value={company} onChange={event => setCompany(event.target.value as keyof typeof insuranceCompanies)}>
        {Object.entries(insuranceCompanies).map(([id, insurer]) => <option key={id} value={id}>{insurer.name}</option>)}
      </select>
    </label>
    <div className="game-vehicle-list">
      {(Object.keys(insuranceTiers) as (keyof typeof insuranceTiers)[]).map(tier => {
        const policy = { company, tier };
        const quote = insuranceQuote(kind, policy, long.transport);
        const active = company === current.company && tier === current.tier;
        const selected = company === scheduled?.policy.company && tier === scheduled.policy.tier;
        return <article className="card" key={tier}>
          <h4>{insuranceTiers[tier]}</h4>
          <p><strong>{euros.format(quote.premium)} / mois</strong> · {euros.format(quote.deductible)} de franchise par sinistre</p>
          <p>Dossier traité en {quote.delay} semaines, puis remboursement au prochain bilan.</p>
          <details>
            <summary>Détail des garanties</summary>
            <ul>{Object.entries(quote.includes).map(([risk, { rate, cap }]) => <li key={risk}>
              {riskLabels[risk as Risk]} · {Math.round(rate * 100)} % avant franchise, jusqu’à {euros.format(cap)}
            </li>)}</ul>
          </details>
          <button type="button" className="button outline" disabled={selected || active && !scheduled}
            onClick={() => onSave(changeInsurance(life, state, kind, policy))}>
            {selected ? "Changement prévu" : active ? scheduled ? "Conserver ce contrat" : "Contrat actif" : "Choisir cette formule"}
          </button>
        </article>;
      })}
    </div>
  </section>;
}

function SavingsOffer({ kind, life, state, onSave }: {
  kind: SavingsKind; life: Life; state: AdultLife; onSave: (life: Life) => void;
}) {
  const account = state.long?.savings?.[kind] ?? emptySavings;
  const { label, rate, risk, cap } = savingsProducts[kind];
  const maxDeposit = Math.min(Math.floor(life.cash * 100 + 1e-7), savingsRoom(kind, account.balance)) / 100;
  const annualRate = rate?.toLocaleString("fr-FR", { style: "percent", maximumFractionDigits: 2 });
  const [message, setMessage] = useState("");
  return <section className="card" aria-label={label}>
    <h3>{label} · {annualRate ? annualRate + " simulés/an" : "Cours variable"}</h3>
    <p className="hint">{risk}{cap !== null && " Plafond de " + euros.format(cap) + ". Intérêts crédités à la fin de chaque année de jeu, selon les soldes mensuels."}</p>
    <dl className="game-budget">
      <div><dt>Solde de l’épargne</dt><dd>{euros.format(account.balance / 100)}</dd></div>
      <div><dt>{rate === null ? "Gain ou perte dans le jeu" : "Intérêts gagnés"}</dt><dd>{euros.format(account.interest / 100)}</dd></div>
      <div><dt>Versement automatique</dt><dd>{euros.format(account.monthly / 100)} / mois</dd></div>
    </dl>
    {maxDeposit >= .01 && <form className="player-form" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const deposit = Math.round(Number(new FormData(form).get("deposit")) * 100);
      const next = adjustSavings(life, state, kind, { deposit });
      if (next === life) return;
      onSave(next);
      form.reset();
      setMessage(euros.format(deposit / 100) + " transférés vers ce placement.");
    }}>
      <label>Dépôt immédiat en euros<input name="deposit" type="number" step=".01" min=".01" max={maxDeposit} required/></label>
      <button className="button outline">Placer cette somme</button>
    </form>}
    <form className="player-form" onSubmit={event => {
      event.preventDefault();
      const monthly = Math.round(Number(new FormData(event.currentTarget).get("monthly")) * 100);
      const next = adjustSavings(life, state, kind, { monthly });
      if (next === life) return;
      onSave(next);
      setMessage(monthly ? "Versement mensuel enregistré." : "Versements suspendus.");
    }}>
      <label>Versement en euros
        <input type="number" name="monthly" key={account.monthly} defaultValue={account.monthly / 100}
          min={0} step=".01" max={cap === null ? maxMonthlySavings : Math.min(cap, maxMonthlySavings)} required/>
      </label>
      <button className="button outline">Enregistrer le versement</button>
    </form>
    {account.monthly > 0 && <button className="text-button" type="button" onClick={() => {
      onSave(adjustSavings(life, state, kind, { monthly: 0 }));
      setMessage("Versements suspendus.");
    }}>Suspendre les versements</button>}
    {account.balance > 0 && <form className="player-form" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const withdrawal = Math.round(Number(new FormData(form).get("withdrawal")) * 100);
      const next = adjustSavings(life, state, kind, { withdrawal });
      if (next === life) return;
      onSave(next);
      form.reset();
      setMessage(euros.format((kind === "pel" ? account.balance : withdrawal) / 100) + " transférés vers ton budget.");
    }}>
      <label>Retrait en euros<input type="number" name="withdrawal" min=".01" max={account.balance / 100} step=".01" required/></label>
      <button className="button outline">{kind === "pel" ? "Clôturer et transférer le solde" : "Retirer vers mon budget"}</button>
    </form>}
    {message && <p role="status">{message}</p>}
  </section>;
}

export function InsuranceAndSavings({ life, state, onSave, onClose, initial = "insurance" }: {
  life: Life; state: AdultLife; onSave: (life: Life) => void; onClose: () => void; initial?: "insurance" | "savings";
}) {
  const [show, setShow] = useState<"insurance" | "savings">(initial);
  const claims = state.long?.insuranceClaims ?? [];
  return <GamePanel title="Assurances et épargne" onClose={onClose}>
    <div className="actions">
      <button type="button" className={"button " + (show === "insurance" ? "primary" : "outline")} aria-pressed={show === "insurance"} onClick={() => setShow("insurance")}>Contrats et sinistres</button>
      <button type="button" className={"button " + (show === "savings" ? "primary" : "outline")} aria-pressed={show === "savings"} onClick={() => setShow("savings")}>Mon épargne</button>
    </div>
    {show === "insurance" ? <>
      <p>Les montants et garanties sont propres au jeu. Les changements de contrat prennent effet le mois suivant.</p>
      {(["home", "motor"] as const).map(kind => <InsuranceOffers key={kind} kind={kind} life={life} state={state} onSave={onSave}/>)}
      {claims.length > 0 && <section>
        <h3>Remboursements en attente</h3>
        <dl className="game-budget">{claims.map((claim, index) => <div key={index}>
          <dt>{claim.title} · {claim.insurer} · bilan de {calendarMonthLabel(Math.floor(claim.due / weeksPerMonth) + 1)} ou suivant</dt>
          <dd>{euros.format(claim.amount)}</dd>
        </div>)}</dl>
      </section>}
    </> : <>
      <p>Les versements se font après les dépenses du mois, selon le solde disponible. Les intérêts sont calculés chaque mois à partir du taux annuel simulé. Tu peux modifier tes versements ou retirer de l’argent à tout moment hors périodes de gel du budget.</p>
      {savingsKinds.map(kind => <SavingsOffer key={kind} kind={kind} life={life} state={state} onSave={onSave}/>)}
    </>}
  </GamePanel>;
}
