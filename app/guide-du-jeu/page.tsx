import Link from "next/link";
import { gameGuide, gameUpdates } from "../../lib/game-guide";
import { pageMetadata } from "../../lib/site";

const description = "Retrouve les commandes, les possibilités et les astuces de Jouer une autre vie et des mini-jeux Chumchoo.";
export const metadata = pageMetadata("Guide du jeu et nouveautés", description, "/guide-du-jeu");

export default function GameGuidePage() {
  return <div className="wrap page">
    <header className="page-intro">
      <h1>Guide du jeu</h1>
      <p className="lead">Tu veux savoir comment trouver un job, adopter un animal ou faire durer ton budget ? Ouvre le sujet qui t’intéresse.</p>
      <div className="actions">
        <Link className="button primary" href="/jeu-de-vie">Jouer une autre vie</Link>
        <a className="button outline" href="#nouveautes">Voir les nouveautés</a>
      </div>
    </header>
    <nav className="game-guide-index" aria-label="Thèmes du guide">
      <ul>{gameGuide.map(section => <li key={section.id}><a href={"#" + section.id}>{section.title}</a></li>)}</ul>
    </nav>
    <div className="game-guide-topics">
      {gameGuide.map(section => <section id={section.id} className="card game-guide-topic" aria-labelledby={section.id + "-title"} key={section.id}>
        <h2 id={section.id + "-title"}>{section.title}</h2>
        <p>{section.description}</p>
        <details>
          <summary>{section.openLabel}</summary>
          <ul>{section.features.map(([label, text]) => <li key={label}><strong>{label}.</strong> {text}</li>)}</ul>
          <p className="game-guide-tip"><strong>Astuce.</strong> {section.tip}</p>
          {"link" in section && <Link className="button outline" href={section.link}>Lancer les mini-jeux</Link>}
        </details>
      </section>)}
    </div>
    <section className="section" id="nouveautes">
      <h2>Nouveautés du jeu</h2>
      {gameUpdates.map(update => <article className="card game-guide-topic" key={update.date}>
        <time dateTime={update.date}>{update.label}</time>
        <h3>{update.title}</h3>
        <ul>{update.changes.map(change => <li key={change}>{change}</li>)}</ul>
      </article>)}
    </section>
  </div>;
}
