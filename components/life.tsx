"use client";
import { LifeArt } from "./life-art";
import Link from "next/link";
import { useState } from "react";
import { euros, keys, useLocal } from "./use-local";

const avatars = ["🌱", "🪁", "🪴", "🚲"];
const plans = ["Préparer mon départ", "M’installer en solo", "Vivre en colocation"];
const blankProfile = { alias: "", avatar: avatars[0], plan: plans[0] };
const starterTasks = [
  { id: "courses", title: "Préparer ma liste de courses", done: false },
  { id: "factures", title: "Vérifier mes prochaines factures", done: false },
  { id: "menage", title: "Planifier le ménage de la semaine", done: false },
  { id: "temps", title: "Garder du temps pour me reposer", done: false },
];

export function Profile() {
  const { value, save, ready, error } = useLocal(keys.profile, blankProfile);
  return <section className="card narrow">
    <fieldset disabled={!ready}><legend>Ton profil local</legend>
      <div className="fields">
        <label>Pseudo<input maxLength={28} autoComplete="off" value={value.alias} onChange={event => save({ ...value, alias: event.target.value })} placeholder="Ton pseudo"/></label>
        <label>Mon projet<select value={value.plan} onChange={event => save({ ...value, plan: event.target.value })}>{plans.map(plan => <option key={plan}>{plan}</option>)}</select></label>
      </div>
      <div className="actions avatar-list" aria-label="Choisir un avatar">{avatars.map((avatar, index) => <button key={avatar} type="button" className="button outline" aria-label={["Pousse", "Cerf-volant", "Plante", "Vélo"][index]} aria-pressed={value.avatar === avatar} onClick={() => save({ ...value, avatar })}>{avatar}</button>)}</div>
    </fieldset>
    {error && <p role="status">La sauvegarde locale est indisponible.</p>}
    <Link className="button primary" href={value.plan === plans[0] ? "/budget" : "/scenarios"}>Lancer mon parcours ↗</Link>
  </section>;
}

export function Tasks() {
  const { value: tasks, save, ready, error } = useLocal(keys.tasks, starterTasks);
  const [title, setTitle] = useState("");
  const done = tasks.filter(task => task.done).length;
  return <section className="card narrow">
    <h2>Ma liste de la semaine</h2>
    <p role="status">{done} sur {tasks.length} terminées</p>
    <ul className="check-list">{tasks.map(task => <li key={task.id}>
      <label><input type="checkbox" checked={task.done} disabled={!ready} onChange={event => save(tasks.map(item => item.id === task.id ? { ...item, done: event.target.checked } : item))}/><span>{task.title}</span></label>
      <button type="button" disabled={!ready} className="text-button" aria-label={"Supprimer " + task.title} onClick={() => save(tasks.filter(item => item.id !== task.id))}>Supprimer</button>
    </li>)}</ul>
    <form className="inline-form" onSubmit={event => {
      event.preventDefault();
      if (!title.trim() || tasks.length >= 100) return;
      save([...tasks, { id: crypto.randomUUID(), title: title.trim(), done: false }]);
      setTitle("");
    }}>
      <label>Nouvelle tâche<input value={title} onChange={event => setTitle(event.target.value)} maxLength={80} required placeholder="Ex. préparer les repas"/></label>
      <button className="button primary" disabled={!ready || tasks.length >= 100}>Ajouter</button>
    </form>
    {tasks.length >= 100 && <p className="hint">Ta liste a atteint 100 tâches. Supprime une tâche pour en ajouter une autre.</p>}
    {error && <p role="status">La sauvegarde locale est indisponible.</p>}
  </section>;
}

