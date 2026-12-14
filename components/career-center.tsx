"use client";

import { birthdayLabel, birthDateAtWeek, durationLabel } from "../lib/life-calendar";
import { EmployerBadge } from "./life-employer";
import { LifeArt } from "./life-art";
import { workRecord } from "../lib/life-work-performance";
import { annualLeave } from "../lib/life-leave";
import { useEffect, useRef, useState } from "react";
import { commuteSummary } from "../lib/life-commute";
import { CommuteOverview } from "./life-commute";
import { adultState } from "../lib/life-adult";
import { canApply, careerState, planCareer, recommendedJobs, requiredLicense, requiredPractice, trainingFunding, vacancies } from "../lib/life-career";
import { disciplines, skillBonus } from "../lib/life-training";
import { licenses } from "../lib/life-vehicles";
import { employmentSectors, occupationById } from "../lib/life-career-catalog";
import type { Life } from "../lib/life-game";
import { euros } from "./use-local";

const money = (value: number) => euros.format(value);

export function CareerCenter({ life, onSave, onClose }: {
  life: Life; onSave: (life: Life, message: string) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const adult = adultState(life);
  const career = careerState(adult.career);
  const performance = workRecord(adult.workRecord);
  const recommended = recommendedJobs(life, adult);
  const [sector, setSector] = useState(recommended[0]?.role.sector ?? employmentSectors[0]);
  const [occupation, setOccupation] = useState("");
  const offers = vacancies(life, adult).filter(({ role }) => role.sector === sector);
  const selected = offers.find(({ role }) => role.id === occupation) ?? offers[0];
  const training = career.training && occupationById.get(career.training.occupation);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  function submit(plan: Parameters<typeof planCareer>[2], message: string) {
    const next = planCareer(life, adult, plan);
    if (next === life) {
      setError("Cette démarche ne peut pas être lancée dans ta situation actuelle.");
      return;
    }
    onSave(next, message);
  }

  return <dialog ref={dialog} className="month-dialog expense-review" aria-labelledby="career-title" onClose={onClose}>
    <header className="month-title">
      <p className="eyebrow">Vie professionnelle</p>
      <h2 id="career-title">Métiers et formations</h2>
      <p>Compare les postes et prépare ta reconversion sans faire avancer la semaine.</p>
    </header>
    <div className="expense-review-body">
      <LifeArt sheet="outils" index={1}/>
      {adult.work.status === "working" && <dl className="game-budget">
        <div><dt>Poste actuel</dt><dd>{life.job}</dd></div>
        <div><dt>Début du poste</dt><dd>{birthdayLabel(birthDateAtWeek(adult.jobStartedWeek ?? 0))} · {durationLabel(adult.week - (adult.jobStartedWeek ?? 0))}</dd></div>
        <div><dt>Trajet actuel</dt><dd><CommuteOverview life={life} state={adult}/></dd></div>
        <div><dt>Points au travail</dt><dd>{performance.merit}/100 · {performance.promotions} promotion(s)</dd></div>
        <div><dt>Suivi professionnel</dt><dd>{performance.faults} manquement(s) récent(s) · {performance.late} retard(s) · {performance.sick} absence(s) maladie</dd></div>
        {performance.warnedAt !== undefined && <div><dt>Avertissement actif</dt><dd>Quatre mois sans nouveau manquement pour l’effacer.</dd></div>}
      </dl>}
      {adult.work.status === "working" && <p className="hint">Les bonnes décisions et l’assiduité améliorent ta note et peuvent débloquer une promotion à partir de 76 points. Trois manquements récents déclenchent un avertissement. Un arrêt maladie signalé ne compte pas comme un manquement.</p>}
      {training && career.training && <p><strong>Formation en cours</strong> · {training.title} · {durationLabel(career.training.completeWeek - adult.week)} avant la fin</p>}
      {career.application && <p><strong>Candidature en cours</strong> · {career.application.offer.title} · {commuteSummary(life, adult.long, career.application.offer.workplace)}</p>}
      {career.qualifications.length > 0 && <p><strong>Qualifications obtenues</strong> · {career.qualifications.map(id => occupationById.get(id)?.title ?? id).join(", ")}</p>}
      {recommended.length > 0 && <section>
        <h3>Emplois accessibles selon tes compétences</h3>
        <div className="game-choices">
          {recommended.map(({ role, fit }) => <button key={role.id} className="button outline" type="button" onClick={() => {
            setSector(role.sector);
            setOccupation(role.id);
            setError("");
          }}><span><EmployerBadge occupation={role.id}/>{role.title}<small className="game-choice-hint">{fit.matches.map(({ discipline, points }) =>
            disciplines[discipline].label + " " + points).join(" · ")}</small></span></button>)}
        </div>
      </section>}
      <div className="expense-select">
        <label htmlFor="career-sector">Secteur</label>
        <select id="career-sector" value={sector} onChange={event => {
          setSector(event.target.value);
          setOccupation("");
          setError("");
        }}>{employmentSectors.map(label => <option key={label}>{label}</option>)}</select>
      </div>
      {selected && <>
        <div className="expense-select">
          <label htmlFor="career-job">Métier</label>
          <select id="career-job" value={selected.role.id} onChange={event => {
            setOccupation(event.target.value);
            setError("");
          }}>{offers.map(({ role, offer }) => <option key={role.id} value={role.id}>{role.title} · {commuteSummary(life, adult.long, offer.workplace)}</option>)}</select>
        </div>
        <JobDetails life={life} selected={selected} submit={submit}/>
      </>}
      {error && <p role="status">{error}</p>}
      <p className="hint">Les offres, salaires, qualifications et financements sont propres au jeu.</p>
    </div>
    <div className="expense-review-footer">
      <button className="button outline" onClick={() => dialog.current?.close()}>Fermer</button>
    </div>
  </dialog>;
}

function JobDetails({ life, selected, submit }: {
  life: Life; selected: ReturnType<typeof vacancies>[number];
  submit: (plan: Parameters<typeof planCareer>[2], message: string) => void;
}) {
  const adult = adultState(life);
  const career = careerState(adult.career);
  const { role, offer } = selected;
  const grant = trainingFunding(life, adult, role);
  const remainder = role.fee - grant;
  const qualified = career.qualifications.includes(role.id);
  const eligible = canApply(life, career, role, adult);
  const permit = requiredLicense(role);
  const practice = requiredPractice(role);
  return <>
    <EmployerBadge occupation={role.id}/>
    <dl className="game-budget">
      <div><dt>Poste proposé</dt><dd>{offer.title}</dd></div>
      <div><dt>Trajet depuis ton domicile</dt><dd>{commuteSummary(life, adult.long, offer.workplace)}</dd></div>
      <div><dt>Salaire net simulé</dt><dd>{money(offer.salary)}/mois</dd></div>
      <div><dt>Congés payés simulés</dt><dd>{annualLeave(role.id)} jours par an</dd></div>
      {adult.work.status === "working" && <div><dt>Salaire actuel</dt><dd>{money(life.pay + skillBonus(life.skills))}/mois</dd></div>}
    </dl>
    <button className="button primary" disabled={!eligible || Boolean(career.application)}
      onClick={() => submit({ kind: "application", occupation: role.id }, "Candidature envoyée. Réponse prévue dans deux semaines de jeu. Elle s’affichera automatiquement.")}>Postuler</button>
    {practice.map(({ discipline, level }) => <p key={discipline} className="hint">{disciplines[discipline].label} · {adult.practice?.levels[discipline] ?? 0}/{level} points requis</p>)}
    {!eligible && !practice.length && <p className="hint">{permit ? "Ce poste demande « " + licenses[permit].title + " », disponible dans les outils du jeu." : "Ce poste demande la qualification correspondante."}</p>}
    {!qualified && !permit && role.weeks > 0 && <section>
      <h3>Formation · {durationLabel(role.weeks)}</h3>
      <p>Tu peux garder ton emploi pendant la formation. Une qualification terminée reste acquise.</p>
      <p>Coût total {money(role.fee)}{grant > 0 && <> · aide possible {money(grant)} · reste à payer {money(remainder)}</>}</p>
      <div className="actions">
        {grant > 0 && <button className="button outline" disabled={Boolean(career.training)}
          onClick={() => submit({ kind: "training", occupation: role.id, funding: "grant" }, "Formation financée dans le jeu. Tu peux reprendre ta semaine.")}>Suivre avec l’aide</button>}
        <button className="button outline" disabled={Boolean(career.training)}
          onClick={() => submit({ kind: "training", occupation: role.id, funding: "self" }, "Formation payée avec tes fonds. Tu peux reprendre ta semaine.")}>Payer sur mes fonds</button>
      </div>
      {grant === 0 && <p className="hint">Aucune aide disponible pour cette inscription. Le jeu tient compte de ton emploi, de tes ressources et des aides déjà utilisées.</p>}
      {career.training && <p className="hint">Tu as déjà une formation en cours.</p>}
    </section>}
  </>;
}
