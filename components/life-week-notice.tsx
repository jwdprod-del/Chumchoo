"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function WeekNotice({ title, children, onClose, mandatory = false }: { title: string; children: ReactNode; onClose?: () => void; mandatory?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return <dialog ref={dialog} className="week-notice" aria-label={title} onClose={onClose} onCancel={mandatory ? event => event.preventDefault() : undefined}>
    <h2>{title}</h2>
    {children}
  </dialog>;
}
