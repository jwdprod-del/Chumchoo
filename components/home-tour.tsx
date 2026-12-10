"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cookieChoiceEvent, hasCookieChoice } from "./cookies";
import { keys, useLocal } from "./use-local";

const steps = [
  { id: "tour-simulation", title: "Démarre ta simulation", text: "Prépare ta vie en solo. Commence par ta situation, puis construis ton budget à partir de tes revenus et dépenses." },
  { id: "tour-budget", title: "Calcule ton reste à vivre", text: "Ajoute le loyer, les courses et les autres dépenses du mois pour voir combien il te reste." },
  { id: "tour-life", title: "Joue une autre vie", text: "Incarne un personnage dès ses 18 ans. À chaque choix, une semaine passe et tes décisions changent son histoire." },
  { id: "tour-daily", title: "Organise ton quotidien", text: "Regroupe les courses, les factures et les tâches de la semaine dans une liste à cocher." },
  { id: "tour-guides", title: "Explore les guides", text: "Retrouve des repères concrets pour emménager, organiser tes dépenses et gérer ton premier budget." },
];

type TourPlacement = {
  target: { left: number; top: number; width: number; height: number };
  card: { left: number; top: number };
  arrow: number;
  side: "above" | "below";
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(min, max), Math.max(min, value));

export function HomeTour() {
  const { value: seen, ready, save } = useLocal(keys.homeTour, false);
  const [cookiesHandled, setCookiesHandled] = useState(false);
  const [stage, setStage] = useState<number | null>(null);
  const [placement, setPlacement] = useState<TourPlacement>();
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const step = stage === null ? undefined : steps[stage];

  useEffect(() => {
    const handleCookieChoice = () => setCookiesHandled(true);
    if (hasCookieChoice()) handleCookieChoice();
    window.addEventListener(cookieChoiceEvent, handleCookieChoice);
    return () => window.removeEventListener(cookieChoiceEvent, handleCookieChoice);
  }, []);

  useEffect(() => {
    if (ready && !seen && cookiesHandled) setStage(current => current ?? -1);
  }, [ready, seen, cookiesHandled]);

  useLayoutEffect(() => {
    if (stage === null) return;
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    heading.current?.focus({ preventScroll: true });
    if (!step) return;
    const target = document.getElementById(step.id);
    if (!target) return;
    target.scrollIntoView({ block: "center", behavior: "instant" });
    function update() {
      if (!target || !card.current) return;
      const bounds = target.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = card.current;
      const viewport = document.documentElement;
      const inset = 12;
      const gap = 16;
      const center = bounds.left + bounds.width / 2;
      const left = clamp(center - width / 2, inset, viewport.clientWidth - width - inset);
      const roomAbove = bounds.top - gap - inset;
      const roomBelow = viewport.clientHeight - bounds.bottom - gap - inset;
      const above = roomBelow < height && roomAbove > roomBelow;
      const idealTop = above ? bounds.top - gap - height : bounds.bottom + gap;
      setPlacement({
        target: { left: bounds.left - 4, top: bounds.top - 4, width: bounds.width + 8, height: bounds.height + 8 },
        card: { left, top: clamp(idealTop, inset, viewport.clientHeight - height - inset) },
        arrow: clamp(center - left, 20, width - 20),
        side: above ? "above" : "below",
      });
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(target);
    if (card.current) observer.observe(card.current);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [stage, step]);

  function exitTour() {
    save(true);
    dialog.current?.close();
    setStage(null);
    setPlacement(undefined);
    launcher.current?.focus({ preventScroll: true });
  }

  function startTour() {
    save(true);
    setStage(0);
  }

  return <>
    <button ref={launcher} type="button" className="text-button tour-launch" onClick={() => setStage(-1)}>Visite guidée</button>
    {stage !== null && <dialog ref={dialog} className={step ? "tour-overlay" : "tour-invitation"} aria-labelledby="tour-title" aria-describedby="tour-description"
      onCancel={event => {
        event.preventDefault();
        exitTour();
      }}>
      {step && placement && <div aria-hidden="true" className="tour-spotlight" style={placement.target}/>}
      <section ref={card} className={step ? "tour-card" : undefined} style={step ? placement?.card : undefined}>
        {step && placement && <span aria-hidden="true" className="tour-pointer" data-side={placement.side} style={{ left: placement.arrow }}/>}
        {step && <p className="tour-count">Étape {stage + 1} sur {steps.length}</p>}
        <h2 id="tour-title" ref={heading} tabIndex={-1}>{step?.title ?? "Bienvenue sur Chumchoo !"}</h2>
        <p id="tour-description">{step?.text ?? "Tu veux repérer les outils, le simulateur de vie et les guides ? Fais le tour de la page avec nous."}</p>
        <div className="actions">
          {step ? <>
            <button type="button" className="button primary" onClick={() => stage + 1 < steps.length ? setStage(stage + 1) : exitTour()}>
              {stage + 1 < steps.length ? "Suivant" : "Terminer"}
            </button>
            <button type="button" className="button outline" onClick={exitTour}>Quitter la visite</button>
          </> : <>
            <button type="button" className="button primary" onClick={startTour}>Commencer la visite</button>
            <button type="button" className="button outline" onClick={exitTour}>Plus tard</button>
          </>}
        </div>
      </section>
    </dialog>}
  </>;
}
