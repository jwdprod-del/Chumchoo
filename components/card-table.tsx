"use client";

import { useEffect, useRef, useState } from "react";
import type { Life } from "../lib/life-game";
import type { OutingContact } from "../lib/life-planned-outing";
import { playerProfileName, type LinkedPlayer } from "../lib/player-relationships";
import { playerDatabase } from "./player-session";
import { LifePortrait } from "./life-portrait";
import { GamePanel } from "./game-panel";
import { cardName, PixelCard, suits } from "./table-card";
import { act, advanceBots, games, playerView, start, suit, type Game, type Level, type Move } from "../supabase/functions/card-table/engine";
import type { CardIdentity, RemoteTable } from "../supabase/functions/card-table/wire";

type Guest = { id: OutingContact; name: string; age?: number };
import type { SavedCardRound } from "../lib/life-card-round";
const housePlayers: CardIdentity[] = [{ name: "Camille", seed: 32811 }, { name: "Noé", seed: 61827 }, { name: "Samira", seed: 7228 }];
const rules = {
  war: ["52 cartes, sans joker. Pose la première carte de ta pioche face cachée. Le jeu révèle les deux cartes et attribue le pli automatiquement. L’as est la carte la plus forte. À égalité, jusqu’à trois cartes sont posées face cachée avant de départager le pli. Quand ta pioche s’épuise, tes plis gagnés deviennent ta nouvelle pioche. À la limite de la table, le plus gros paquet gagne.", "https://www.pagat.com/war/war.html"],
  rummy: ["54 cartes, dont deux jokers. Pioche puis pose, si tu veux, une suite de même couleur ou un groupe de même rang. Tu peux aussi compléter une combinaison sur le tapis. Un joker remplace une carte, avec au moins deux cartes ordinaires par combinaison. Termine en défaussant une carte. La première personne à vider sa main gagne.", "https://www.pagat.com/rummy/rummy.html"],
  belote: ["32 cartes, quatre places et deux équipes. Au premier tour, tu peux prendre à la couleur de la retourne. Au second, choisis une autre couleur. Suis la couleur demandée, coupe si les règles du pli l’exigent et monte à l’atout quand c’est possible. Cette table se joue en une donne, avec le dix de der et la belote-rebelote.", "https://www.ffbelote.org/regles-officielle-belote/"],
  poker: ["52 cartes, sans joker. Tu reçois cinq cartes et peux en échanger jusqu’à trois en un seul tour. La meilleure main gagne selon le classement classique, de la carte haute à la quinte flush. Une stricte égalité partage la donne. Ici, une seule donne avec mise fixe facultative.", "https://www.pagat.com/poker/variants/5draw.html"],
  echoes: ["Jeu original Chumchoo, 54 cartes. Pose une carte de la même couleur ou dont le rang est voisin de celui de la dernière carte. L’as est en haut de l’échelle. Un joker peut être joué à tout moment. Après un joker, la carte suivante est libre. Si tu es bloqué, pioche et passe ton tour. Vide ta main pour gagner.", ""],
} as const;
const gameList = Object.keys(games) as Game[];

function humanRemote(other: LinkedPlayer) {
  return other.profile ? playerProfileName(other.profile) : "Contact " + other.id.slice(0, 4).toUpperCase();
}

