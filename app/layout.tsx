import type { Metadata } from "next";
import Link from "next/link";
import { SiteAnalytics } from "../components/site-analytics";
import { Cookies } from "../components/cookies";
import { description, legalLinks, navigation, publicSearch, siteUrl } from "../lib/site";
import "flag-icons/css/flag-icons.min.css";
import "./style.css";

export const metadata: Metadata = {
  title: { default: "Chumchoo | Le simulateur de vie pour préparer ton autonomie", template: "%s | Chumchoo" },
  description,
  metadataBase: siteUrl,
  robots: { index: publicSearch, follow: publicSearch },
  openGraph: { type: "website", locale: "fr_FR", siteName: "Chumchoo", description },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>
    <a className="skip" href="#content">Aller au contenu</a>
    <header className="top"><div className="wrap header">
      <Link href="/" className="brand"><span className="brand-mark" aria-hidden="true" /> chumchoo<span className="dot">.</span></Link>
      <nav aria-label="Navigation principale">{navigation.map(([name, path]) => <Link key={path} href={path}>{name}</Link>)}</nav>
      <Link href="/compte" className="button account-link">Mon espace</Link>
    </div></header>
    <main id="content">{children}</main>
    <footer><div className="wrap footer">
      <Link href="/" className="brand"><span className="brand-mark" aria-hidden="true" /> chumchoo<span className="dot">.</span></Link>
      <nav aria-label="Liens de pied de page">{legalLinks.map(([name, path]) => <Link key={path} href={path}>{name}</Link>)}<Cookies /></nav>
    </div></footer>
    <SiteAnalytics/>
  </body></html>;
}
