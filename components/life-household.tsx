import { ChildClub } from "./life-child-club";
import { childCareer, childOrientation, childPhase } from "../lib/life-child-career";
import { ContactActions, type ContactActionProps } from "./contact-actions";
import { NpcCard } from "./npc-card";
import { rentalPhotos, starterMotel } from "../lib/life-housing";
import { MotelImage } from "./life-onboarding";
import { euros } from "./use-local";
import { nameStyle } from "../lib/life-identity";
import { adultPortrait } from "../lib/life-social";
import { ContactPortrait } from "./life-social";
import { LifePortrait } from "./life-portrait";
import { habitLabel } from "../lib/life-habits";
import type { AdultLife, Pet } from "../lib/life-adult";
import { fantasyPets, isFantasyPet, petCatalog, petTimeline } from "../lib/life-pets";
import { birthDateAtWeek, birthdayLabel, weeksPerYear } from "../lib/life-calendar";
import { childAge, physique, transportPlans, type Child, type LongLife } from "../lib/life-long";
import { hash } from "../lib/life-social";
import { LifeFamilyPhoto } from "./life-family-photo";
import { PropertyPhoto } from "./life-property";
import { propertyName } from "../lib/life-property";
import { schoolLevel, schoolResult, schoolScore } from "../lib/life-school";