export function CardTables({ life, guests, preferred, contacts, player, onClose, saved, onRound }: {
  life: Life; guests: Guest[]; preferred?: OutingContact; contacts: LinkedPlayer[]; player?: string;
  onClose: () => void; saved?: SavedCardRound; onRound: (round?: SavedCardRound, amount?: number) => boolean;
}) {
  const [game, setGame] = useState<Game>(saved?.state.game ?? "war");
  const [foe, setFoe] = useState(preferred === undefined ? "" : String(preferred));
  const [mode, setMode] = useState<"local" | "remote">("local");
  const [contact, setContact] = useState("");
  const [level, setLevel] = useState<Level>("normal");
  const [stake, setStake] = useState(0);
  const [local, setLocal] = useState<SavedCardRound | undefined>(saved);
  const [remote, setRemote] = useState<RemoteTable>();
  const [invites, setInvites] = useState<RemoteTable[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [showRules, setShowRules] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [revealedWar, setRevealedWar] = useState("");
  const lock = useRef(false);
  const hero = { name: life.name, seed: life.seed, avatar: life.avatar };
  const id = remote?.id;

  async function invoke<T>(body: object): Promise<T | undefined> {
    const { data, error } = await playerDatabase().functions.invoke("card-table", { body });
    return error ? undefined : data as T;
  }

  useEffect(() => {
    if (!player) return;
    let active = true;
    async function update() {
      if (id) {
        const response = await invoke<{ table: RemoteTable }>({ action: "view", id });
        if (active && response) setRemote(current => current?.id === id && current.revision > response.table.revision ? current : response.table);
      } else {
        const response = await invoke<{ tables: RemoteTable[] }>({ action: "list" });
        if (active && response) setInvites(response.tables);
      }
    }
    void update();
    const timer = window.setInterval(() => { if (!document.hidden) void update(); }, 2800);
    window.addEventListener("focus", update);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, [player, id]);

  const view = remote?.view ?? (local && playerView(local.state, 0));
  const seat = remote?.seat ?? 0;
  const chosenGame = remote?.game ?? local?.state.game ?? game;
  const warReveal = view?.game === "war" && view.played.length === 2 ? (id ?? "local") + ":" + view.steps + ":" + view.played.map(play => play.card).join(",") : "";
  const turningWar = Boolean(warReveal && warReveal !== revealedWar);
  useEffect(() => {
    if (!warReveal) { setRevealedWar(""); return; }
    const timer = window.setTimeout(() => setRevealedWar(warReveal), 650);
    return () => window.clearTimeout(timer);
  }, [warReveal]);
  const knownGuest = guests.find(guest => String(guest.id) === foe);
  const currentGameWon = view?.winner?.includes(seat);
  const identities = remote ? [remote.identities[0], remote.identities[1], housePlayers[1], housePlayers[2]]
    : [hero, local?.foe, housePlayers[1], housePlayers[2]];
  const opponents = view?.counts.map((count, index) => ({ count, index })).filter(item => item.index !== seat) ?? [];
  const playerName = (index: number) => index === seat ? life.name : identities[index]?.name ?? "L’adversaire";

  async function send(action: string, table: RemoteTable | undefined, extra: object = {}) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true); setMessage("");
    try {
      const result = await invoke<{ table: RemoteTable }>({ action, id: table?.id, revision: table?.revision, ...extra });
      if (!result) { setMessage("Action indisponible. Vérifie la connexion ou attends le prochain tour."); return; }
      setRemote(result.table); setSelected([]); setShowRules(false);
    } finally { lock.current = false; setBusy(false); }
  }

  function begin() {
    if (mode === "remote") { if (contact) void send("invite", undefined, { other: contact, game, identity: hero }); return; }
    const randomGuest = knownGuest ?? (!stake && guests.length ? guests[Math.floor(Math.random() * guests.length)] : undefined);
    const rival = randomGuest
      ? { name: randomGuest.name, seed: typeof randomGuest.id === "number" ? randomGuest.id >>> 0 : [...randomGuest.name].reduce((seed, letter) => Math.imul(seed, 31) + letter.charCodeAt(0), 11) >>> 0 }
      : housePlayers[Math.floor(Math.random() * housePlayers.length)];
    const wager = randomGuest?.age !== undefined && randomGuest.age < 18 ? 0 : stake;
    const round = { state: start(game), foe: rival, level, stake: wager };
    if (!onRound(round, -wager)) { setMessage("Ton solde ne permet pas cette mise."); return; }
    setMessage(""); setSelected([]); setLocal(round);
  }

  function move(action: Move) {
    if (turningWar) return;
    if (remote) { void send("move", remote, { move: action }); return; }
    if (!local || lock.current) return;
    const played = act(local.state, 0, action);
    if (!played) { setMessage("Ce coup n’est pas possible avec cette sélection."); return; }
    const state = advanceBots(played, [0], local.level);
    const payout = state.winner?.includes(0) ? (state.winner.includes(1) ? local.stake : local.stake * 2) : 0;
    const round = { ...local, state };
    if (!onRound(round, payout)) return;
    setLocal(round); setSelected([]); setMessage("");
  }

  return <GamePanel title="Club de cartes" onClose={onClose} className="card-table-window">
    <div className="card-club">
      <header className="table-menu"><strong>{games[chosenGame]}</strong><button type="button" onClick={() => setShowRules(!showRules)} aria-expanded={showRules}>Règles</button></header>
      {showRules && <aside className="table-rules">
        <p>{rules[chosenGame][0]}</p>{local && local.stake > 0 && <p>Mise engagée · {local.stake} € virtuels. Le gagnant remporte le pot. En cas d’égalité, la mise est rendue.</p>}{rules[chosenGame][1] && <a href={rules[chosenGame][1]} target="_blank" rel="noreferrer">Lire les règles de référence</a>}
      </aside>}
      {remote && !view && <div className="card-lobby">
        {remote.status === "pending" ? <><p>Invitation à la table de {remote.identities[0]?.name}.</p>
          {remote.seat === 1 ? <button type="button" disabled={busy} onClick={() => void send("accept", remote, { identity: hero })}>Accepter l’invitation</button> : <p>En attente de ton contact.</p>}
          <button type="button" disabled={busy} onClick={() => void send("leave", remote)}>{remote.seat === 1 ? "Refuser" : "Annuler l’invitation"}</button></>
          : <p>{remote.status === "closed" ? "Cette table est fermée." : "Chargement de la table…"}</p>}
        <button type="button" onClick={() => setRemote(undefined)}>Revenir aux tables</button>
      </div>}
      {!remote && !local && <div className="card-lobby">
        <div className="table-games" aria-label="Choisir un jeu">{gameList.map(kind => <button key={kind} type="button" aria-pressed={kind === game}
          onClick={() => setGame(kind)}>{games[kind]}</button>)}</div>
        <label>Adversaire<select value={mode} onChange={event => setMode(event.target.value === "remote" ? "remote" : "local")}>
          <option value="local">Un personnage du jeu</option>{player && <option value="remote">Un compte associé</option>}
        </select></label>
        {mode === "local" ? <>
          <label>Personnage<select value={foe} onChange={event => { setFoe(event.target.value); setStake(0); }}>
            <option value="">Adversaire au hasard</option>{guests.map(item => <option value={String(item.id)} key={item.id}>{item.name}</option>)}
          </select></label>
          <label>Niveau du PNJ<select value={level} onChange={event => setLevel(event.target.value as Level)}>
            <option value="easy">Débutant</option><option value="normal">Intermédiaire</option><option value="hard">Expérimenté</option>
          </select></label>
          <label>Mise en argent du jeu<select value={stake} disabled={knownGuest?.age !== undefined && knownGuest.age < 18}
            onChange={event => setStake(Number(event.target.value))}>{[0, 5, 10, 25, 50].map(amount =>
              <option key={amount} value={amount} disabled={amount > life.cash && amount > 0}>{amount ? amount + " € virtuels" : "Sans mise"}</option>)}</select></label>
        </> : <>
          <label>Contact<select value={contact} onChange={event => setContact(event.target.value)}>
            <option value="">Choisir un proche</option>{contacts.map(item => <option key={item.id} value={item.id}>{humanRemote(item)}</option>)}
          </select></label><p>Les tables entre comptes associés se jouent sans mise.</p>
        </>}
        <button type="button" disabled={busy || mode === "remote" && !contact} onClick={begin}>{mode === "remote" ? "Inviter à jouer" : "Distribuer les cartes"}</button>
        {invites.length > 0 && <section><h3>Invitations et parties en ligne</h3>{invites.map(table =>
          <button type="button" key={table.id} onClick={() => { setRemote(table); setSelected([]); setMessage(""); }}>{games[table.game]}{table.status === "done" ? " · Partie terminée" : ""} · {table.identities[1 - table.seat]?.name ?? (table.seat === 1 ? table.identities[0]?.name : "En attente")}</button>)}</section>}
      </div>}
      {view && <div className="card-felt">
        <div className="table-opponents">{opponents.map(({ index, count }) => {
          const identity = identities[index] ?? housePlayers[index % housePlayers.length];
          return <div key={index} className="table-person" data-turn={view.turn === index}>
            <LifePortrait seed={identity.seed} avatar={identity.avatar}/><strong>{identity.name}</strong>
            <small>{view.game === "war" ? "Pioche · " + count + " · Défausse · " + (view.warDiscards?.[index] ?? 0)
              : (view.game === "belote" ? (index % 2 === seat % 2 ? "Coéquipier · " : "Adversaire · ") : "") + count + " carte(s)"}</small>
            <div className="table-hidden">{view.revealed?.[index] ? view.revealed[index].map(card => <PixelCard key={card} id={card}/>)
              : Array.from({ length: Math.min(count, 5) }, (_, index) => <PixelCard key={index} back={chosenGame === "echoes" ? "echoes" : "classic"}/>)}</div>
          </div>;
        })}</div>
        {view.game === "war" ? <section className="war-board" aria-label="Pli de bataille">
          <div className="table-center war-center">{[seat, 1 - seat].map(index => {
            const played = view.played.find(pick => pick.seat === index);
            const down = turningWar || view.warDown?.includes(index);
            return <div className="war-slot" key={index}>
              <small>{playerName(index)}</small>
              {down ? <PixelCard/> : played ? <PixelCard id={played.card}/> : <span className="war-empty-card" aria-hidden="true"/>}
            </div>;
          })}</div>
          <p role="status" className="war-result">
            {turningWar ? "Cartes posées face cachée…"
              : view.warRound?.winner != null ? (view.warRound.winner === seat ? "Tu remportes le pli." : playerName(view.warRound.winner) + " remporte le pli.")
              : view.warRound?.faceDown ? "Bataille ! " + view.warRound.faceDown + " carte(s) cachée(s) de chaque côté."
              : view.phase === "war" ? "Bataille ! Pose une nouvelle carte pour départager le pli."
              : view.warRound && view.winner ? "Dernier pli à égalité."
              : view.warDown?.length ? "Une carte est posée face cachée." : "Pose ta première carte."}
          </p>
          {!turningWar && Boolean(view.warRound?.recycled.length) &&
            <p className="war-turnover">{view.warRound?.recycled.map(index => index === seat ? "Tu reprends ta défausse" : playerName(index) + " reprend sa défausse").join(" · ")}.</p>}
        </section> : <div className="table-center">
          {view.turned !== undefined && <div><small>Retourne</small><PixelCard id={view.turned}/></div>}
          {view.top !== undefined && <div><small>Défausse</small><PixelCard id={view.top}/></div>}
          {(view.table.length ? view.table : view.played).map(({ card, seat: owner }) => <div key={card}><small>{identities[owner]?.name ?? "Table"}</small><PixelCard id={card}/></div>)}
          {(chosenGame === "rummy" || chosenGame === "echoes") && <div><small>Pioche · {view.stockCount}</small><PixelCard back={chosenGame === "echoes" ? "echoes" : "classic"}/></div>}
          {view.trump !== undefined && <p>Atout · {suits[view.trump].label} · {view.scores[0] + view.scores[2]} à {view.scores[1] + view.scores[3]}</p>}
        </div>}
        {view.melds.length > 0 && <div className="table-melds">{view.melds.map((group, index) =>
          <button type="button" key={group[0]} disabled={busy || view.turn !== seat || view.phase !== "play" || selected.length !== 1}
            onClick={() => move({ kind: "add", value: index, cards: selected })}>Compléter la combinaison {group.map(cardName).join(", ")}</button>)}</div>}
        <div className="table-person table-hero"><LifePortrait seed={hero.seed} avatar={hero.avatar}/><strong>{hero.name}</strong>
          <small>{view.game === "war" ? "Ta pioche · " + view.counts[seat] + " · Ta défausse · " + (view.warDiscards?.[seat] ?? 0) : "Ta main"}</small></div>
        <div className="table-hand">{view.hand.map(card => <PixelCard key={card} id={card} selected={selected.includes(card)}
          onPick={view.winner || view.turn !== seat || busy ? undefined : () => {
            if (chosenGame === "belote" && view.phase === "play" || chosenGame === "echoes") move({ kind: "play", cards: [card] });
            else setSelected(current => current.includes(card) ? current.filter(item => item !== card) : [...current, card]);
          }}/>)}</div>
        {turningWar ? null : view.winner ? <div className="table-controls">
          <strong role="status">{view.winner.includes(0) && view.winner.includes(1) ? (view.game === "belote" ? "Égalité ou donne sans preneur." : "Partie nulle.") : currentGameWon ? "Tu as gagné !" : "Table perdue."}</strong>
          <button type="button" onClick={() => { setRemote(undefined); setLocal(undefined); onRound(undefined); setSelected([]); }}>Retour aux tables</button>
        </div> : view.turn === seat ? <div className="table-controls">
          {chosenGame === "war" && <button type="button" disabled={busy} onClick={() => move({ kind: "flip" })}>{view.phase === "war" ? "Poser la carte de départage" : "Poser une carte face cachée"}</button>}
          {chosenGame === "poker" && <button type="button" disabled={busy || selected.length > 3} onClick={() => move({ kind: "exchange", cards: selected })}>
            {selected.length ? "Échanger les cartes sélectionnées" : "Garder ma main"}</button>}
          {chosenGame === "echoes" && <button type="button" disabled={busy} onClick={() => move({ kind: "draw" })}>Piocher et passer</button>}
          {chosenGame === "rummy" && (view.phase === "draw" ? <>
            <button type="button" disabled={busy} onClick={() => move({ kind: "draw", value: 0 })}>Piocher</button>
            <button type="button" disabled={busy || view.top === undefined} onClick={() => move({ kind: "draw", value: 1 })}>Prendre la défausse</button>
          </> : <>
            <button type="button" disabled={busy || selected.length < 3} onClick={() => move({ kind: "meld", cards: selected })}>Poser la combinaison</button>
            <button type="button" disabled={busy || selected.length !== 1} onClick={() => move({ kind: "discard", cards: selected })}>Défausser</button>
          </>)}
          {chosenGame === "belote" && view.phase.startsWith("bid") && <>
            {suits.map((color, index) => (view.phase === "bid1") === (index === suit(view.turned!)) &&
              <button type="button" key={color.label} disabled={busy} onClick={() => move({ kind: "bid", value: index })}>Prendre · {color.label}</button>)}
            <button type="button" disabled={busy} onClick={() => move({ kind: "pass" })}>Passer</button>
          </>}
          {chosenGame === "belote" && view.phase === "play" && <p>Choisis une carte de ta main.</p>}
        </div> : <p className="table-wait" role="status">Au tour de {identities[view.turn]?.name ?? "l’adversaire"}.</p>}
        {remote?.status === "active" && <button className="table-leave" type="button" disabled={busy} onClick={() => void send("leave", remote)}>Abandonner la partie en ligne</button>}
        {local && !view.winner && <button className="table-leave" type="button" onClick={() => {
          setLocal(undefined); onRound(undefined); setSelected([]); setMessage(local.stake ? "Partie abandonnée. La mise est perdue." : "");
        }}>Abandonner cette donne</button>}
      </div>}
      {message && <p className="table-message" role="status">{message}</p>}
    </div>
  </GamePanel>;
}
