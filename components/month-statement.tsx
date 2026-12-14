"use client";

import { useEffect, useRef } from "react";
import type { Statement } from "../lib/life-adult";
import { FitPages } from "./fit-pages";
import { euros } from "./use-local";

function signed(amount: number) {
  return (amount > 0 ? "+" : "") + euros.format(amount);
}

export function MonthStatement({ statement, open, onClose, onReview }: {
  statement: Statement; open: boolean; onClose: () => void; onReview?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
  }, [open, statement.month]);

  const income = statement.entries.filter(entry => entry.amount > 0);
  const expenses = statement.entries.filter(entry => entry.amount < 0);
  return <dialog ref={dialog} className="month-dialog month-statement" aria-labelledby="month-title" onClose={onClose}>
    <header className="month-title">
      <p className="eyebrow">Mois {statement.month} clôturé</p>
      <h2 id="month-title">{income.length ? "Tes revenus sont arrivés !" : "Aucun revenu ce mois-ci"}</h2>
      <p>Solde au début du mois · {euros.format(statement.opening)}</p>
    </header>
    {open && <FitPages key={statement.month} label="Pages du bilan mensuel">
      {statement.partner && <dl className="month-entries">
        <div><dt>Salaire ou pension du partenaire · pour information</dt><dd>{euros.format(statement.partner.income)}</dd></div>
        <div><dt>Effet de la vie à deux sur ton budget</dt><dd>{signed(statement.partner.contribution - statement.partner.extra)}</dd></div>
      </dl>}
      {[...income, ...expenses].map((entry, index) => <dl key={index} className="month-entries">
        <div data-credit={entry.amount > 0}><dt>{entry.label}</dt><dd>{signed(entry.amount)}</dd></div>
      </dl>)}
      {statement.notices?.map((message, index) => <p className="month-notice" key={index}>{message}</p>)}
    </FitPages>}
    <div className="month-closing" data-negative={statement.closing < 0}>
      <strong>{statement.closing < 0 ? "Solde à découvert" : "Solde de fin de mois"}</strong>
      <strong>{euros.format(statement.closing)}</strong>
    </div>
    <div className="actions month-continue">
      <button className="button primary" onClick={() => dialog.current?.close()}>Continuer</button>
      {onReview && statement.closing < 0 && <button className="button outline" onClick={onReview}>Réviser mes dépenses</button>}
    </div>
  </dialog>;
}
