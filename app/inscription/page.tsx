import Link from "next/link";
import { PlayerConnections } from "../../components/player-connections";
import { pageMetadata } from "../../lib/site";

const description = "Crée ton compte gratuit pour relier ton espace à tes amis et leur proposer des sorties dans Chumchoo.";
export const metadata = pageMetadata("Créer un compte", description, "/inscription", false);

export default function SignupPage() {
  return <div className="wrap page">
    <div className="narrow">
      <header className="page-intro"><h1>Créer un compte Chumchoo</h1><p className="lead">{description}</p></header>
      <PlayerConnections signupPage/>
      <p className="actions"><Link href="/compte">J’ai déjà un compte</Link><Link href="/confidentialite">Confidentialité</Link></p>
    </div>
  </div>;
}