export function LifeHousehold({ life, week, pet, memorial, seed, country, onNameChild, onChildClub, onNamePet, onPlacePet, onGift, onChildOuting }: ContactActionProps & {
  life: LongLife; week: number; pet?: Pet; seed: number; country?: string; onNameChild?: (child: Child) => void; onChildClub?: (child: Child, id?: number) => void; onNamePet?: (pet: Pet) => void;
  memorial?: AdultLife["petMemorial"];
  onChildOuting?: (id: string) => void;
  onPlacePet?: () => void;
}) {
  const { transport, children, arrival, care } = life;
  const petInfo = pet ? petCatalog[pet.kind] : undefined;
  const fantasy = pet && isFantasyPet(pet.kind) ? fantasyPets[pet.kind] : undefined;
  const petAge = pet && Math.floor((week - petTimeline(pet, seed, week).born) / weeksPerYear);
  return <section className="social-panel" aria-label="Famille et quotidien">
    <h3>Enfants et animaux</h3>
    <div className="social-slots">
      {children.map(child => {
        const age = childAge(child, week);
        const level = schoolLevel(age);
        const result = schoolScore(child, seed);
        const career = childCareer(child, seed, age, result);
        const currentRole = career.at(-1);
        const style = nameStyle(child.name, country);
        const gender = style === "feminine" ? "woman" : style === "masculine" ? "man" : undefined;
        const portraitSeed = hash(seed ^ child.born);
        const faces = age < 12 ? style === "feminine" ? [0, 3, 5, 7] : [1, 2, 4, 6]
          : style === "feminine" ? [9, 11, 13, 15] : [8, 10, 12, 14];
        const portrait = age < 4 || !gender ? <LifePortrait seed={hash(portraitSeed ^ (age < 4 ? 1 : age < 12 ? 2 : age < 20 ? 3 : 4))} gender={gender}/>
          : age < 20 ? <LifeFamilyPhoto album="jeunes" cell={faces[portraitSeed % faces.length]}/>
          : <ContactPortrait person={{ seed: portraitSeed, name: child.name, gender }} cell={adultPortrait(portraitSeed, age, gender)}/>;
        return <NpcCard key={child.born} className="social-slot" name={child.name}
          portrait={portrait} subtitle={(age === 0 ? "Bébé" : age + " ans") + " · " + (currentRole?.title ?? childPhase(age))}>
          <div className="social-slot-body">
            <p className="hint">Anniversaire · {birthdayLabel(birthDateAtWeek(child.born))}</p>
            {child.otherParent && <p className="hint">Autre parent · {child.otherParent}</p>}
            <p className="hint">{child.unwell && age < 18 ? "Soins à organiser" : "Pas de soin à prévoir"}</p>
            {level && <p className="hint">{level} · {child.privateSchool ? "École privée" : "École publique"}</p>}
            <p className="hint">{age < 18 ? "Mineur · tu gères les conséquences de ses bêtises." : "Majeur · assume ses propres dépenses et responsabilités."}</p>
            {age >= 18 && age < 20 && <p><strong>Première orientation</strong> · {childOrientation(child, seed, result)}</p>}
            {currentRole && <section>
              <h4>Parcours professionnel</h4>
              <p><strong>{currentRole.title}</strong>{currentRole.profile && " · " + currentRole.profile} · depuis ses {currentRole.age} ans</p>
              {career.length > 1 && <details><summary>Voir les étapes précédentes</summary><ul>
                {career.slice(0, -1).reverse().map(step => <li key={step.age}>{step.age} ans · {step.title}{step.profile && " · " + step.profile}</li>)}
              </ul></details>}
            </section>}
            {level && age >= 6 && <p className="hint">{schoolResult(result)} · {result}/100</p>}
            <ContactActions name={child.name} contact={"child-" + child.born} onGift={onGift}
              onOuting={onChildOuting && age >= 4 && !child.unwell && life.custody?.findLast(rule => rule.children.includes(child.born))?.mode !== "other"
                ? () => onChildOuting("child-" + child.born) : undefined}/>
            <ChildClub child={child} age={age} onChange={onChildClub ? id => onChildClub(child, id) : undefined}/>
            {onNameChild && <button type="button" className="text-button hint" onClick={() => onNameChild(child)}>Modifier le prénom</button>}
          </div>
        </NpcCard>;
      })}
      {children.length < 5 && <div className="social-slot social-empty">
        <p>{arrival !== undefined ? "Arrivée prévue dans " + Math.max(0, arrival - week) + " sem." : "Case enfant disponible"}</p>
      </div>}
      {pet && petInfo && <div className="social-slot household-pet">
        <LifeFamilyPhoto album={fantasy ? "fantastiques" : petInfo.setup ? "nouveaux-animaux" : "animaux"}
          cell={petInfo.cell + (petInfo.setup ? 0 : hash(seed ^ (pet.portraitSeed ?? 0)) % 3)}/>
        <div>
          <strong>{pet.name ?? petInfo.label}</strong>
          <small>{pet.name ? petInfo.label : "Animal de compagnie"} · Santé {pet.health}/100</small>
          <small>{petAge ? petAge + " ans" : "Moins d’un an"}</small>
          <small>{petInfo.equipment} · {petInfo.monthly} €/mois</small>
          {fantasy && <small>Longévité de l’espèce · {fantasy.lifespan.join(" à ")} ans</small>}
          {onNamePet && <button type="button" className="text-button hint" onClick={() => onNamePet(pet)}>{pet.name ? "Modifier le nom" : "Donner un nom"}</button>}
          {onPlacePet && <button type="button" className="text-button hint pet-placement-link" onClick={onPlacePet}>Gérer le départ de l’animal</button>}
        </div>
      </div>}
      {!pet && memorial && <div className="social-slot social-empty household-pet">
        <p>En souvenir de <strong>{memorial.name}</strong>{memorial.oldAge ? " · Parti de vieillesse" : ""}</p>
      </div>}
    </div>
    <details><summary>Forme et habitudes du quotidien</summary><dl className="social-facts">
      <div><dt>Tenue</dt><dd>{life.clothes}/100{life.warnedAt !== undefined ? " · rappel au travail" : ""}</dd></div>
      <div><dt>Forme physique</dt><dd>{physique(life.fitness)} · {life.fitness}/100</dd></div>
      <div><dt>Tabac</dt><dd>{habitLabel(life.tobacco)}</dd></div>
      <div><dt>Alcool</dt><dd>{habitLabel(life.alcohol)}</dd></div>
      <div><dt>Boissons énergisantes</dt><dd>{habitLabel(life.caffeine ?? 0)}</dd></div>
      <div><dt>Stupéfiants</dt><dd>{habitLabel(life.substances ?? 0)}</dd></div>
      <div><dt>Jeux d’argent</dt><dd>{habitLabel(life.gambling ?? 0)}{life.lotteryTicket && " · grille en attente"}</dd></div>
      {transport && <div><dt>Transport</dt><dd>{transport.label ?? transportPlans[transport.kind].name}{transport.remaining ? " · " + transport.remaining + " mensualités" : transport.lease ? " · option d’achat" : ""}</dd></div>}
      {life.condition && <div><dt>Soins</dt><dd>Suivi d’une maladie {life.condition}</dd></div>}
      {care && <div><dt>Retraite</dt><dd>{care === "home" ? "Aide à domicile" : "Maison de retraite"}</dd></div>}
      {life.yetiFriend && <div><dt>Ami de voyage</dt><dd>Le Yéti</dd></div>}
    </dl></details>
  </section>;
}


