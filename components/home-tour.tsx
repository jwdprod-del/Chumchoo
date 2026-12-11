"use client";

import { useEffect, useRef, useState } from "react";
import { cookieChoiceEvent, hasCookieChoice } from "./cookies";
import { GuidedTour } from "./guided-tour";
import { keys, useLocal } from "./use-local";

const steps = [
  { target: "#tour-simulation", title: "Démarre ta simulation", text: "Prépare ta vie en solo. Commence par ta situation, puis construis ton budget à partir de tes revenus et dépenses." },
  { target: "#tour-budget", title: "Calcule ton reste à vivre", text: "Ajoute le loyer, les courses et les autres dépenses du mois pour voir combien il te reste." },
  { target: "#tour-life", title: "Joue une autre vie", text: "Incarne un personnage dès ses 18 ans. À chaque choix, une semaine passe et tes décisions changent son histoire." },
  { target: "#tour-daily", title: "Organise ton quotidien", text: "Regroupe les courses, les factures et les tâches de la semaine dans une liste à cocher." },
  { target: "#tour-guides", title: "Explore les guides", text: "Retrouve des repères concrets pour emménager, organiser tes dépenses et gérer ton premier budget." },
];

export function HomeTour() {
  const { value: seen, ready, save } = useLocal(keys.homeTour, false);
  const [cookiesHandled, setCookiesHandled] = useState(false);
  const [stage, setStage] = useState<number | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleCookieChoice = () => setCookiesHandled(true);
    if (hasCookieChoice()) handleCookieChoice();
    window.addEventListener(cookieChoiceEvent, handleCookieChoice);
    return () => window.removeEventListener(cookieChoiceEvent, handleCookieChoice);
  }, []);

  useEffect(() => {
    if (ready && !seen && cookiesHandled) setStage(current => current ?? -1);
  }, [ready, seen, cookiesHandled]);

  function exitTour() {
    save(true);
    setStage(null);
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
  }

  return <>
    <button ref={launcher} type="button" className="text-button tour-launch" onClick={() => setStage(-1)}>Visite guidée</button>
    {stage !== null && <GuidedTour steps={steps} index={stage} skip={stage < 0 ? "Plus tard" : "Quitter la visite"}
      invitation={{ title: "Bienvenue sur Chumchoo !", text: "Tu veux repérer les outils, le simulateur de vie et les guides ? Fais le tour de la page avec nous." }}
      onNext={() => {
        if (stage + 1 < steps.length) setStage(stage + 1);
        else exitTour();
      }} onExit={exitTour}/>}
  </>;
}
