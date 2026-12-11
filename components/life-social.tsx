import { birthdayLabel } from "../lib/life-calendar";
import { friendBirthday } from "../lib/life-relatives";
import { affinity, coupleLabels, friendLimit, hobbiesFor, partnerSalary, persona, sharesHousehold, socialState, type Partner, type Person, type SocialState } from "../lib/life-social";
import { LifePortrait } from "./life-portrait";
import { euros } from "./use-local";

function ProfileFacts({ profile, playerSeed }: { profile: Person; playerSeed?: number }) {
  const { group, sign, temperament, traits } = persona(profile.seed);
  const match = playerSeed === undefined ? undefined : affinity(playerSeed, profile.seed);
  return <dl className="social-facts">
    <div><dt>Genre</dt><dd>{group.gender}</dd></div>
    <div><dt>Signe astrologique</dt><dd>{sign}</dd></div>
    <div><dt>Tempérament</dt><dd>{temperament}</dd></div>
    <div><dt>Traits associés</dt><dd>{traits.join(", ")}</dd></div>
    <div><dt>Hobbies</dt><dd>{hobbiesFor(profile.seed).join(", ")}</dd></div>
    {match && <>
      <div><dt>Affinité avec toi</dt><dd><strong>{match.score} %</strong> · {match.astro} % liés aux signes</dd></div>
      <div><dt>Hobbies en commun</dt><dd>{match.shared.length}{match.shared.length > 0 && " · " + match.shared.join(", ")}</dd></div>
    </>}
  </dl>;
}

export function SelfProfile({ person }: { person: Person }) {
  const { group, sign, temperament, traits } = persona(person.seed);
  return <div className="social-self">
    <p><strong>{sign}</strong> · {temperament} · {group.gender}</p>
    <p><strong>Hobbies</strong> · {hobbiesFor(person.seed).join(", ")}</p>
    <p className="hint">Traits associés au signe · {traits.join(", ")}</p>
  </div>;
}

export function EncounterProfile({ person, playerSeed }: { person: Person; playerSeed: number }) {
  return <details className="social-encounter">
    <summary><LifePortrait seed={person.seed}/><span>Fiche de {person.name}<small>{persona(person.seed).sign} · {persona(person.seed).temperament}</small></span></summary>
    <ProfileFacts profile={person} playerSeed={playerSeed}/>
  </details>;
}

function PersonSlot({ bond, title, playerSeed, week, partner, onPursue }: {
  bond: SocialState["friends"][number]; title: string; playerSeed: number; week: number; partner?: Partner; onPursue?: (seed: number) => void;
}) {
  const { person, strength, since } = bond;
  const duration = Math.max(1, week - since);
  return <details className="social-slot">
    <summary><LifePortrait seed={person.seed}/><span><strong>{person.name}</strong><small>{title} · {strength}/100{(bond.tension ?? 0) >= 2 ? " · Tensions" : ""}</small></span></summary>
    <div className="social-slot-body">
      <meter min={0} max={100} value={strength} aria-label={"Solidité du lien avec " + person.name}>{strength}/100</meter>
      <p className="hint">Depuis {duration} semaine{duration > 1 ? "s" : ""}</p>
      <ProfileFacts profile={person} playerSeed={playerSeed}/>
      <p className="hint">Anniversaire · {birthdayLabel(friendBirthday(bond))}</p>
      {partner?.separationReason && <p className="hint">{partner.separationReason}</p>}
      {partner && <p className="hint">Salaire simulé · {euros.format(partnerSalary(person))}/mois. {sharesHousehold(partner) ? "Budget commun." : "Budgets séparés."}</p>}
      {onPursue && <button className="text-button" type="button" onClick={() => onPursue(person.seed)}>Envisager de faire des avances</button>}
    </div>
  </details>;
}

function EmptySlot({ label }: { label: string }) {
  return <div className="social-slot social-empty"><span aria-hidden="true">＋</span><p>{label}</p></div>;
}

export function SocialPanel({ playerSeed, week, stored, onPursue }: { playerSeed: number; week: number; stored?: SocialState; onPursue?: (seed: number) => void }) {
  const state = socialState(stored);
  const { partner, friends, history } = state;
  return <section className="social-panel" aria-label="Vie sociale">
    <h3>Vie sociale</h3>
    <section aria-label="Vie de couple"><h4>Vie de couple</h4>
      {partner ? <PersonSlot bond={partner} partner={partner} title={coupleLabels[partner.status]} week={week} playerSeed={playerSeed}/>
        : <EmptySlot label="Sans partenaire"/>}
    </section>
    <section aria-label="Amitiés"><h4>Amitiés · {friends.length}/{friendLimit}</h4>
      <div className="social-slots">
        {friends.length ? friends.map(friend => <PersonSlot key={friend.person.seed} bond={friend}
          title={friend.source === "work" ? "Amitié au travail" : "Amitié"} week={week} playerSeed={playerSeed} onPursue={onPursue}/>)
          : <EmptySlot label="De nouvelles amitiés se créent au fil des rencontres"/>}
      </div>
    </section>
    {history.length > 0 && <details className="social-history">
      <summary>Historique des relations</summary>
      <ul>{history.map(({ name, outcome, week: ended }) => <li key={name + ended}>{name} · {outcome}</li>)}</ul>
    </details>}
  </section>;
}
