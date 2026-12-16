"use client";

import { useState } from "react";
import { everydayAvatarCount, playerAvatarCount, playerAvatarLabel } from "../lib/life-avatar";
import { checkPlayerFirstName } from "../lib/life-custom-name";
import { genderLabels, heroPronoun, type Gender } from "../lib/life-identity";
import type { PlayerCharacter } from "../lib/life-game";
import { GamePanel } from "./game-panel";
import { LifePortrait } from "./life-portrait";

export function CharacterCreator({ onStart, onClose, pending }: {
  onStart: (character?: PlayerCharacter) => void; onClose: () => void; pending: boolean;
}) {
  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [avatar, setAvatar] = useState<number>();
  const [costumes, setCostumes] = useState(true);
  const [error, setError] = useState("");
  const first = costumes ? everydayAvatarCount : 0;
  const last = costumes ? playerAvatarCount : everydayAvatarCount;

  return <GamePanel title="Créer ton personnage" onClose={onClose}>
    <p>Laisse le hasard te surprendre, ou choisis le prénom et le portrait de ta prochaine vie.</p>
    <button type="button" className="button outline" disabled={pending} onClick={() => onStart()}>Tout tirer au hasard</button>
    <form className="character-creator" onSubmit={event => {
      event.preventDefault();
      const result = name.trim() ? checkPlayerFirstName(name) : undefined;
      if (result?.error) { setError(result.error); return; }
      onStart({ name: result?.name ?? "", avatar, gender: gender || undefined });
    }}>
      <label>Prénom du personnage
        <input autoComplete="off" autoCapitalize="words" maxLength={48} value={name}
          aria-invalid={Boolean(error)} onChange={event => { setName(event.target.value); setError(""); }}
          placeholder="Laisse vide pour tirer un prénom"/>
      </label>
      <p className="hint">De 2 à 24 lettres. Les accents sont acceptés.</p>
      {error && <p role="alert" className="player-password-error">{error}</p>}
      <label>Genre du personnage
        <select value={gender} onChange={event => setGender(event.target.value as Gender | "")}>
          <option value="">Au hasard</option>
          {(Object.keys(genderLabels) as Gender[]).map(id => <option key={id} value={id}>{genderLabels[id]} · {heroPronoun(id)}</option>)}
        </select>
      </label>
      <fieldset className="avatar-picker">
        <legend>Portrait du personnage</legend>
        <div className="actions avatar-filters">
          <button className="button outline" type="button" aria-pressed={costumes} onClick={() => setCostumes(true)}>Costumes et métiers</button>
          <button className="button outline" type="button" aria-pressed={!costumes} onClick={() => setCostumes(false)}>Portraits du jeu</button>
          <button className="text-button" type="button" onClick={() => setAvatar(undefined)}>Tirer le portrait au hasard</button>
        </div>
        <p role="status">{avatar === undefined ? "Portrait tiré au hasard" : playerAvatarLabel(avatar) + " sélectionné"}</p>
        <div className="avatar-gallery">
          {Array.from({ length: last - first }, (_, index) => {
            const id = first + index;
            return <button type="button" key={id} aria-label={playerAvatarLabel(id)} title={playerAvatarLabel(id)}
              aria-pressed={avatar === id} onClick={() => setAvatar(id)}><LifePortrait seed={id} avatar={id}/></button>;
          })}
        </div>
      </fieldset>
      <button className="button primary" disabled={pending}>{pending ? "Création du personnage…" : "Commencer cette vie"}</button>
    </form>
  </GamePanel>;
}
