import { plannedOutings } from "../lib/life-outings";
import { NpcCard } from "./npc-card";
import { genderLabels } from "../lib/life-identity";
import { courtshipLength } from "../lib/life-courtship";
import { approachLabels, availableApproaches } from "../lib/life-approaches";
import { socialTemperament } from "../lib/life-meetings";
import { ageAtWeek, birthdayLabel } from "../lib/life-calendar";
import { friendBirthday, personBirthday } from "../lib/life-relatives";
import { adultPortrait, affinity, personGender, portraitSprite, coupleLabels, friendLimit, hobbiesFor, partnerSalary, persona, sharesHousehold, socialIdentity, socialState, type ApproachKind, type Partner, type Person, type SocialState } from "../lib/life-social";
import { euros } from "./use-local";

export function ContactPortrait({ person, country, cell }: { person: Person; country?: string; cell?: number }) {
  const portrait = cell ?? adultPortrait(person.seed, socialIdentity(person.seed, person.meetingAge).age, personGender(person, country));
  const sprite = portraitSprite(portrait);
  return <span className="game-contact-portrait" aria-hidden="true" style={{
    ...(sprite ? {
      backgroundImage: 'url("/images/pixel/portraits/age-' + sprite.sheet + '.webp")',
      backgroundSize: "600% 400%",
      backgroundPosition: String(sprite.index % 6 * 20) + "% " + String(Math.floor(sprite.index / 6) * (100 / 3)) + "%",
    } : {}),

  }}/>;
}

