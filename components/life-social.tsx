import type { OutingTarget } from "../lib/life-planned-outing";
import { LifeArt } from "./life-art";
import { contactLabel, knownContacts } from "../lib/life-social-contacts";
import { ContactActions, type ContactActionProps } from "./contact-actions";
import { NpcCard } from "./npc-card";
import { genderLabels } from "../lib/life-identity";
import { courtshipLength } from "../lib/life-courtship";
import { approachLabels, availableApproaches } from "../lib/life-approaches";
import { socialTemperament } from "../lib/life-meetings";
import { ageAtWeek, birthdayLabel, durationLabel } from "../lib/life-calendar";
import { friendBirthday, personBirthday } from "../lib/life-relatives";
import { adultPortrait, affinity, personGender, portraitSprite, coupleLabels, friendLimit, hobbiesFor, partnerSalary, persona, sharesHousehold, socialIdentity, socialState, type ApproachKind, type Partner, type Person, type SocialState } from "../lib/life-social";
import { householdBudget, householdBudgetLabels, householdShare, filesTogether, type HouseholdBudget } from "../lib/life-household-budget";
import type { Life } from "../lib/life-game";
import type { AdultLife } from "../lib/life-adult";
import { euros } from "./use-local";

export function ContactPortrait({ person, country, cell }: { person: Person; country?: string; cell?: number }) {
  if (person.bankPortrait !== undefined) return <LifeArt sheet="banque" index={person.bankPortrait} size="tile"/>;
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
  return <dl className="social-facts">
    <div><dt>Âge</dt><dd>{age} ans</dd></div>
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

export function EncounterProfile({ person, playerSeed, week, social, country, onMeet, onGift, onOuting }: ContactActionProps & { person: Person; playerSeed: number; week: number; social?: SocialState; country?: string; onMeet?: () => void; onOuting?: () => void }) {
  const match = social?.partner?.person.seed === person.seed ? social.partner : social?.friends.find(friend => friend.person.seed === person.seed);
  const birth = match ? friendBirthday(match) : personBirthday(person, week);
  const age = ageAtWeek(birth, week);
  const { sign, temperament } = persona(person.seed);
  return <NpcCard className="social-encounter" name={person.name} label={"Fiche de " + person.name}
    portrait={<ContactPortrait person={person} country={country}/>} subtitle={age + " ans · " + sign + " · " + temperament}>
    <ProfileFacts profile={person} playerSeed={playerSeed} age={age} country={country}/>
    <p className="hint">Anniversaire · {birthdayLabel(birth)}</p>
    <ContactActions contact={person.seed} name={person.name} onGift={onGift} onOuting={onOuting}/>
    {onMeet && <button className="button outline" type="button" onClick={onMeet}>Faire connaissance</button>}
  </NpcCard>;
}

function PersonSlot({ bond, title, playerSeed, week, social, partner, onApproach, onOuting, onGift, onEnd, country }: ContactActionProps & {
  bond: SocialState["friends"][number]; title: string; playerSeed: number; week: number; social: SocialState; partner?: Partner; country?: string;
  onApproach?: (seed: number, kind: ApproachKind) => void;
  onOuting?: (target: OutingTarget) => void;
  onEnd?: (seed: number) => void;
}) {
  const { person, strength, since } = bond;
  const duration = week - since;
  const birth = friendBirthday(bond);
  const age = ageAtWeek(birth, week);
  const actions = onApproach ? availableApproaches(social, bond, week, Boolean(partner)) : [];
  const boundary = social.boundaries?.[person.seed];
  return <NpcCard className="social-slot" name={person.name} portrait={<ContactPortrait person={person} country={country}/>}
    subtitle={title + " · " + strength + "/100" + ((bond.tension ?? 0) >= 2 ? " · Tensions" : "")}>
    <div className="social-slot-body">
      <meter min={0} max={100} value={strength} aria-label={"Solidité du lien avec " + person.name}>{strength}/100</meter>
      <p className="hint">{duration > 0 ? "Depuis " + durationLabel(duration) : "Depuis cette semaine"}</p>
      <ProfileFacts profile={person} playerSeed={playerSeed} age={age} country={country}/>
      <p className="hint">Anniversaire · {birthdayLabel(birth)}</p>
      {partner?.separationReason && <p className="hint">{partner.separationReason}</p>}
      {partner && <p className="hint">Salaire simulé · {euros.format(partnerSalary(person))}/mois. {sharesHousehold(partner) ? householdBudgetLabels[householdBudget(partner)] + "." : "Budgets séparés."}</p>}
      {partner?.engaged && partner.status !== "married" && <p>Vous êtes fiancés.</p>}
      {boundary && <p className="hint">{boundary.closed ? "Contact fermé après des refus répétés." : "Cette personne a déjà refusé une proposition."}</p>}
      {partner?.status !== "separated" && <ContactActions contact={person.seed} name={person.name} onGift={onGift}
        onOuting={onOuting && (() => onOuting({ group: partner ? "partner" : "friends", contact: person.seed }))}
        onEnd={onEnd && (() => onEnd(person.seed))} endLabel={partner ? undefined : "Mettre fin à l’amitié"}/>}
      {onApproach && actions.length > 0 && <div className="actions">
        {actions.map(kind => <button key={kind} className="button outline" type="button" onClick={() => onApproach(person.seed, kind)}>
          {boundary && boundary.kind === kind ? "Revenir sur sa réponse" : approachLabels[kind]}
        </button>)}
      </div>}
    </div>
  </NpcCard>;
}

function EmptySlot({ label }: { label: string }) {
  return <div className="social-slot social-empty"><span aria-hidden="true">＋</span><p>{label}</p></div>;
}

export function SocialPanel({ playerSeed, week, stored, onApproach, onOuting, onGift, onEnd, country }: ContactActionProps & { playerSeed: number; week: number; stored?: SocialState; country?: string; onApproach?: (seed: number, kind: ApproachKind) => void; onOuting?: (target: OutingTarget) => void; onEnd?: (seed: number) => void }) {
  const state = socialState(stored);
  const { partner, courtship, affair, friends, history } = state;
  const contacts = knownContacts(state).filter(item => item.person.seed !== partner?.person.seed && item.person.seed !== courtship?.person.seed && !friends.some(friend => friend.person.seed === item.person.seed));
  return <section className="social-panel" aria-label="Vie sociale">
    <h3>Vie sociale</h3>
    <section aria-label="Vie de couple"><h4>Vie de couple</h4>
      {onOuting && <button type="button" className="button outline game-market-link" aria-haspopup="dialog" onClick={() => onOuting({ group: "partner" })}>Proposer une activité à deux</button>}
      {partner ? <PersonSlot bond={partner} partner={partner} social={state} onApproach={onApproach} onOuting={onOuting} onGift={onGift} onEnd={onEnd} title={coupleLabels[partner.status]} week={week} playerSeed={playerSeed} country={country}/>
        : courtship ? <NpcCard className="social-slot" name={courtship.person.name}
          portrait={<ContactPortrait person={courtship.person} country={country}/>}
          subtitle={"Flirt en cours · " + courtship.steps + "/" + courtshipLength + " rendez-vous"}>
          <ProfileFacts profile={courtship.person} playerSeed={playerSeed} age={ageAtWeek(personBirthday(courtship.person), week)} country={country}/>
          <p className="hint">Anniversaire · {birthdayLabel(personBirthday(courtship.person))}</p>
          <ContactActions contact={courtship.person.seed} name={courtship.person.name} onGift={onGift}
            onOuting={onOuting && courtship.steps < courtshipLength ? () => onOuting({ group: "partner", contact: courtship.person.seed }) : undefined}
            onEnd={onEnd && (() => onEnd(courtship.person.seed))}/>
        </NpcCard> : <EmptySlot label="Sans partenaire"/>}
      {affair && <NpcCard className="social-slot" name={affair.person.name} portrait={<ContactPortrait person={affair.person} country={country}/>}
        subtitle={affair.revealed ? "Liaison découverte" : "Liaison discrète"}>
        <ContactActions contact={affair.person.seed} name={affair.person.name} onGift={onGift}
          onOuting={onOuting && (() => onOuting({ group: "partner", contact: affair.person.seed }))}
          onEnd={onEnd && (() => onEnd(affair.person.seed))} endLabel="Mettre fin à la liaison"/>
      </NpcCard>}
    </section>
    <section aria-label="Amitiés"><h4>Amitiés · {friends.length}/{friendLimit}</h4>
      {onOuting && <button type="button" className="button outline game-market-link" aria-haspopup="dialog" onClick={() => onOuting({ group: "friends" })}>Proposer une activité entre amis</button>}
      <div className="social-slots">
        {friends.length ? friends.map(friend => <PersonSlot key={friend.person.seed} bond={friend}
          title={friend.source === "work" ? "Amitié au travail" : friend.source === "neighbor" ? "Amitié de voisinage" : friend.source === "outing" ? "Amitié née d’une sortie" : "Amitié"} week={week} playerSeed={playerSeed} social={state} onApproach={onApproach} onOuting={onOuting} onGift={onGift} onEnd={onEnd} country={country}/>)
          : <EmptySlot label="De nouvelles amitiés se créent au fil des rencontres"/>}
      </div>
    </section>
    {contacts.length > 0 && <section aria-label="Connaissances">
      <h4>Connaissances</h4>
      <div className="social-slots">{contacts.map(bond => <NpcCard className="social-slot" name={bond.person.name} key={bond.person.seed}
        portrait={<ContactPortrait person={bond.person} country={country}/>} subtitle={contactLabel(bond.source) + " · " + bond.conversations + " discussion(s)"}>
        <ProfileFacts profile={bond.person} playerSeed={playerSeed} age={ageAtWeek(friendBirthday(bond), week)} country={country}/>
        <p className="hint">{state.boundaries?.[bond.person.seed] ? "Respecte la réponse de cette personne."
          : bond.conversations >= 3 ? "Vous avez pris le temps de faire connaissance." : "Discutez à plusieurs reprises pour apprendre à vous connaître."}</p>
        {!state.boundaries?.[bond.person.seed]?.closed && <ContactActions contact={bond.person.seed} name={bond.person.name}
          onGift={onGift} onOuting={onOuting && (() => onOuting({ group: "friends", contact: bond.person.seed }))}/>}
        {onApproach && availableApproaches(state, bond, week, false).map(kind => <button key={kind} type="button" className="button outline"
          onClick={() => onApproach(bond.person.seed, kind)}>{approachLabels[kind]}</button>)}
      </NpcCard>)}</div>
    </section>}
    {history.length > 0 && <details className="social-history">
      <summary>Historique des relations</summary>
      <ul>{history.map(({ name, outcome, week: ended }) => <li key={name + ended}>{name} · {outcome}</li>)}</ul>
    </details>}
  </section>;
}

export function HouseholdBudgetPanel({ life, state, onChange }: { life: Life; state: AdultLife; onChange?: (mode: HouseholdBudget) => void }) {
  const partner = state.social?.partner;
  if (!partner || !sharesHousehold(partner)) return null;
  const budget = householdShare(life, state, partner);
  return <section className="card">
    <h3>Budget à deux</h3>
    <p>Lien avec {partner.person.name} · <strong>{partner.strength}/100</strong></p>
    <dl className="game-budget">
      <div><dt>Revenu de {partner.person.name} · pour information</dt><dd>{euros.format(budget.income)}/mois</dd></div>
      <div><dt>Contribution prévue au compte</dt><dd>{euros.format(budget.contribution)}/mois</dd></div>
      <div><dt>Charges supplémentaires partagées</dt><dd>{euros.format(budget.extra)}/mois</dd></div>
      <div><dt>Effet estimé sur ton budget</dt><dd>{euros.format(budget.contribution - budget.extra)}/mois</dd></div>
    </dl>
    {onChange && <label>Organisation des dépenses communes
      <select value={budget.mode} onChange={event => onChange(event.target.value as HouseholdBudget)}>
        {(Object.keys(householdBudgetLabels) as HouseholdBudget[]).filter(mode => mode !== "pooled" || filesTogether(partner))
          .map(mode => <option key={mode} value={mode}>{householdBudgetLabels[mode]}</option>)}
      </select>
    </label>}
    <p className="hint">{filesTogether(partner) ? "Le Pacs et le mariage réduisent le taux simulé du foyer. Les enfants à charge réduisent aussi l’impôt, dans la limite de cinq."
      : "En concubinage, chacun conserve son revenu. Seule la contribution convenue alimente le budget."}</p>
  </section>;
}
