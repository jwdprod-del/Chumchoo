import Link from "next/link";
import { guides } from "../../lib/guides";
import { pageMetadata } from "../../lib/site";

export const metadata = pageMetadata("Guides de l’autonomie", "Des guides pratiques pour préparer ton premier logement, ton budget mensuel et le calcul du reste à vivre.", "/guides");

export default function GuidesPage() {
  return <div className="wrap page"><h1>Les guides de l’autonomie</h1><div className="grid">
    <article className="card"><h2><Link href="/guide-du-jeu">Guide du jeu</Link></h2><p>Retrouve les fonctionnalités de Jouer une autre vie, les mini-jeux, les astuces et les dernières mises à jour.</p></article>
    {guides.map(guide => <article className="card" key={guide.slug}><h2><Link href={"/guides/" + guide.slug}>{guide.title}</Link></h2><p>{guide.description}</p></article>)}
  </div></div>;
}
