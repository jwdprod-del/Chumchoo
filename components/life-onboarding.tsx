"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { lifeBackstory } from "../lib/life-backstory";
import type { Life } from "../lib/life-game";
import { disciplines, rankedSkills } from "../lib/life-training";
import { starterMotel } from "../lib/life-housing";
import { GamePanel } from "./game-panel";
import { GuidedTour } from "./guided-tour";
import { euros } from "./use-local";

const steps = [
  { target: "#turn-heading", title: "Ta décision de la semaine", text: "Tu incarnes un personnage dès ses 18 ans. Lis la situation, puis choisis une réponse. Chaque choix fait avancer d’une semaine et peut changer le budget, les relations et la suite de l’histoire." },
  { target: "#game-tour-needs", title: "Âge et besoins", text: "La frise indique où en est ton personnage dans sa vie. Touche Santé, Sommeil ou Énergie pour préparer un repas ou te reposer avant la prochaine décision." },
  { target: "#game-tour-profile", title: "Profil", text: "Retrouve ta famille, tes amis, ton couple, ton logement et tes biens. C’est aussi ici que tu peux relire tes courriers, tes e-mails et les conversations de quartier. Depuis cette icône, tu peux aussi ouvrir Audio du jeu pour couper la musique ou les effets." },
  { target: "#game-tour-budget", title: "Budget", text: "Suis ton solde, ton loyer, tes crédits et tes revenus. Toutes les quatre semaines, le bilan du mois récapitule la paie et les charges. Tu peux aussi revoir tes dépenses." },
  { target: "#game-tour-tools", title: "Outils", text: "Change de métier, prépare une formation, entraîne-toi, consulte les annonces ou passe un permis. Après une adoption, le bouton Animal apparaît dans la barre du bas." },
  { target: "#game-tour-journal", title: "Journal", text: "Relis tes décisions et leurs conséquences, même si une aventure a changé le cours de ta partie." },
  { target: "#game-tour-karma", title: "Karma", text: "Cette pastille donne accès au karma et aux conséquences de tes actes. Tu y retrouveras aussi ton casier si ton personnage en a un." },
  { target: "#game-tour-quit", title: "Quitter", text: "Ce bouton te ramène à l’accueil. Les décisions déjà enregistrées restent dans ce navigateur et tu peux reprendre ta partie en revenant ici." },
];

export function LifeStartTutorial({ onClose, onContinue }: { onClose: () => void; onContinue: () => void }) {
  return <GamePanel title="Avant de commencer ta nouvelle vie" onClose={onClose}>
    <ul className="life-start-tutorial">
      <li><strong>Une décision, une semaine.</strong> Tes choix font évoluer ton personnage, son travail, sa santé et ses relations à partir de 18 ans.</li>
      <li><strong>Construis ton quotidien.</strong> Le budget suit ta paie et tes charges. Dans les outils, tu peux chercher un logement, te former ou changer de métier.</li>
      <li><strong>Retrouve tes proches et tes affaires dans ton profil.</strong> Clique sur les portraits pour voir les actions disponibles. Avec un compte, tu peux reprendre l’une de tes dix sauvegardes.</li>
    </ul>
    <button className="button primary" type="button" onClick={onContinue}>Choisir mon personnage</button>
  </GamePanel>;
}

export function LifeTour({ index, onNext, onExit }: { index: number; onNext: (next: number) => void; onExit: () => void }) {
  return <GuidedTour steps={steps} index={index} skip="Passer le tuto"
    onNext={() => index + 1 < steps.length ? onNext(index + 1) : onExit()} onExit={onExit}/>;
}

export function MotelImage({ wide = false }: { wide?: boolean }) {
  return <Image className={wide ? "life-motel-scene" : "life-motel-thumb"} unoptimized src="/images/pixel/chumchoo-motel.webp"
    alt="Illustration pixel art du studio du motel, avec un coin cuisine et un carton de déménagement" width={wide ? 900 : 100} height={wide ? 550 : 76}/>;
}

export function LifeArrival({ life, onClose }: { life: Life; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const strengths = life.startingSkills && rankedSkills(life.startingSkills);
  return <dialog ref={dialog} className="life-arrival" aria-labelledby="life-arrival-title" onClose={onClose}>
    <MotelImage wide/>
    <h2 id="life-arrival-title">Les premières clés de {life.name}</h2>
    {lifeBackstory(life).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    {strengths && strengths.length > 0 && <p><strong>Tes compétences de départ</strong> · {strengths.map(({ discipline, points }) =>
      disciplines[discipline].label + " " + points).join(" · ")}</p>}
    <p>Le motel des Platanes loue quelques studios au mois. On te remet les clés d’un {starterMotel.area} m² avec un coin cuisine, une salle d’eau et un loyer de <strong>{euros.format(life.rent)} par mois</strong>.</p>
    <p>Tu as tes cartons, mais aucun meuble. Avant ta première semaine, il faut décider comment trouver un lit, une table et de quoi cuisiner.</p>
    <button className="button primary" type="button" onClick={() => dialog.current?.close()}>Prendre les clés</button>
  </dialog>;
}
