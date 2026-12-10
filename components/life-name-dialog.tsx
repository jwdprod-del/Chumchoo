"use client";

import { useEffect, useRef, useState } from "react";
import { checkLifeName, nameLimit } from "../lib/life-custom-name";

export function LifeNameDialog({ title, label, initial = "", onSave, onCancel }: {
  title: string; label: string; initial?: string; onSave: (name: string) => void; onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initial);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return <dialog ref={dialog} aria-labelledby="life-name-title" onCancel={event => {
    event.preventDefault();
    dialog.current?.close();
    onCancel();
  }}>
    <h2 id="life-name-title">{title}</h2>
    <form noValidate onSubmit={event => {
      event.preventDefault();
      const result = checkLifeName(name);
      if (result.name === undefined) {
        setError(result.error);
        input.current?.focus();
        return;
      }
      dialog.current?.close();
      onSave(result.name);
    }}>
      <label>{label}
        <input ref={input} autoFocus autoComplete="off" autoCapitalize="words" required
          maxLength={nameLimit * 2} value={name} aria-invalid={Boolean(error)}
          aria-describedby={error ? "life-name-error" : undefined}
          onChange={event => {
            setName(event.target.value);
            setError("");
          }}/>
      </label>
      {error && <p id="life-name-error" role="alert" className="life-name-error">{error}</p>}
      <div className="actions life-name-actions">
        <button className="button primary" type="submit">Enregistrer</button>
        <button className="button outline" type="button" onClick={() => {
          dialog.current?.close();
          onCancel();
        }}>Annuler</button>
      </div>
    </form>
  </dialog>;
}
