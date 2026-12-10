import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Budget } from "../../components/budget";
import { Profile, Progress, Quiz, Scenarios, Tasks } from "../../components/life";
import { Coach } from "../../components/coach";
import { LifeGame } from "../../components/life-game";
import { ClearLocalData } from "../../components/test-settings";
import { contactEmail, pageMetadata } from "../../lib/site";

const contact = contactEmail
  ? <a href={"mailto:" + contactEmail}>{contactEmail}</a>
  : <span>Adresse e-mail en cours de confirmation.</span>;
const links = (items: ReadonlyArray<readonly [string, string]>) => <div className="actions">{items.map(([name, path]) => <Link key={path} className="button outline" href={path}>{name} ↗</Link>)}</div>;

const spaceLinks = (items: ReadonlyArray<readonly [string, string]>) => <ul className="space-links">
  {items.map(([name, path]) => <li key={path}><Link href={path}>{name}</Link></li>)}
</ul>;

type Section = { title: string; description: string; content: ReactNode; index?: boolean };
const sections: Record<string, Section> = {
  demarrer: { title: "Prépare ta vie en autonomie", description: "Choisis ce que tu veux préparer, puis lance ta première simulation.", content: <Profile/> },
  profil: { title: "Mon profil", description: "Retrouve ton pseudo, ton avatar et ton projet sur ce navigateur.", content: <Profile/> },
  budget: { title: "Mon premier budget", description: "Simule tes revenus et dépenses du mois pour savoir combien il te restera après le loyer, les courses et l’épargne.", content: <Budget/>, index: true },
  "jeu-de-vie": { title: "Joue une autre vie", description: "Un jeu de simulation de vie où tu fais grandir un personnage fictif, gères son salaire et ses factures à chaque fin de mois et réagis aux imprévus semaine après semaine.", content: <><LifeGame/><div className="game-extra">{links([["Essayer les scénarios courts", "/scenarios"]])}</div></>, index: true },
  scenarios: { title: "Et si c’était toi ?", description: "Teste tes décisions dans un premier studio, en colocation ou avec un animal de compagnie.", content: <Scenarios/>, index: true },
  quotidien: { title: "Ma vie quotidienne", description: "Planifie tes courses, tes factures et les tâches de la semaine dans une liste à cocher.", content: <Tasks/>, index: true },
  quiz: { title: "Le quiz du premier budget", description: "Trois questions pour vérifier tes réflexes avant ton installation.", content: <Quiz/> },
  coach: { title: "Mon coach", description: "Obtiens des pistes pour mieux gérer ton budget, ton installation et ton quotidien.", content: <Coach/> },
  progression: { title: "Ma progression", description: "Retrouve tes points et tes badges après les scénarios, le quiz et les tâches.", content: <Progress/> },
  communaute: { title: "La communauté Chumchoo", description: "Des défis d’autonomie à faire à ton rythme.", content: <section className="card narrow">
    <h2>Défi de la semaine</h2><p>Prépare trois repas pour la semaine et estime le coût total de tes courses. Compare-le ensuite avec le montant prévu dans ton budget.</p>
    {links([["Préparer mes tâches", "/quotidien"], ["Vérifier mon budget", "/budget"]])}
    <p className="hint">Les profils publics et les échanges entre membres sont en préparation.</p>
  </section> },
  compte: { title: "Mon espace", description: "Retrouve ta simulation, ta progression et les réglages de ton profil.", content: <div className="grid">
    <section className="card"><h2>Ma simulation</h2>{spaceLinks([["Mon profil", "/profil"], ["Ma progression", "/progression"], ["Mode jeu", "/jeu-de-vie"], ["Scénarios", "/scenarios"], ["Mon coach", "/coach"], ["Quiz", "/quiz"], ["Communauté", "/communaute"]])}</section>
    <section className="card"><h2>Mon compte</h2><p>Le compte en ligne sera disponible après la connexion du service d’authentification.</p>{spaceLinks([["Créer un compte", "/inscription"], ["Se connecter", "/connexion"]])}</section>
    <section className="card"><h2>Mon abonnement</h2><p>Tu utilises l’accès gratuit de la version test.</p>{spaceLinks([["Voir les offres", "/abonnement"], ["Gérer l’abonnement", "/mon-abonnement"]])}</section>
  </div> },
  inscription: { title: "Créer un compte", description: "Retrouve bientôt ton espace Chumchoo sur plusieurs appareils.", content: <section className="card narrow"><h2>Inscription en préparation</h2><p>Pour tester dès maintenant, crée ton profil local directement dans ton navigateur.</p>{links([["Créer mon profil de test", "/demarrer"], ["J’ai déjà un compte", "/connexion"], ["Confidentialité", "/confidentialite"]])}</section> },
  connexion: { title: "Se connecter", description: "Accède à ton espace Chumchoo.", content: <section className="card narrow"><h2>Connexion en ligne en préparation</h2><p>Tu peux accéder à ta simulation enregistrée sur ce navigateur.</p>{links([["Continuer sur cet appareil", "/compte"], ["Mot de passe oublié", "/mot-de-passe-oublie"]])}</section> },
  "mot-de-passe-oublie": { title: "Mot de passe oublié", description: "Retrouve ici le parcours de récupération du compte Chumchoo.", content: <section className="card narrow"><p>La récupération par e-mail sera disponible avec les comptes en ligne.</p>{links([["Retour à la connexion", "/connexion"]])}</section> },
  abonnement: { title: "Les offres Chumchoo", description: "Découvre l’accès gratuit et la formule Premium prévue.", content: <div className="grid offers">
    <section className="card"><h2>Gratuit</h2><p className="price">0 €</p><ul><li>Simulateur de budget et liste de tâches</li><li>Scénarios et quiz de découverte</li><li>Guides pratiques et progression locale</li></ul>{links([["Commencer gratuitement", "/demarrer"]])}</section>
    <section className="card premium"><h2>Premium</h2><p className="price">2,99 € <small>/ mois</small></p><p>Tarif indicatif · Offre en préparation</p><ul><li>Coach IA</li><li>Scénarios avancés</li><li>Mini-jeux en accès illimité</li></ul>{links([["Voir le récapitulatif", "/commande"]])}</section>
  </div> },
  commande: { title: "Récapitulatif Premium", description: "Aperçu du parcours d’abonnement dans la version test.", content: <section className="card narrow"><h2>Chumchoo Premium</h2><p className="price">2,99 € <small>/ mois, tarif indicatif</small></p><p>La commande ouvrira une fois le paiement disponible et l’offre définitive publiée. Aucun moyen de paiement n’est demandé ici.</p>{links([["Lire les CGV", "/cgv"], ["Retour aux offres", "/abonnement"]])}</section> },
  "mon-abonnement": { title: "Gérer mon abonnement", description: "Retrouve le statut de ta formule Chumchoo.", content: <section className="card narrow"><h2>Accès gratuit de test</h2><p>Aucun abonnement payant en cours. Les factures et la gestion du renouvellement et de la résiliation seront disponibles à l’ouverture du service payant.</p>{links([["Voir les offres", "/abonnement"]])}</section> },
  contact: { title: "Contacter Chumchoo", description: "Pour une question sur ton espace, tes données ou ton abonnement.", content: <section className="card narrow"><h2>Contact par e-mail</h2><p>{contact}</p>{links([["Politique de confidentialité", "/confidentialite"]])}</section> },
  cookies: { title: "Politique de cookies", description: "Découvre ce qui est enregistré dans ton navigateur et comment modifier tes choix.", content: <div className="prose">
    <h2>Cookie de préférence</h2><p>Le cookie <code>chumchoo_consent_v1</code> mémorise ton choix sur ce navigateur pendant 180 jours. La version test ne charge ni publicité ni mesure d’audience. Refuser les traceurs facultatifs laisse les simulations accessibles.</p>
    <h2>Stockage local</h2><p>Le stockage local conserve ton profil, tes montants, tes tâches, ta partie et ta progression jusqu’à leur suppression par toi ou ton navigateur. Il sert à reprendre tes activités sur cet appareil. Il mémorise aussi si tu as déjà répondu à l’invitation à la visite guidée.</p>
    <h2>Modifier ton choix</h2><p>Ouvre « Paramètres cookies » en bas de chaque page pour accepter, refuser ou retirer ton accord. Tu peux aussi effacer les cookies dans ton navigateur.</p>
    <ClearLocalData/>
  </div> },
  confidentialite: { title: "Politique de confidentialité", description: "Comment Chumchoo traite les données dans la version test.", content: <div className="prose">
    <h2>Ce que tu saisis</h2><p>Les données du profil de test, tes montants, tes tâches, ta partie de jeu et tes résultats sont enregistrés dans le navigateur pour retrouver ta simulation. Elles ne sont pas envoyées par ces fonctions à Chumchoo. Les questions du coach de test restent en mémoire sur sa page.</p>
    <h2>Durée et destinataires</h2><p>Les données locales restent sur l’appareil tant qu’elles ne sont pas effacées. Le cookie de préférence est conservé 180 jours. Les services de compte, de paiement et de coach IA en ligne ne sont pas actifs dans la version test.</p>
    <h2>Tes droits et ta maîtrise des données</h2><p>Tu peux modifier tes données dans les écrans de simulation et les effacer ci-dessous. Pour toute question ou demande relative à tes droits, passe par la page <Link href="/contact">Contact</Link>. Tu peux également adresser une réclamation à la <a href="https://www.cnil.fr/fr/adresser-une-plainte">CNIL</a>.</p>
    <ClearLocalData/>
    <h2>Avant l’ouverture des comptes</h2><p>Cette notice sera complétée avec l’identité et les coordonnées du responsable du traitement, les bases légales, les prestataires et leurs éventuels transferts, les durées de conservation et le parcours adapté aux mineurs.</p>
  </div> },
  cgv: { title: "Conditions générales de vente", description: "Projet de CGV pour le futur abonnement Chumchoo Premium.", content: <div className="prose">
    <h2>Version test</h2><p>Chumchoo met à disposition une simulation gratuite. L’écran Premium présente un abonnement indicatif. Il ne permet pas de conclure une commande ni d’effectuer un paiement.</p>
    <h2>Informations qui accompagneront l’offre</h2><p>La fiche d’abonnement indiquera les fonctionnalités incluses, le prix TTC, la période de facturation, les conditions de renouvellement, les moyens de paiement et la date d’accès au service.</p>
    <h2>Rétractation, résiliation et réclamations</h2><p>Avant l’ouverture des ventes, les CGV définitives préciseront le délai et le formulaire de rétractation applicables, le parcours de résiliation en ligne, la garantie légale applicable, le service de réclamation et le médiateur de la consommation compétent.</p>
    <h2>Identité du vendeur</h2><p>Les coordonnées et l’identification de l’éditeur seront renseignées avant toute vente. <Link href="/contact">Coordonnées de contact</Link>.</p>
  </div> },
};

type Props = { params: Promise<{ section: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(sections).map(section => ({ section })); }

function getSection(section: string) { return Object.hasOwn(sections, section) ? sections[section] : undefined; }

export async function generateMetadata({ params }: Props) {
  const { section } = await params;
  const page = getSection(section);
  return page && pageMetadata(page.title, page.description, "/" + section, page.index ?? false);
}

export default async function SectionPage({ params }: Props) {
  const page = getSection((await params).section);
  if (!page) notFound();
  return <div className="wrap page">
    <header className="page-intro"><h1>{page.title}</h1><p className="lead">{page.description}</p></header>
    {page.content}
  </div>;
}