const scenarios = [
  { id: "studio", title: "Mon premier studio", start: 310, steps: [
    { prompt: "Tu dois équiper ta cuisine. Quel est ton plan ?", choices: [
      { label: "Acheter l’essentiel d’occasion", budget: -70, comfort: 1, feedback: "Tu gardes de la marge pour les autres dépenses d’installation." },
      { label: "Acheter tout le lot neuf", budget: -195, comfort: 2, feedback: "Tu gagnes du temps et du confort, avec moins de marge ce mois-ci." },
    ] },
    { prompt: "Une facture imprévue de 120 € arrive. Comment l’absorbes-tu ?", choices: [
      { label: "Payer et décaler une sortie prévue de 45 €", budget: -75, comfort: -1, feedback: "Décaler la sortie réduit l’impact de la facture sur le mois." },
      { label: "Payer et garder la sortie", budget: -120, comfort: 1, feedback: "Tu gardes ta sortie. Vérifie que le solde couvre toutes les dépenses restantes." },
    ] },
  ] },
  { id: "colocation", title: "La vie en colocation", start: 225, steps: [
    { prompt: "Les courses communes reviennent plus cher que prévu.", choices: [
      { label: "Faire une liste et choisir un plafond ensemble", budget: -40, comfort: 2, feedback: "Un plafond commun rend les dépenses plus faciles à suivre." },
      { label: "Continuer et partager le ticket à la fin", budget: -75, comfort: 1, feedback: "C’est rapide aujourd’hui, mais vous connaissez moins bien votre budget." },
    ] },
    { prompt: "L’aspirateur tombe en panne.", choices: [
      { label: "Prendre un appareil reconditionné à plusieurs", budget: -28, comfort: 1, feedback: "Tu limites ta part et l’appartement reste équipé." },
      { label: "Avancer seul le prix d’un appareil neuf", budget: -160, comfort: 2, feedback: "Tu résous le problème vite, mais l’avance réduit ton reste à vivre." },
    ] },
  ] },
  { id: "animal", title: "Prévoir un budget pour mon animal", start: 210, steps: [
    { prompt: "Tu anticipes les dépenses régulières de ton chat.", choices: [
      { label: "Mettre de côté la nourriture, la litière et une réserve", budget: -50, comfort: 2, feedback: "Sur ton solde disponible, tu réserves 45 € pour une dépense vétérinaire. Ils seront déduits quand tu les dépenses." },
      { label: "Prévoir la nourriture et la litière", budget: -50, comfort: 0, feedback: "Ton budget courant tient, mais la dépense imprévue dépendra du solde disponible." },
    ] },
    { prompt: "La consultation vétérinaire coûte 140 €.", choices: [
      { label: "Utiliser ta réserve si tu en as prévu une", budget: -140, comfort: 2, feedback: "Une réserve peut absorber une partie du coût de la visite." },
      { label: "Payer et décaler un achat personnel de 35 €", budget: -105, comfort: 0, feedback: "Reporter ton achat limite le creux de trésorerie." },
    ] },
  ] },
];

export function Scenarios() {
  const progress = useLocal<string[]>(keys.games, []);
  const [id, setId] = useState("");
  const [choices, setChoices] = useState<number[]>([]);
  const scenario = scenarios.find(item => item.id === id);
  const next = scenario?.steps[choices.length];
  const selected = scenario ? choices.map((choice, index) => scenario.steps[index].choices[choice]) : [];
  const outcome = selected.reduce((total, choice) => total + choice.budget, scenario?.start ?? 0);
  const comfort = selected.reduce((total, choice) => total + choice.comfort, 0);
  function open(scenarioId: string) { setId(scenarioId); setChoices([]); }
  return <>
    <div className="grid">{scenarios.map((item, index) => <article className="card" key={item.id}>
      <LifeArt sheet="outils" index={[2, 8, 5][index]}/>
      <h2>{item.title}</h2><p>{euros.format(item.start)} disponibles au départ</p>
      <button className="button outline" aria-pressed={id === item.id} onClick={() => open(item.id)} disabled={!progress.ready}>{progress.value.includes(item.id) ? "Rejouer" : "Jouer"}<span className="sr-only"> {item.title}</span></button>
    </article>)}</div>
    {scenario && <section className="card play" aria-labelledby="scenario-title">
      <h2 id="scenario-title">{scenario.title}</h2>
      <p role="status">Solde simulé · <strong>{euros.format(outcome)}</strong></p>
      {selected.length > 0 && <p aria-live="polite">{selected.at(-1)?.feedback}</p>}
      {next ? <><h3>{next.prompt}</h3><div className="actions">{next.choices.map((choice, index) => <button key={choice.label} className="button outline" onClick={() => {
        setChoices([...choices, index]);
        if (choices.length + 1 === scenario.steps.length && !progress.value.includes(id)) progress.save([...progress.value, id]);
      }}>{choice.label}</button>)}</div></> : <>
        <h3>{outcome < 0 ? "Ton budget est déficitaire" : "Ton budget reste équilibré"}</h3>
        <p>Points de confort · {comfort}</p>
        <Link href="/progression" className="button primary">Voir ma progression ↗</Link>
      </>}
      {progress.error && <p role="status">La sauvegarde locale est indisponible.</p>}
    </section>}
  </>;
}

