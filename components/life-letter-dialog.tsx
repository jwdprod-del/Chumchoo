"use client";

import { useState } from "react";
import { checkLetter, letterLimit } from "../lib/life-contact-letters";
import { WeekNotice } from "./life-week-notice";

export function LifeLetterDialog({ recipient, onClose, onSend }: {
  recipient: string; onClose: () => void; onSend: (text: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string>();
  return <WeekNotice title={"Écrire à " + recipient} onClose={onClose}>
    <form onSubmit={event => {
      event.preventDefault();
      const result = checkLetter(draft);
      if (result.text) onSend(result.text);
      else setError(result.error);
    }}>
      <label htmlFor="life-letter-draft">Ta lettre</label>
      <textarea className="life-letter-draft" id="life-letter-draft" rows={6} maxLength={letterLimit} value={draft}
        onChange={event => { setDraft(event.target.value); setError(undefined); }}/>
      <small>{draft.length}/{letterLimit} caractères</small>
      {error && <p className="life-name-error" role="alert">{error}</p>}
      <div className="actions">
        <button type="submit" className="button primary">Envoyer la lettre</button>
        <button type="button" className="button outline" onClick={onClose}>Revenir aux choix</button>
      </div>
    </form>
  </WeekNotice>;
}
