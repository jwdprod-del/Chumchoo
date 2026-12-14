"use client";

import { compatibleCommutes, needsWorkCommute } from "../lib/life-commute";
import { LifeArt } from "./life-art";
import { useEffect, useRef, useState } from "react";
import { adultState, calendar, previewExpenses, reviseExpenses } from "../lib/life-adult";
import { canChangeTransport, expenseOptions, reviewableExpenses, type BudgetDraft, type TransportPlan } from "../lib/life-expenses";
import type { Life } from "../lib/life-game";
import { longState, transportPlans } from "../lib/life-long";
import { tripTotal } from "../lib/life-holidays";
import { euros } from "./use-local";

const format = (amount: number) => euros.format(amount);
const transitLabels = ["Transport quotidien", "Abonnement bus", "Abonnement métro", "Abonnement train"];

export function ExpenseReview({ life, onSave, onClose }: {
  life: Life; onSave: (life: Life) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const adult = adultState(life);
  const long = longState(adult.long);
  const transport = long.transport?.kind;
  const [draft, setDraft] = useState<BudgetDraft>({
    plans: adult.expensePlans ?? {},
    transport: transport === "bus" || transport === "metro" || transport === "train" ? transport : "default",
  });

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  const changed = reviseExpenses(life, draft);
  const previous = previewExpenses(life);
  const preview = previewExpenses(changed);
  const total = -preview.charges.reduce((amount, entry) => amount + entry.amount, 0);
  const savings = -previous.charges.reduce((amount, entry) => amount + entry.amount, 0) - total;
  const editable = reviewableExpenses(life, long);
  const commute = needsWorkCommute(life, adult) ? compatibleCommutes(life, long) : undefined;
  const transportOptions = (["default", "bus", "metro", "train"] as const).filter(kind =>
    !commute || commute.some(option => option.mode === (kind === "default" ? "walk" : kind)));
  const transitEditable = canChangeTransport(long) && transportOptions.length > 0;
  const transportValue = transportOptions.includes(draft.transport) ? draft.transport : "";

  const hidden = new Set<string>(editable.map(({ key }) => expenseOptions[key].label));
  if (transitEditable) transitLabels.forEach(label => hidden.add(label));
  const otherCharges = preview.charges.filter(entry => !hidden.has(entry.label));
  const defaultTransport = Math.round(88 * life.bills / 650);
  const month = calendar(adult.week).month;

  return <dialog ref={dialog} className="month-dialog expense-review" aria-labelledby="expense-title" onClose={onClose}>
    <header className="month-title">
      <p className="eyebrow">Mois {month} · Budget du foyer</p>
      <h2 id="expense-title">Réviser mes dépenses</h2>
      <p>Compare les options. Tes choix s’appliquent au prochain bilan, sans faire avancer la semaine.</p>
    </header>
    <div className="expense-review-body">
      <LifeArt sheet="outils" index={14}/>
      {editable.map(({ key, base }) => <div key={key} className="expense-select">
        <label htmlFor={"expense-" + key}>{expenseOptions[key].label}</label>
        <select id={"expense-" + key} value={draft.plans[key] ?? 0}
          onChange={event => setDraft({ ...draft, plans: { ...draft.plans, [key]: Number(event.target.value) } })}>
          {expenseOptions[key].plans.map(({ name, rate }, index) => <option key={name} value={index}>{name} · {format(Math.round(base * rate))}</option>)}
        </select>
      </div>)}
      {transitEditable && <div className="expense-select">
        <label htmlFor="expense-transport">Transport</label>
        <select id="expense-transport" value={transportValue} onChange={event => setDraft({ ...draft, transport: event.target.value as TransportPlan })}>
          {!transportValue && <option value="" disabled>Choisir un trajet compatible</option>}
          {transportOptions.map(kind => <option key={kind} value={kind}>{kind === "default"
            ? "Budget transport habituel · " + format(defaultTransport)
            : "Abonnement " + transportPlans[kind].name.toLowerCase() + " · " + format(transportPlans[kind].running)}</option>)}
        </select>
      </div>}
      {otherCharges.length > 0 && <details className="expense-extra">
        <summary>Autres charges du mois</summary>
        <p className="hint">Le loyer, les échéances et les autres engagements suivent les choix déjà faits dans la partie.</p>
        <dl>{otherCharges.map(({ label, amount }, index) => <div key={index}><dt>{label}</dt><dd>{format(-amount)}</dd></div>)}</dl>
      </details>}
      {(preview.posted.length > 0 || preview.trip) && <details className="expense-extra">
        <summary>Dépenses ponctuelles de ce mois</summary>
        <dl>
          {preview.posted.map(({ label, amount }, index) => <div key={index}><dt>{label} · déjà dépensé</dt><dd>{format(-amount)}</dd></div>)}
          {preview.trip && <div><dt>Vacances · à débiter au départ</dt><dd>{format(tripTotal(preview.trip))}</dd></div>}
        </dl>
      </details>}
      {preview.support.length > 0 && <div className="expense-extra"><strong>Aides, pensions et contributions reçues</strong>
        <dl>{preview.support.map(({ label, amount }) => <div key={label}><dt>{label}</dt><dd>{format(amount)}</dd></div>)}</dl></div>}
      <p className="hint">Montants fictifs. L’estimation porte sur les charges du prochain bilan, hors frais de découvert et dépenses ponctuelles.</p>
    </div>
    <div className="expense-review-footer">
      <div className="expense-totals" aria-live="polite">
        <p><span>Charges estimées</span><strong>{format(total)}</strong></p>
        <p><span>{savings >= 0 ? "Économie estimée" : "Coût supplémentaire"}</span><strong>{format(Math.abs(savings))}</strong></p>
      </div>
      <div className="actions">
        <button className="button primary" onClick={() => onSave(changed)}>Appliquer au budget</button>
        <button className="button outline" onClick={() => dialog.current?.close()}>Annuler</button>
      </div>
    </div>
  </dialog>;
}
