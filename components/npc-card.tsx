"use client";

import { useId, useRef, type ReactNode } from "react";

export function NpcCard({ name, portrait, label, subtitle, children, className }: {
  name: string;
  portrait: ReactNode;
  label?: string;
  subtitle?: string;
  children?: ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return <>
    <button type="button" className={className ? "npc-card-trigger " + className : "npc-card-trigger"}
      aria-label={"Ouvrir la fiche de " + name} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      {portrait}
      <span><strong>{label ?? name}</strong>{subtitle && <small>{subtitle}</small>}</span>
    </button>
    <dialog ref={dialog} className="npc-card-dialog" aria-labelledby={titleId} onClose={event => event.stopPropagation()}>
      <header className="game-panel-header">
        <h2 id={titleId}>Fiche de {name}</h2>
        <button type="button" className="button outline" autoFocus onClick={() => dialog.current?.close()}>Fermer</button>
      </header>
      <div className="game-panel-content">
        <div className="npc-card-identity">{portrait}{subtitle && <p>{subtitle}</p>}</div>
        {children}
      </div>
    </dialog>
  </>;
}
