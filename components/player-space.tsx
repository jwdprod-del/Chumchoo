"use client";

import Link from "next/link";
import { PlayerConnections } from "./player-connections";
import { PlayerSaveSlots } from "./player-save-slots";
import { usePlayerSession } from "./player-session";

const destinations = [
  ["Mon profil", "/profil"], ["Ma progression", "/progression"], ["Budget", "/budget"],
  ["Mini-jeux", "/scenarios"], ["Mon coach", "/coach"], ["Quiz", "/quiz"], ["Communauté", "/communaute"],
];

export function PlayerSpace() {
  const session = usePlayerSession();
  return <div className="player-space">
    <section className="player-space-hero" aria-labelledby="player-space-heading">
      <div className="player-space-hero-content">
        <h2 id="player-space-heading">Mes parties</h2>
        <p>Crée ton personnage ou retrouve une vie déjà commencée.</p>
        <Link className="button primary" href="/jeu-de-vie">Ouvrir le jeu</Link>
      </div>
    </section>
    <div id="sauvegardes">
      {session?.player ? <PlayerSaveSlots key={session.player} player={session.player}/>
        : session && <section className="card"><h2>Sauvegardes</h2><p>Connecte-toi pour enregistrer jusqu’à dix parties et les retrouver sur un autre appareil.</p></section>}
    </div>
    <div className="grid player-space-tools">
      <PlayerConnections/>
      <section className="card"><h2>Ma simulation</h2>
        <ul className="space-links">{destinations.map(([title, path]) => <li key={path}><Link href={path}>{title}</Link></li>)}</ul>
      </section>
    </div>
  </div>;
}
