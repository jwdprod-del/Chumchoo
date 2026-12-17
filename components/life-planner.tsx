"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { projectDefinitions, type Project } from "../lib/life-projects";
import {
  canCelebrate, canStartPlan, durationOf, isAwayPlan, journeyCountries, lodging, maxJourneyStops,
  planAchievement, planDefinitions, quotePlan, type AwayPlan, type JourneyLeg, type Plan, type PlanKind,
} from "../lib/life-planner";
import { weeksPerYear } from "../lib/life-calendar";
import { LifeArt } from "./life-art";
import { CountryFlag } from "./character-profile";
import { euros } from "./use-local";

const money = (value: number) => euros.format(value);
const term = (weeks: number) => weeks + (weeks === 1 ? " semaine" : " semaines");
const groups: { title: string; plans: PlanKind[] }[] = [
  { title: "Foyer et famille", plans: ["home", "wedding", "child"] },
  { title: "Permis et achats", plans: ["car", "carLicense", "motorcycleLicense", "jewelry"] },
  { title: "Voyages et pauses", plans: ["sabbatical", "travel", "abroad"] },
];

type PlannerActions = {
  onEdit: (kind: PlanKind, patch: Partial<Pick<Plan, "costs" | "checked" | "months" | "guests" | "weeks" | "legs">>) => void;
  onReserve: (kind: PlanKind, amount: number) => boolean;
  onDepart: (kind: AwayPlan) => void;
  onWedding: () => void;
  onRenew: (kind: AwayPlan | "wedding") => void;
  onGoal: (kind: "budget" | "career") => void;
  onLegacyDepart: () => void;
  onTool: (tool: "property" | "vehicles" | "career" | "budget") => void;
};

function ProjectRow({ title, icon, detail, children }: { title: string; icon: number; detail?: string; children: ReactNode }) {
  const [opened, setOpened] = useState(false);
  return <details className="planner-row" onToggle={event => {
    if (event.currentTarget.open && !opened) setOpened(true);
  }}>
    <summary>
      <LifeArt sheet="outils" size="tile" index={icon}/>
      <span><strong>{title}</strong>{detail && <small>{detail}</small>}</span>
      <span className="planner-chevron" aria-hidden="true">⌄</span>
    </summary>
    {opened && <div className="planner-content">{children}</div>}
  </details>;
}

function PlanNumber({ label, value, min = 0, max = 10000000, onChange, total }: {
  label: string; value: number; min?: number; max?: number; onChange?: (number: number) => void; total?: number;
}) {
  if (!onChange) return <div className="planner-field"><span>{label}</span><strong>{total === undefined ? value : money(total)}</strong></div>;
  return <label className="planner-field">
    <span>{label}{total !== undefined && <small>{money(total)}</small>}</span>
    <input key={value} type="number" min={min} max={max} step="1" defaultValue={value} onBlur={event => {
      const field = event.currentTarget;
      const parsed = field.valueAsNumber;
      if (Number.isInteger(parsed) && parsed >= min && parsed <= max) {
        if (parsed !== value) onChange(parsed);
      } else {
        field.value = String(value);
      }
    }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }}/>
  </label>;
}

