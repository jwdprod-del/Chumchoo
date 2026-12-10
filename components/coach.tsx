"use client";
import Link from "next/link";
import { useState } from "react";

const topics = [
  { title: "Mon budget est dans le rouge", words: /budget|d[ée]pense|rouge|solde|argent/, answer: "Regarde d’abord quelles dépenses sont fixes ce mois-ci. Choisis ensuite une dépense que tu peux décaler, puis refais le calcul dans le simulateur.", link: "/budget", action: "Ouvrir mon budget" },
  { title: "Je prépare mon premier appart", words: /appart|logement|loyer|d[ée]m[ée]nag|studio/, answer: "Fais deux listes. Mets le loyer et les charges dans tes dépenses mensuelles. Mets le dépôt de garantie, l’installation et le déménagement dans ton budget de départ.", link: "/guides/premier-appartement", action: "Voir la liste pour mon premier appart" },
  { title: "J’ai du mal à m’organiser", words: /organis|t[âa]che|routine|m[ée]nage|courses/, answer: "Note une tâche courte que tu peux faire aujourd’hui. Pour les tâches qui reviennent, choisis un jour fixe dans la semaine et garde du temps libre.", link: "/quotidien", action: "Créer ma liste de tâches" },
];

export function Coach() {
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState<(typeof topics)[number] | null>();
  function ask(value: string) {
    setReply(topics.find(topic => topic.words.test(value.toLocaleLowerCase("fr"))) ?? null);
    setMessage("");
  }
  return <section className="card narrow">
    <h2>De quoi as-tu besoin ?</h2>
    <p>Le coach de test propose des conseils guidés. Tes questions restent sur cette page, dans ton navigateur.</p>
    <div className="actions">{topics.map(topic => <button key={topic.title} className="button outline" onClick={() => ask(topic.title)}>{topic.title}</button>)}</div>
    <form className="inline-form" onSubmit={event => { event.preventDefault(); if (message.trim()) ask(message); }}>
      <label>Ta question<input required maxLength={240} value={message} onChange={event => setMessage(event.target.value)} placeholder="Ex. Comment prévoir mon loyer ?"/></label>
      <button className="button primary">Demander</button>
    </form>
    <div aria-live="polite">
      {reply && <><p>{reply.answer}</p><Link href={reply.link}>{reply.action} ↗</Link></>}
      {reply === null && <p>Essaie une question sur ton budget, ton premier logement ou tes tâches de la semaine.</p>}
    </div>
  </section>;
}