const questions = [
  { title: "À quel moment faut-il prévoir le dépôt de garantie ?", choices: ["À l’entrée dans le logement", "Tous les mois", "Au premier renouvellement"], correct: 0, why: "Prévois-le parmi les dépenses d’installation, avec le premier loyer." },
  { title: "À quoi sert une réserve pour les imprévus ?", choices: ["À remplacer tous tes revenus", "À absorber une dépense inattendue", "À masquer les dépenses fixes"], correct: 1, why: "La réserve rend une dépense inhabituelle plus facile à absorber." },
  { title: "Que soustraire pour calculer le solde de ton mois ?", choices: ["Les courses uniquement", "L’épargne uniquement", "Les dépenses et l’épargne prévues"], correct: 2, why: "Tout montant prévu compte, même s’il part vers un compte d’épargne." },
];

export function Quiz() {
  const score = useLocal(keys.quiz, 0);
  const [answers, setAnswers] = useState<number[]>([]);
  const question = questions[answers.length];
  const points = answers.filter((answer, index) => answer === questions[index].correct).length;
  return <section className="card narrow">
    <p role="status">{answers.length} sur {questions.length} réponses · {points} bonnes réponses</p>
    {answers.length > 0 && <p aria-live="polite">{answers.at(-1) === questions[answers.length - 1].correct ? "Bonne réponse. " : ""}{questions[answers.length - 1].why}</p>}
    {question ? <><h2>{question.title}</h2><div className="actions">{question.choices.map((choice, index) => <button className="button outline" key={choice} disabled={!score.ready} onClick={() => {
      const next = [...answers, index];
      setAnswers(next);
      if (next.length === questions.length) {
        const highest = Math.max(score.value, points + Number(index === question.correct));
        score.save(highest);
      }
    }}>{choice}</button>)}</div></> : <button className="button primary" onClick={() => setAnswers([])}>Rejouer</button>}
  </section>;
}

export function Progress() {
  const games = useLocal<string[]>(keys.games, []);
  const quiz = useLocal(keys.quiz, 0);
  const tasks = useLocal(keys.tasks, starterTasks);
  const done = tasks.value.filter(task => task.done).length;
  const xp = games.value.length * 30 + quiz.value * 10 + Math.min(done, 10) * 5;
  const badges = [
    { name: "Première simulation", count: games.value.length, goal: 1, link: "/scenarios" },
    { name: "As du quiz", count: quiz.value, goal: 3, link: "/quiz" },
    { name: "Routine lancée", count: done, goal: 3, link: "/quotidien" },
  ];
  return <section className="card narrow">
    <h2>Niveau {1 + Math.floor(xp / 50)} · {xp} XP</h2><progress max={50} value={xp % 50} aria-label="Progression vers le niveau suivant"/>
    <ul className="check-list">{badges.map(badge => <li key={badge.name}><Link href={badge.link}>{badge.name}</Link><span>{badge.count >= badge.goal ? "Obtenu" : badge.count + " / " + badge.goal}</span></li>)}</ul>
  </section>;
}