function Itinerary({ life, kind, plan, onEdit }: { life: Life; kind: "travel" | "abroad"; plan: Plan; onEdit?: (patch: Partial<Plan>) => void }) {
  const [picked, setPicked] = useState("");
  const legs = plan.legs ?? [];
  const { trip } = quotePlan(life, kind, plan);
  if (!trip) return null;
  const full = legs.length >= Math.min(maxJourneyStops, trip.weeks);
  const added = new Set(legs.map(leg => leg.country));
  function add() {
    if (!picked || full || added.has(picked)) return;
    onEdit?.({ legs: [...legs, { country: picked, lodging: "hostel" }] });
    setPicked("");
  }
  return <section className="planner-itinerary" aria-label="Itinéraire et hébergements">
    <h5>Itinéraire et hébergements</h5>
    {kind === "travel" ? <PlanNumber label="Durée totale en semaines" value={trip.weeks} min={Math.max(1, legs.length)} max={weeksPerYear}
      onChange={onEdit && (weeks => onEdit({ weeks }))}/> : <p>{term(weeksPerYear)} dans le calendrier du jeu.</p>}
    {trip.stops.length ? <ol>{trip.stops.map((stop, index) => <li key={stop.country}>
      <div className="planner-stop-title"><CountryFlag country={stop.country}/> <strong>{stop.name}</strong> <small>{term(stop.weeks)}</small></div>
      {onEdit ? <>
        <label className="planner-field"><span>Hébergement · {stop.name}</span>
          <select value={stop.lodging} onChange={event => onEdit({ legs: legs.map((leg, position) => position === index ? { ...leg, lodging: event.target.value as JourneyLeg["lodging"] } : leg) })}>
            {(Object.keys(lodging) as JourneyLeg["lodging"][]).map(key => <option key={key} value={key}>{lodging[key].label}</option>)}
          </select>
        </label>
        <button type="button" className="planner-link" onClick={() => onEdit({ legs: legs.filter(leg => leg.country !== stop.country) })}>Retirer {stop.name}</button>
      </> : <p>{lodging[stop.lodging].label}</p>}
      <p className="hint">Hébergement {money(stop.lodgingCost)} ({money(stop.nightly)}/nuit) · Trajet {money(stop.transport)}</p>
    </li>)}</ol> : <p className="hint">Choisis un premier pays pour obtenir une estimation.</p>}
    {onEdit && !full && <div className="planner-add-stop">
      <label>Pays de destination<select value={picked} onChange={event => setPicked(event.target.value)}>
        <option value="">Choisir un pays</option>
        {journeyCountries.filter(country => !added.has(country.code)).map(country => <option key={country.code} value={country.code}>{country.name}</option>)}
      </select></label>
      <button type="button" className="planner-action" disabled={!picked} onClick={add}>Ajouter une étape</button>
    </div>}
    {onEdit && full && legs.length < maxJourneyStops && kind === "travel" && <p className="hint">Augmente la durée pour ajouter un autre pays.</p>}
    {legs.length > 1 && <p className="hint">Les semaines sont réparties entre les étapes dans l’ordre affiché. Tu choisis l’hébergement de chaque pays.</p>}
  </section>;
}

function ReserveForm({ balance, cash, onMove }: { balance: number; cash: number; onMove: (amount: number) => boolean }) {
  const [message, setMessage] = useState("");
  function transfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const direction = submitter?.value === "out" ? -1 : 1;
    const value = Number(new FormData(form).get("reserveAmount"));
    const success = onMove(value * direction);
    setMessage(success ? (direction > 0 ? "Épargne mise de côté." : "Épargne remise sur ton solde.") : "Montant indisponible.");
    if (success) form.reset();
  }
  return <form className="planner-reserve" onSubmit={transfer}>
    <label>Montant du transfert en euros<input name="reserveAmount" type="number" min="1" step="1" required placeholder="0"/></label>
    <div className="planner-controls">
      <button className="planner-action" type="submit" value="in" disabled={cash < 1}>Mettre de côté</button>
      <button className="planner-action secondary" type="submit" value="out" disabled={balance < 1}>Retirer</button>
    </div>
    {message && <small role="status">{message}</small>}
  </form>;
}

const milestones: Partial<Record<PlanKind, string>> = {
  home: "Bien immobilier détenu", wedding: "Mariage célébré", child: "Un enfant a rejoint le foyer",
  car: "Voiture en ta possession", carLicense: "Permis voiture obtenu", motorcycleLicense: "Permis moto obtenu",
  travel: "Voyage terminé", sabbatical: "Année sabbatique terminée", abroad: "Séjour d’un an terminé",
};

function ProgressList({ labels, marked }: { labels: readonly string[]; marked: number[] }) {
  return <ul className="planner-checklist">{labels.map((label, index) => <li key={label}>
    <span aria-hidden="true">{marked.includes(index) ? "✓" : "○"}</span>
    <span>{label}{marked.includes(index) && <span className="sr-only"> (étape validée)</span>}</span>
  </li>)}</ul>;
}

