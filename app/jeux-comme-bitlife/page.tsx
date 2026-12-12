import Link from "next/link";
import { pageMetadata } from "../../lib/site";

export const metadata = pageMetadata(
  "Un jeu comme BitLife, gratuit et en français",
  "Tu cherches une alternative à BitLife sur PC ou mobile ? Chumchoo est un simulateur de vie gratuit en français, jouable en ligne sans compte ni téléchargement.",
  "/jeux-comme-bitlife",
);

export default function GameDiscoveryPage() {
  return <article className="wrap page">
    <header className="page-intro">
      <h1>Tu cherches un jeu comme BitLife ?</h1>
      <p className="lead">Chumchoo est un simulateur de vie indépendant, gratuit et en français. Joue dans ton navigateur sur ordinateur ou mobile, sans compte ni téléchargement.</p>
      <Link className="button primary" href="/jeu-de-vie">Jouer gratuitement</Link>
    </header>
    <div className="prose">
      <section>
        <h2>Un jeu de vie à choix, de ton premier studio à la retraite</h2>
        <p>Ton personnage commence à 18 ans. Tu choisis comment équiper son logement, te déplacer et nouer des liens. Une décision fait avancer d’une semaine. Le bilan mensuel rassemble le salaire, les charges et les achats, pendant que les décisions et les imprévus modifient la suite de l’histoire.</p>
      </section>
      <section>
        <h2>Ce que tu peux faire dans Chumchoo</h2>
        <ul>
          <li><strong>Gérer son argent.</strong> Planifie les menus, compare les dépenses du foyer et décide si ton personnage peut financer des meubles, un véhicule ou un logement.</li>
          <li><strong>Changer de métier.</strong> Développe des compétences, prépare un permis ou une formation, puis compare le salaire et le trajet d’une offre.</li>
          <li><strong>Construire des relations.</strong> Rencontre des amis et des partenaires, entretiens les liens et réponds aux événements de famille.</li>
          <li><strong>Prendre soin du personnage.</strong> Le sommeil, l’énergie, la santé et le stress évoluent au fil de la partie.</li>
        </ul>
      </section>
      <section id="aventures">
        <h2>Des aventures et des mini-jeux pour des parties plus courtes</h2>
        <p>Dans le jeu de vie, l’espace aventures propose des quêtes avec des indices, des provisions et des objets qui ouvrent des passages. Si tu as seulement quelques minutes, les <Link href="/scenarios">mini-jeux de budget</Link> te placent directement dans un premier studio, une colocation ou face aux dépenses liées à un animal.</p>
      </section>
      <section>
        <h2>Jouer gratuitement sur PC, Mac ou mobile</h2>
        <p>Ouvre Chumchoo dans ton navigateur et tire un personnage au sort. Toute la gestion du personnage est gratuite à vie. Ta partie est sauvegardée dans le navigateur utilisé, ce qui te permet de la retrouver sur le même appareil.</p>
      </section>
    </div>
    <div className="actions">
      <Link className="button primary" href="/jeu-de-vie">Tirer un personnage et jouer</Link>
      <Link className="button outline" href="/faq">Voir les questions sur le jeu et le budget</Link>
    </div>
  </article>;
}