function ProfileFacts({ profile, playerSeed, age, country }: { profile: Person; playerSeed: number; age: number; country?: string }) {
  const { sign, temperament, traits } = persona(profile.seed);
  const match = affinity(playerSeed, profile.seed);
  const { orientation } = socialIdentity(profile.seed, profile.meetingAge);
  return <dl className="social-facts">
    <div><dt>Âge</dt><dd>{age} ans</dd></div>
    <div><dt>Orientation</dt><dd>{orientation}</dd></div>
    <div><dt>Genre</dt><dd>{genderLabels[personGender(profile, country)]}</dd></div>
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

export function SelfProfile({ person, country }: { person: Person; country?: string }) {
  const { sign, temperament, traits } = persona(person.seed);
  return <div className="social-self">
    <p><strong>{sign}</strong> · {temperament} · {genderLabels[personGender(person, country)]}</p>
    <p><strong>Vie sociale</strong> · {socialTemperament(person.seed).label}</p>
    <p><strong>Hobbies</strong> · {hobbiesFor(person.seed).join(", ")}</p>
    <p className="hint">Traits associés au signe · {traits.join(", ")}</p>
  </div>;
}

export function EncounterProfile({ person, playerSeed, week, social, country }: { person: Person; playerSeed: number; week: number; social?: SocialState; country?: string }) {
  const match = social?.partner?.person.seed === person.seed ? social.partner : social?.friends.find(friend => friend.person.seed === person.seed);
  const birth = match ? friendBirthday(match) : personBirthday(person, week);
  const age = ageAtWeek(birth, week);
  const { sign, temperament } = persona(person.seed);
  return <NpcCard className="social-encounter" name={person.name} label={"Fiche de " + person.name}
    portrait={<ContactPortrait person={person} country={country}/>} subtitle={age + " ans · " + sign + " · " + temperament}>
    <ProfileFacts profile={person} playerSeed={playerSeed} age={age} country={country}/>
    <p className="hint">Anniversaire · {birthdayLabel(birth)}</p>
  </NpcCard>;
}

function PersonSlot({ bond, title, playerSeed, week, social, partner, onApproach, onOuting, country }: {
  bond: SocialState["friends"][number]; title: string; playerSeed: number; week: number; social: SocialState; partner?: Partner; country?: string;
  onApproach?: (seed: number, kind: ApproachKind) => void;
  onOuting?: (seed: number, outing: string) => void;
}) {
  const { person, strength, since } = bond;
  const duration = Math.max(1, week - since);
  const birth = friendBirthday(bond);
  const age = ageAtWeek(birth, week);
  const actions = onApproach ? availableApproaches(social, bond, week, Boolean(partner)) : [];
  const boundary = social.boundaries?.[person.seed];
  return <NpcCard className="social-slot" name={person.name} portrait={<ContactPortrait person={person} country={country}/>}
    subtitle={title + " · " + strength + "/100" + ((bond.tension ?? 0) >= 2 ? " · Tensions" : "")}>
    <div className="social-slot-body">
      <meter min={0} max={100} value={strength} aria-label={"Solidité du lien avec " + person.name}>{strength}/100</meter>
      <p className="hint">Depuis {duration} semaine{duration > 1 ? "s" : ""}</p>
      <ProfileFacts profile={person} playerSeed={playerSeed} age={age} country={country}/>
      <p className="hint">Anniversaire · {birthdayLabel(birth)}</p>
      {partner?.separationReason && <p className="hint">{partner.separationReason}</p>}
      {partner && <p className="hint">Salaire simulé · {euros.format(partnerSalary(person))}/mois. {sharesHousehold(partner) ? "Budget commun." : "Budgets séparés."}</p>}
      {partner?.engaged && partner.status !== "married" && <p>Vous êtes fiancés.</p>}
      {boundary && <p className="hint">{boundary.closed ? "Contact fermé après des refus répétés." : "Cette personne a déjà refusé une proposition."}</p>}
      {onOuting && partner?.status !== "separated" && <form className="player-form" onSubmit={event => {
        event.preventDefault();
        onOuting(person.seed, String(new FormData(event.currentTarget).get("outing")));
      }}>
        <label>Proposer une sortie<select name="outing">{plannedOutings.map(item => <option value={item.id} key={item.id}>{item.title} · {euros.format(item.cost)}</option>)}</select></label>
        <button className="button outline">Inviter {person.name}</button>
      </form>}
      {onApproach && actions.length > 0 && <div className="actions">
        {actions.map(kind => <button key={kind} className="button outline" type="button" onClick={() => onApproach(person.seed, kind)}>
          {boundary ? "Revenir sur sa réponse" : approachLabels[kind]}
        </button>)}
      </div>}
    </div>
  </NpcCard>;
}

function EmptySlot({ label }: { label: string }) {
  return <div className="social-slot social-empty"><span aria-hidden="true">＋</span><p>{label}</p></div>;
}

export function SocialPanel({ playerSeed, week, stored, onApproach, onOuting, country }: { playerSeed: number; week: number; stored?: SocialState; country?: string; onApproach?: (seed: number, kind: ApproachKind) => void; onOuting?: (seed: number, outing: string) => void }) {
  const state = socialState(stored);
  const { partner, courtship, friends, history, acquaintances } = state;
  return <section className="social-panel" aria-label="Vie sociale">
    <h3>Vie sociale</h3>
    <section aria-label="Vie de couple"><h4>Vie de couple</h4>
      {partner ? <PersonSlot bond={partner} partner={partner} social={state} onApproach={onApproach} onOuting={onOuting} title={coupleLabels[partner.status]} week={week} playerSeed={playerSeed} country={country}/>
        : courtship ? <NpcCard className="social-slot" name={courtship.person.name}
          portrait={<ContactPortrait person={courtship.person} country={country}/>}
          subtitle={"Flirt en cours · " + courtship.steps + "/" + courtshipLength + " rendez-vous"}>
          <ProfileFacts profile={courtship.person} playerSeed={playerSeed} age={ageAtWeek(personBirthday(courtship.person), week)} country={country}/>
          <p className="hint">Anniversaire · {birthdayLabel(personBirthday(courtship.person))}</p>
        </NpcCard> : <EmptySlot label="Sans partenaire"/>}
    </section>
    <section aria-label="Amitiés"><h4>Amitiés · {friends.length}/{friendLimit}</h4>
      <div className="social-slots">
        {friends.length ? friends.map(friend => <PersonSlot key={friend.person.seed} bond={friend}
          title={friend.source === "work" ? "Amitié au travail" : friend.source === "neighbor" ? "Amitié de voisinage" : friend.source === "outing" ? "Amitié née d’une sortie" : "Amitié"} week={week} playerSeed={playerSeed} social={state} onApproach={onApproach} onOuting={onOuting} country={country}/>)
          : <EmptySlot label="De nouvelles amitiés se créent au fil des rencontres"/>}
      </div>
    </section>
    {Boolean(acquaintances?.length) && <section aria-label="Connaissances">
      <h4>Voisinage et travail</h4>
      <div className="social-slots">{acquaintances?.map(({ person, source }) => <NpcCard className="social-slot" name={person.name} key={person.seed}
        portrait={<ContactPortrait person={person} country={country}/>} subtitle={source === "work" ? "Collègue" : "Voisinage"}>
        <ProfileFacts profile={person} playerSeed={playerSeed} age={ageAtWeek(personBirthday(person), week)} country={country}/>
        <p className="hint">Anniversaire · {birthdayLabel(personBirthday(person))}</p>
      </NpcCard>)}</div>
    </section>}
    {history.length > 0 && <details className="social-history">
      <summary>Historique des relations</summary>
      <ul>{history.map(({ name, outcome, week: ended }) => <li key={name + ended}>{name} · {outcome}</li>)}</ul>
    </details>}
  </section>;
}
