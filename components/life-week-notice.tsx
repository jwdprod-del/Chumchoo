"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function WeekNotice({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return <dialog ref={dialog} className="week-notice" aria-label={title} onClose={onClose}>
    <h2>{title}</h2>
    {children}
  </dialog>;
}
