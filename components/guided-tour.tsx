"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";

export type TourStep = { target?: string; title: string; text: string };

type TourPlacement = {
  step: TourStep;
  target: { left: number; top: number; width: number; height: number };
  card: { left: number; top: number };
  arrow: number;
  side: "above" | "below";
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(min, max), Math.max(min, value));

export function GuidedTour({ steps, index, invitation, skip, onNext, onExit }: {
  steps: TourStep[]; index: number; invitation?: TourStep; skip: string; onNext: () => void; onExit: () => void;
}) {
  const step = steps[index] ?? invitation ?? steps[0];
  const [placement, setPlacement] = useState<TourPlacement>();
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const spotlight = placement?.step === step ? placement : undefined;
  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    heading.current?.focus({ preventScroll: true });
    const target = step.target && document.querySelector(step.target);
    if (!target) return;
    target.scrollIntoView({ block: "center", behavior: "instant" });
    function update() {
      if (!target || !card.current) return;
      const bounds = target.getBoundingClientRect();
      const { offsetHeight: height } = card.current;
      const viewport = document.documentElement;
      const inset = 12;
      const width = Math.min(390, viewport.clientWidth - 2 * inset);
      const gap = 16;
      const center = bounds.left + bounds.width / 2;
      const left = clamp(center - width / 2, inset, viewport.clientWidth - width - inset);
      const roomAbove = bounds.top - gap - inset;
      const roomBelow = window.innerHeight - bounds.bottom - gap - inset;
      const above = roomBelow < height && roomAbove > roomBelow;
      const idealTop = above ? bounds.top - gap - height : bounds.bottom + gap;
      setPlacement({
        step,
        target: { left: bounds.left - 4, top: bounds.top - 4, width: bounds.width + 8, height: bounds.height + 8 },
        card: { left, top: clamp(idealTop, inset, window.innerHeight - height - inset) },
        arrow: clamp(center - left, 20, width - 20),
        side: above ? "above" : "below",
      });
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(target);
    if (card.current) observer.observe(card.current);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { capture: true, passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step]);

  return <dialog ref={dialog} className={spotlight ? "tour-overlay" : "tour-invitation"} aria-labelledby={id} aria-describedby={id + "-body"}
    onCancel={event => {
      event.preventDefault();
      onExit();
    }}>
    {spotlight && <div aria-hidden="true" className="tour-spotlight" style={spotlight.target}/>}
    <section ref={card} className={step.target ? "tour-card" : undefined} style={spotlight?.card}>
      {spotlight && <span aria-hidden="true" className="tour-pointer" data-side={spotlight.side} style={{ left: spotlight.arrow }}/>}
      {index >= 0 && <p className="tour-count">Étape {index + 1} sur {steps.length}</p>}
      <h2 id={id} ref={heading} tabIndex={-1}>{step.title}</h2>
      <p id={id + "-body"}>{step.text}</p>
      <div className="actions">
        <button type="button" className="button primary" onClick={onNext}>{index < 0 ? "Commencer la visite" : index + 1 < steps.length ? "Suivant" : "Terminer"}</button>
        <button type="button" className="button outline" onClick={onExit}>{skip}</button>
      </div>
    </section>
  </dialog>;
}