function PlannedProject({ life, adult, kind, actions }: { life: Life; adult: AdultLife; kind: PlanKind; actions?: PlannerActions }) {
  const plan = life.plans?.[kind] ?? {};
  const definition = planDefinitions[kind];
  const budget = quotePlan(life, kind, plan);
  const reserve = plan.reserve ?? 0;
  const remaining = Math.max(0, budget.total - reserve);
  const months = plan.months ?? 12;
  const checked = plan.checked ?? [];
  const completed = planAchievement(life, adult, kind, plan);
  const legacy = life.project?.kind === kind ? life.project : undefined;
  const edit = actions && !plan.timing && plan.completed === undefined ? (patch: Partial<Plan>) => actions.onEdit(kind, patch) : undefined;
  const timeAway = plan.timing && Math.max(0, plan.timing.ends - adult.week);
  const preparing = !!life.plans?.[kind];
  const legacyAway = kind === "abroad" && legacy?.abroadStarted !== undefined && !legacy.reached.includes(2);
  const projectHint = timeAway ? "En cours · " + term(timeAway) + " avant le retour"
    : completed ? milestones[kind] : preparing ? money(reserve) + " de côté · " + checked.length + "/" + definition.steps.length + " préparatifs" : undefined;
  return <ProjectRow title={definition.title} icon={definition.icon} detail={projectHint}>
    {edit && !preparing && <button className="planner-action secondary" type="button" onClick={() => edit({})}>Commencer les préparatifs</button>}
    {legacy && <ProgressList labels={projectDefinitions[legacy.kind].steps} marked={legacy.reached}/>}
    {legacyAway && <p className="hint">Séjour déjà commencé · {term(Math.max(0, weeksPerYear - (adult.week - legacy.abroadStarted!)))} avant le retour.</p>}
    {kind === "abroad" && legacy && legacy.abroadStarted === undefined && actions && !plan.timing &&
      <button type="button" className="planner-link" disabled={life.cash < 4000} onClick={actions.onLegacyDepart}>Lancer le séjour déjà prévu dans cette sauvegarde</button>}
    {kind === "wedding" && <PlanNumber label="Nombre d’invités" value={plan.guests ?? 35} max={1000} onChange={edit && (guests => edit({ guests }))}/>}
    {kind === "child" && adult.long?.arrival !== undefined && <p>Arrivée prévue dans {term(Math.max(0, adult.long.arrival - adult.week))}.</p>}
    {kind === "sabbatical" && <p>Une année sans salaire dans le jeu. Ton logement et tes dépenses habituelles continuent pendant la pause.</p>}
    {(kind === "travel" || kind === "abroad") && <Itinerary life={life} kind={kind} plan={plan} onEdit={edit}/>}
    <section className="planner-costs" aria-label="Budget prévisionnel">
      <h5>Budget prévisionnel du jeu</h5>
      {budget.lines.map(line => <PlanNumber key={line.key} label={line.label + " (€)"} value={line.unit} total={line.total}
        onChange={edit && (unit => edit({ costs: { ...plan.costs, [line.key]: unit } }))}/>)}
      {budget.trip && <dl className="planner-totals">
        <div><dt>Transports et retour</dt><dd>{money(budget.trip.transport)}</dd></div>
        <div><dt>Hébergements</dt><dd>{money(budget.trip.stay)}</dd></div>
        <div><dt>Repas et vie sur place</dt><dd>{money(budget.trip.daily)}</dd></div>
      </dl>}
      {budget.commitments > 0 && <p>Logement et charges habituelles à couvrir · {money(budget.commitments)}</p>}
      <dl className="planner-totals planner-budget-summary">
        <div><dt>Budget estimé</dt><dd>{money(budget.total)}</dd></div>
        <div><dt>Déjà mis de côté</dt><dd>{money(reserve)}</dd></div>
        <div><dt>Reste à mettre de côté</dt><dd>{money(remaining)}</dd></div>
      </dl>
      {edit && <>
        <PlanNumber label="Temps pour épargner en mois" min={1} max={120} value={months} onChange={value => edit({ months: value })}/>
        <p className="hint">À mettre de côté par mois · {money(Math.ceil(remaining / months))}</p>
      </>}
      {actions && !plan.timing && plan.completed === undefined && <ReserveForm balance={reserve} cash={life.cash} onMove={amount => actions.onReserve(kind, amount)}/>}
    </section>
    <section aria-label="Liste des préparatifs">
      <h5>Préparatifs</h5>
      <ul className="planner-checklist">{definition.steps.map((step, index) => <li key={step}><label>
        <input type="checkbox" checked={checked.includes(index)} disabled={!edit}
          onChange={event => edit?.({ checked: event.target.checked ? [...checked, index] : checked.filter(mark => mark !== index) })}/>{step}
      </label></li>)}</ul>
      {completed && milestones[kind] && <p className="planner-success">✓ {milestones[kind]}</p>}
    </section>
    {actions && kind === "home" && <button className="planner-action" type="button" onClick={() => actions.onTool("property")}>Voir les annonces immobilières</button>}
    {actions && (kind === "car" || kind === "carLicense" || kind === "motorcycleLicense") && <button className="planner-action"
      type="button" onClick={() => actions.onTool("vehicles")}>Ouvrir les véhicules et permis</button>}
    {actions && kind === "wedding" && !completed && <>
      <p className="hint">Fais ta demande depuis la fiche de ton ou ta partenaire. Une fois les fiançailles acceptées et le budget réuni, tu peux célébrer le mariage ici.</p>
      <button className="planner-action" type="button" disabled={!canCelebrate(life, adult, plan) || !preparing} onClick={actions.onWedding}>Célébrer le mariage</button>
    </>}
    {actions && isAwayPlan(kind) && !plan.timing && !legacyAway && <>
      <p className="hint">{kind === "sabbatical" ? "La réserve est remise sur ton solde pour payer les charges pendant la pause."
        : "Il faut un itinéraire et un budget disponible. Les frais du voyage sont débités au départ et la réserve d’imprévus reste sur ton solde."}</p>
      <button className="planner-action" type="button" disabled={!canStartPlan(life, adult, kind, plan) || !preparing} onClick={() => actions.onDepart(kind)}>
        {kind === "sabbatical" ? "Commencer mon année sabbatique" : "Confirmer le départ"}
      </button>
      {adult.week === 0 && <p className="hint">Le départ sera possible après ton installation.</p>}
      {adult.trip && <p className="hint">Un séjour est déjà prévu ou en cours.</p>}
    </>}
    {actions && isAwayPlan(kind) && completed &&
      <button className="planner-action secondary" type="button" onClick={() => actions.onRenew(kind)}>Préparer un nouveau séjour</button>}
    {actions && kind === "wedding" && plan.completed !== undefined && adult.social?.partner?.status !== "married" &&
      <button className="planner-action secondary" type="button" onClick={() => actions.onRenew(kind)}>Préparer un nouveau mariage</button>}
  </ProjectRow>;
}

