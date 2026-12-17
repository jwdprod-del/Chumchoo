"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export function GamePanel({ title, children, onClose, paged, backdrop, footer, gamebook, className }: { title: string; children: ReactNode; onClose: () => void; paged?: boolean; backdrop?: ReactNode; footer?: ReactNode; gamebook?: boolean; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return <dialog ref={dialog} className={"game-panel" + (paged ? " game-panel-paged" : "") + (backdrop ? " game-panel-with-scene" : "") + (footer ? " game-panel-with-footer" : "") + (gamebook ? " game-panel-gamebook" : "") + (className ? " " + className : "")} aria-labelledby={titleId} onClose={event => { if (event.target === event.currentTarget) onClose(); }}>
    {backdrop && <div className="game-panel-scene" aria-hidden="true">{backdrop}</div>}
    <header className="game-panel-header">
      <h2 id={titleId}>{title}</h2>
      <button type="button" className="button outline" onClick={() => dialog.current?.close()}>Fermer</button>
    </header>
    <div className="game-panel-content">{children}</div>
    {footer && <footer className="game-panel-footer">{footer}</footer>}
  </dialog>;
}
