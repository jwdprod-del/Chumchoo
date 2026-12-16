import { familyOutingId, type OutingContact } from "../lib/life-planned-outing";
import { ContactActions, type ContactActionProps } from "./contact-actions";
import { NpcCard } from "./npc-card";
import { parentAge, parentBirthday } from "../lib/life-relatives";
import { childhoodPlacement, familyFor, familyLabels, familySituations, parentalHelpLabel } from "../lib/life-family";
import { ageAtWeek, birthdayLabel } from "../lib/life-calendar";
import type { Life } from "../lib/life-game";
import { LifeFamilyPhoto, ParentPortrait } from "./life-family-photo";
import { LifePortrait } from "./life-portrait";
import { assignLinkedRelatives, linkedPlayerAnchor, playerProfileName, relationshipLabel, type LinkedPlayer } from "../lib/player-relationships";

function LinkedRelative({ linked }: { linked: LinkedPlayer }) {
  const { profile } = linked;
  if (!profile) return null;
  const name = playerProfileName(profile);
  function openLinkedProfile() {
    const card = document.getElementById(linkedPlayerAnchor(linked.id));
    if (!(card instanceof HTMLDetailsElement)) return;
    card.open = true;
    card.querySelector("summary")?.focus({ preventScroll: true });
    card.scrollIntoView({ block: "nearest" });
  }
  return <li className="origin-linked-relative">
    <button className="text-button" type="button" aria-label={"Ouvrir la fiche de " + name} onClick={openLinkedProfile}><LifePortrait seed={0} avatar={profile.avatar ?? undefined}/></button>
    <div><strong>{name}</strong><p className="hint">{relationshipLabel(linked.kind)} · Joueur lié</p>
      <button type="button" className="text-button" onClick={openLinkedProfile}>Ouvrir la fiche de {name}</button>
    </div>
  </li>;
}

const householdKinds = new Set(["partner", "marriage", "husband", "wife", "pacs", "cohabitant", "roommate"]);


export function LifeFamily({ life, week, linked = [], onOuting, onGift }: ContactActionProps & {
  life: Life; week: number; linked?: LinkedPlayer[]; onOuting?: (contact?: OutingContact) => void;
}) {
  const family = familyFor(life);
  const startingParents = life.opening ? familyFor({ ...life, ...life.opening }).background.parents : family.background.parents;
  const { situation, parents, siblings } = family.background;
  const household = linked.filter(link => link.profile && householdKinds.has(link.kind));
  const familyLinks = linked.filter(link => link.kind !== "friend" && !householdKinds.has(link.kind));
  const parentsView = assignLinkedRelatives(parents, familyLinks);
  const siblingsView = assignLinkedRelatives(siblings, parentsView.remaining);
  const extraParents = siblingsView.remaining.filter(link => ["father", "mother", "parent"].includes(link.kind));
  const extraSiblings = siblingsView.remaining.filter(link => ["brother", "sister", "sibling"].includes(link.kind));
  const otherRelatives = siblingsView.remaining.filter(link => !extraParents.includes(link) && !extraSiblings.includes(link));
  const linkedParents = parentsView.items.some(item => item.linked) || extraParents.length > 0;
  return <section className="game-family-panel" aria-labelledby="origin-family-title">
    <h3 id="origin-family-title">Famille d’origine</h3>
    {onOuting && <button type="button" className="button outline game-market-link" aria-haspopup="dialog" onClick={() => onOuting()}>Proposer une activité en famille</button>}
    {!linkedParents && <p className="hint">{familySituations[situation]}{childhoodPlacement(startingParents) && " · Placement pendant l’enfance"}</p>}
    <ul className="origin-parents">
      {parentsView.items.map(({ relative: parent, linked }) => {
        if (linked) return <LinkedRelative key={linked.id} linked={linked}/>;
        const label = parent.role === "mother" ? "Mère" : "Père";
        const status = (parent.deceased || parent.deathWeek !== undefined) ? parent.role === "mother" ? "décédée" : "décédé"
          : situation === "divorced" ? parent.role === "mother" ? "divorcée" : "divorcé" : undefined;
        const subtitle = label + (status ? " · " + status : "")
          + (!parent.deceased || parent.deathWeek !== undefined ? " · " + parentAge(parent, life.seed, week) + " ans" : "");
        return <li key={parent.portrait}>
          <NpcCard name={parent.name} subtitle={subtitle}
            portrait={<ParentPortrait cell={parent.portrait}/>}>
            <p>Anniversaire · {birthdayLabel(parentBirthday(parent, life.seed))}</p>
            <p>{parent.occupation}</p>
            {parent.incarcerated && !parent.deceased && <p>En prison · date de sortie inconnue</p>}
            {!parent.deceased && parent.releasedWeek !== undefined && <p>Sortie de prison · à nouveau joignable</p>}
            <p>{familyLabels[parent.means]}</p>
            {!parent.deceased && parent.deathWeek === undefined && !parent.incarcerated && <ContactActions name={parent.name}
              contact={familyOutingId("parent", parent.portrait)} onGift={onGift}
              onOuting={onOuting && (() => onOuting(familyOutingId("parent", parent.portrait)))}/>}
          </NpcCard>
        </li>;
      })}
      {extraParents.map(link => <LinkedRelative key={link.id} linked={link}/>)}
    </ul>
    <h4 className="origin-siblings-title">Frères et sœurs</h4>
    {siblings.length || extraSiblings.length ? <ul className="origin-parents origin-siblings">
      {siblingsView.items.map(({ relative: sibling, linked }) => {
        if (linked) return <LinkedRelative key={linked.id} linked={linked}/>;
        const age = ageAtWeek(sibling.birthDate, week);
        const sister = sibling.role === "sister";
        return <li key={sibling.name}>
          <NpcCard name={sibling.name} subtitle={(sister ? "Sœur" : "Frère") + " · " + age + " ans"}
            portrait={<LifeFamilyPhoto album="jeunes" cell={sibling.portrait}/>}>
            <p>Anniversaire · {birthdayLabel(sibling.birthDate)}</p>
            {sibling.married && <p>{sister ? "Mariée" : "Marié"}</p>}
            <p>{age >= 18 ? sibling.occupation : sister ? "Étudiante" : "Étudiant"}</p>
            <ContactActions name={sibling.name} contact={familyOutingId("sibling", sibling.portrait)} onGift={onGift}
              onOuting={onOuting && (() => onOuting(familyOutingId("sibling", sibling.portrait)))}/>
          </NpcCard>
        </li>;
      })}
      {extraSiblings.map(link => <LinkedRelative key={link.id} linked={link}/>)}
    </ul> : <p className="hint">Enfant unique</p>}
    {otherRelatives.length > 0 && <><h4>Autres proches liés</h4><ul className="origin-parents">
      {otherRelatives.map(link => <LinkedRelative key={link.id} linked={link}/>)}
    </ul></>}
    {household.length > 0 && <><h4>Couple et colocation</h4><ul className="origin-parents">
      {household.map(link => <LinkedRelative key={link.id} linked={link}/>)}
    </ul></>}
    <dl className="game-budget">
      <div><dt>Milieu familial</dt><dd>{familyLabels[family.means]}</dd></div>
      {situation !== "orphan" && <div><dt>Lien avec la famille</dt><dd>{family.bond}/100</dd></div>}
      <div><dt>Aide des parents</dt><dd>{parentalHelpLabel(life, family)}</dd></div>
    </dl>
  </section>;
}
