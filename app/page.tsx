import Link from "next/link";
import { HomeTour } from "../components/home-tour";
import { InstallChumchoo } from "../components/install-chumchoo";
import { SiteSearchSchema } from "../components/site-search-schema";
import { description, pageMetadata } from "../lib/site";

const features = [
  ["◎", "Construis ton budget", "Anticipe tes revenus, ton loyer, tes courses et ce qu’il te reste en fin de mois.", "/budget", "mint", "tour-budget"],
  ["↗", "Joue une autre vie", "Fais grandir un personnage fictif et vois où ses décisions le mènent.", "/jeu-de-vie", "lilac", "tour-life"],
  ["✓", "Organise ton quotidien", "Garde en tête tes courses, tes factures et les tâches de la semaine.", "/quotidien", "peach", "tour-daily"],
];

const title = "Simulateur de vie gratuit en ligne et budget";
export const metadata = { ...pageMetadata(title, description, "/"), title: { absolute: title + " | Chumchoo" } };

export default function Home() {
  return <div className="wrap">
    <SiteSearchSchema/>
    <section className="hero">
      <div>
        <p className="eyebrow"><span aria-hidden="true">✦</span> Simulateur de vie gratuit · Sans compte</p>
        <h1>Ta vie en solo.<br/><em>Fais le test.</em></h1>
        <p className="lead">Joue une autre vie en français dans ton navigateur, ou prépare ton premier appart avec le simulateur de budget. Le jeu et les outils sont gratuits à vie.</p>
        <div className="actions"><Link id="tour-simulation" className="button primary" href="/demarrer">Démarrer ma simulation <span aria-hidden="true">↗</span></Link><Link className="button outline" href="/jeu-de-vie">Jouer une autre vie</Link></div>
        <div className="actions"><HomeTour /><InstallChumchoo /></div>
      </div>
      <div className="hero-visual">
        <span className="orbit" aria-hidden="true">✳</span>
        <div className="budget-preview">
          <div className="preview-top"><span className="icon mint" aria-hidden="true">◎</span><div><strong>Mon premier budget</strong><small>Exemple · Un mois en solo</small></div></div>
          <div className="preview-total"><small>Reste à vivre</small><strong>240 €</strong></div>
          <div className="bar" aria-hidden="true"><i/><i/><i/></div>
          <div className="preview-bottom"><span>Revenus <strong>1 350 €</strong></span><span>Dépenses et épargne <strong>1 110 €</strong></span></div>
        </div>
        <div className="mini-card"><span aria-hidden="true">✦</span> Premier budget équilibré</div>
      </div>
    </section>
    <section className="section" aria-labelledby="try">
      <h2 id="try">Par quoi tu commences ?</h2>
      <div className="grid">{features.map(([symbol, title, copy, path, color, tourId]) => <Link className="card feature" key={path} href={path}><span className={"icon " + color} aria-hidden="true">{symbol}</span><h3 id={tourId}>{title}</h3><p>{copy}</p><span className="arrow" aria-hidden="true">↗</span></Link>)}</div>
    </section>
    <section className="section guide-strip"><div><h2>Tu aimes les jeux de vie à choix ?</h2><p>Découvre un jeu dans le style de BitLife, avec un budget mensuel, des métiers, des relations et des aventures à jouer dans ton navigateur.</p></div><Link className="button outline" href="/jeux-comme-bitlife">Découvrir le jeu</Link></section>
    <section className="section guide-strip"><div><h2>Les guides de l’autonomie</h2><p>Budget, premier logement et dépenses de tous les jours.</p></div><Link id="tour-guides" className="button outline" href="/guides">Lire les guides <span aria-hidden="true">↗</span></Link></section>
  </div>;
}
