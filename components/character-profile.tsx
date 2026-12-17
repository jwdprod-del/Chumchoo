import { type ReactNode } from "react";
import { colors, habits, colorShares, type CharacterDevelopment, type Habit } from "../lib/life-character-development";
import type { AdultLife } from "../lib/life-adult";
import { travelRestricted } from "../lib/life-justice";
import { KarmaRecord } from "./life-karma";

export function CountryFlag({ country }: { country?: string }) {
  const code = country?.toLowerCase();
  return code && /^[a-z]{2}$/.test(code) ? <span className={"fi fi-" + code + " character-flag"} aria-hidden="true"/> : null;
}

export function NewItemsBadge({ count }: { count: number }) {
  return count > 0 ? <span className="inventory-new-badge"><span aria-hidden="true">{count}</span>
    <span className="sr-only">{count === 1 ? "1 nouvel objet" : count + " nouveaux objets"}</span>
  </span> : null;
}

export function ProfileSection({ title, children, unread = 0, id }: { title: string; children: ReactNode; unread?: number; id?: string }) {
  return <details id={id} className="character-section"><summary>{title} <NewItemsBadge count={unread}/></summary><div>{children}</div></details>;
}

export function CharacterDevelopmentProfile({ development, adult }: { development?: CharacterDevelopment; adult: AdultLife }) {
  const shares = colorShares(development);
  const started = shares.some(([, percentage]) => percentage > 0);
  return <>
    <ProfileSection title="Profil couleur">
      <p className="hint">Les choix de ton personnage font évoluer ce profil de jeu inspiré du DISC.</p>
      {started ? <ul className="character-colors">{shares.map(([color, percentage]) => <li key={color} data-color={color}>
        <span className="character-color-ring" style={{ background: "conic-gradient(var(--profile-color) " + percentage + "%, #e8e1f1 0)" }}>
          <strong>{percentage} %</strong>
        </span>
        <span><strong>{colors[color].name}</strong> · {colors[color].tendency}</span>
      </li>)}</ul> : <p>Les premières tendances apparaîtront au fil des décisions.</p>}
    </ProfileSection>
    <ProfileSection id="profil-attitude" title="Attitude et Karma">
      <KarmaRecord adult={adult}/>
      {adult.justice?.criminalPath && <p>Statut · Vie criminelle</p>}
      {travelRestricted(adult) && <p>Bracelet électronique · {adult.justice!.restrictedUntil! - adult.week} semaine(s) avant la fin de la restriction de voyages.</p>}
      <h3>Habitudes</h3>
      <p className="hint">Ces sept tendances évoluent au fil de la partie. Tes décisions peuvent les atténuer ou les renforcer.</p>
      <dl className="character-habits">{(Object.keys(habits) as Habit[]).map(key => {
        const value = development?.habits[key] ?? 0;
        return <div key={key}><dt>{habits[key]}</dt><dd><meter aria-label={habits[key]} value={value} min={0} max={100}/><span>{value}/100</span></dd></div>;
      })}</dl>
    </ProfileSection>
  </>;
}
