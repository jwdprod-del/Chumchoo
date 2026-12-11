"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export function GamePanel({ title, children, onClose, paged }: { title: string; children: ReactNode; onClose: () => void; paged?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return <dialog ref={dialog} className={paged ? "game-panel game-panel-paged" : "game-panel"} aria-labelledby={titleId} onClose={onClose}>
    <header className="game-panel-header">
      <h2 id={titleId}>{title}</h2>
      <button type="button" className="button outline" onClick={() => dialog.current?.close()}>Fermer</button>
    </header>
    <div className="game-panel-content">{children}</div>
  </dialog>;
}