export function LifeHousingProfile({ life, rent, startsAtMotel, onInventory, onFurniture, onClothing, onProperty }: {
  life: LongLife; rent: number; startsAtMotel?: boolean; onInventory: () => void;
  onFurniture?: () => void; onClothing?: () => void; onProperty?: () => void;
}) {
  const { home, care } = life;
  const atMotel = !home && !life.rental && startsAtMotel;
  const title = care === "residence" ? "Maison de retraite" : home ? propertyName(home)
    : life.rental ?? (atMotel ? starterMotel.title : "Logement en location");
  const housingCell = care === "residence" ? 17 : home ? home.listing ?? 4 : rentalPhotos[title] ?? 14;
  const estate = [...(home ? [{ id: "primary", home, status: care === "residence" ? "Bien détenu" : "Résidence principale" }] : []),
    ...(life.investments ?? []).map(item => ({ id: item.id, home: item.home, status: item.tenant ? "Loué · " + euros.format(item.tenant.rent) + "/mois" : "Disponible à la location" }))];
  return <>
    <section aria-label="Logement actuel">
      <h4>Logement actuel</h4>
      <div className="social-slot household-property">
        <button type="button" className="home-inventory-photo" onClick={onInventory} aria-label={"Voir les objets et équipements de " + title}>
          {atMotel && care !== "residence" ? <MotelImage/> : <PropertyPhoto cell={housingCell} title={title}/>}
        </button>
        <div>
          <strong>{title}</strong>
          <small>{care === "residence" ? "Résidence de retraite" : home ? "Propriétaire" : "Locataire · " + euros.format(rent) + "/mois"}</small>
          <button type="button" className="text-button hint" onClick={onInventory}>Voir mes objets et équipements</button>
          {onProperty && <button type="button" className="text-button hint" onClick={onProperty}>Gérer mes logements</button>}
        </div>
      </div>
    </section>
    <section aria-label="Patrimoine immobilier">
      <h4>Patrimoine immobilier</h4>
      {estate.length ? <ul className="life-estate">{estate.map(item => {
        const name = propertyName(item.home);
        return <li className="social-slot household-property" key={item.id}>
          <PropertyPhoto cell={item.home.listing ?? 4} title={name}/>
          <div><strong>{name}</strong><small>{item.status}</small>
            {item.home.remaining > 0 && <small>{item.home.remaining} mensualités de prêt restantes</small>}
          </div>
        </li>;
      })}</ul> : <p className="hint">Aucun bien immobilier détenu pour le moment.</p>}
    </section>
    <div className="actions">
      {onClothing && <button className="button outline" type="button" onClick={onClothing}>Penderie</button>}
      {onFurniture && <button className="button outline" type="button" onClick={onFurniture}>Mobilier</button>}
      <button className="button outline" type="button" onClick={onInventory}>Inventaire</button>
    </div>
  </>;
}
