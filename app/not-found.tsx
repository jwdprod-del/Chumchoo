import Link from "next/link";

export default function NotFound() {
  return <section className="wrap page"><h1>Page introuvable</h1><Link className="button primary" href="/">Retour à l’accueil</Link></section>;
}
