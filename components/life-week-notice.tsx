"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function WeekNotice({ title, children, onClose, onOpen, mandatory = false }: { title: string; children: ReactNode; onClose?: () => void; onOpen?: () => void; mandatory?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const notified = useRef(false);
  useEffect(() => {
    if (!onOpen || notified.current) return;
    notified.current = true;
    onOpen();
  }, [onOpen]);
  return <dialog ref={dialog} className="week-notice" aria-label={title} onClose={onClose} onCancel={mandatory ? event => event.preventDefault() : undefined}>
    <h2>{title}</h2>
    {children}
  </dialog>;
}