const goals = [
  { kind: "budget", icon: 13, tool: "budget", label: "Ouvrir mon budget" },
  { kind: "career", icon: 1, tool: "career", label: "Voir les métiers et formations" },
] as const;

export function LifePlanner({ life, adult, actions }: { life: Life; adult: AdultLife; actions?: PlannerActions }) {
  return <div className="life-planner">
    {groups.map(group => <section key={group.title} className="planner-group">
      <h4>{group.title}</h4>
      {group.plans.map(kind => <PlannedProject key={kind} life={life} adult={adult} kind={kind} actions={actions}/>)}
    </section>)}
    <section className="planner-group"><h4>Budget et carrière</h4>
      {goals.map(({ kind, icon, tool, label }) => {
        const goal: Project | undefined = life.goals?.[kind] ?? (life.project?.kind === kind ? life.project : undefined);
        const definition = projectDefinitions[kind];
        return <ProjectRow key={kind} title={definition.title} icon={icon} detail={goal && goal.reached.length + "/" + definition.steps.length + " étapes prévues"}>
          <ProgressList labels={definition.steps} marked={goal?.reached ?? []}/>
          {actions && <div className="planner-controls">
            {!goal && <button className="planner-action" type="button" onClick={() => actions.onGoal(kind)}>Suivre cet objectif</button>}
            <button className="planner-action secondary" type="button" onClick={() => actions.onTool(tool)}>{label}</button>
          </div>}
        </ProjectRow>;
      })}
    </section>
  </div>;
}
