import Link from "next/link";
import { SiteFaq } from "../../components/site-faq";
import { pageMetadata } from "../../lib/site";
import { faqGroups } from "../../lib/site-faq";

const description = "Comment jouer sans compte, retrouver sa partie, calculer son reste à vivre ou lancer un mini-jeu ? Les réponses sur le budget et le jeu de vie Chumchoo.";
export const metadata = pageMetadata("FAQ du budget, du jeu de vie et des mini-jeux", description, "/faq");

export default function FaqPage() {
  return <div className="wrap page">
    <header className="page-intro">
      <h1>Questions fréquentes sur Chumchoo</h1>
      <p className="lead">{description}</p>
    </header>
    <nav className="actions" aria-label="Thèmes des questions fréquentes">
      {faqGroups.map(group => <Link className="button outline" key={group.id} href={"#" + group.id}>{group.title}</Link>)}
    </nav>
    <SiteFaq/>
  </div>;
}
