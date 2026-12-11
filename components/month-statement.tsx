"use client";

import { useEffect, useRef } from "react";
import type { Statement } from "../lib/life-adult";
import { euros } from "./use-local";

function signed(amount: number) {
  return (amount > 0 ? "+" : "") + euros.format(amount);
}

export function MonthStatement({ statement, open, onClose, onReview }: {
  statement: Statement; open: boolean; onClose: () => void; onReview?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reviewRequested = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
  }, [open, statement.month]);

  const income = statement.entries.filter(entry => entry.amount > 0);
  const expenses = statement.entries.filter(entry => entry.amount < 0);
  return <dialog ref={dialog} className="month-dialog" aria-labelledby="month-title" onClose={() => {
    onClose();
    if (reviewRequested.current) {
      reviewRequested.current = false;
      onReview?.();
    }
  }}>
    <header className="month-title">
      <p className="eyebrow">Mois {statement.month} clôturé</p>
      <h2 id="month-title">{income.length ? "Tes revenus sont arrivés !" : "Aucun revenu ce mois-ci"}</h2>
      <p>Solde au début du mois · {euros.format(statement.opening)}</p>
    </header>
    {statement.notices?.length ? <ul className="month-entries">{statement.notices.map(message => <li key={message}>{message}</li>)}</ul> : null}
    <dl className="month-entries">
      {[...income, ...expenses].map((entry, index) => <div key={index} data-credit={entry.amount > 0}
        style={{ animationDelay: Math.min(index, 9) * 60 + "ms" }}>
        <dt>{entry.label}</dt><dd>{signed(entry.amount)}</dd>
      </div>)}
    </dl>
    <div className="month-closing" data-negative={statement.closing < 0}>
      <strong>{statement.closing < 0 ? "Solde à découvert" : "Solde de fin de mois"}</strong>
      <strong>{euros.format(statement.closing)}</strong>
    </div>
    <div className="actions month-continue">
      <button className="button primary" onClick={() => dialog.current?.close()}>Continuer</button>
      {onReview && statement.closing < 0 && <button className="button outline" onClick={() => {
        reviewRequested.current = true;
        dialog.current?.close();
      }}>Réviser mes dépenses</button>}
    </div>
  </dialog>;
}
