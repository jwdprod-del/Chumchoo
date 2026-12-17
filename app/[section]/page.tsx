import { PlayerSpace } from "../../components/player-space";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Budget } from "../../components/budget";
import { Profile, Progress, Quiz, Scenarios, Tasks } from "../../components/life";
import { Coach } from "../../components/coach";
import { LifeGame } from "../../components/life-game";
import { ClearLocalData } from "../../components/test-settings";
import { SiteFaq } from "../../components/site-faq";
import { SiteSearchSchema } from "../../components/site-search-schema";
import { contactEmail, gameDescription, pageMetadata } from "../../lib/site";

const contact = contactEmail
  ? <a href={"mailto:" + contactEmail}>{contactEmail}</a>
  : <span>Adresse e-mail en cours de confirmation.</span>;
const links = (items: ReadonlyArray<readonly [string, string]>) => <div className="actions">{items.map(([name, path]) => <Link key={path} className="button outline" href={path}>{name} ↗</Link>)}</div>;

type Section = { title: string; description: string; content: ReactNode; index?: boolean };
const sections: Record<string, Section> = {
  demarrer: { title: "Prépare ta vie en autonomie", description: "Choisis ce que tu veux préparer, puis lance ta première simulation.", content: <Profile/> },
  profil: { title: "Mon profil", description: "Retrouve ton pseudo, ton avatar et ton projet sur ce navigateur.", content: <Profile/> },
  budget: { title: "Simulateur de budget mensuel gratuit", description: "Calcule ton reste à vivre après le loyer, les courses et l’épargne. Prépare le budget de ton premier appartement avec un simulateur gratuit, sans compte.", content: <>
    <Budget/><SiteFaq topic="budget"/>{links([["Voir toute la FAQ", "/faq"], ["Jouer aux mini-jeux de budget", "/scenarios"]])}
  </>, index: true },
  "jeu-de-vie": { title: "Jeu de simulation de vie gratuit en ligne", description: gameDescription, content: <>
    <SiteSearchSchema game/>
    <LifeGame/>
    <section className="game-extra section">
      <h2>Jouer une autre vie, de semaine en semaine</h2>
      <p>Crée un personnage dès 18 ans et accompagne-le au fil de sa vie. Choisis son logement, ses métiers et ses relations. Entre deux décisions, gère les courses, les factures et les imprévus, puis découvre ce que tes choix changent au mois suivant.</p>
      <p>Chumchoo se joue directement sur navigateur, en français et sans inscription. Garde ton personnage sur le même appareil ou tire une nouvelle vie et explore d’autres aventures.</p>
      {links([["Consulter le guide du jeu", "/guide-du-jeu"], ["Découvrir Chumchoo si tu aimes les jeux comme BitLife", "/jeux-comme-bitlife"], ["Essayer les mini-jeux", "/scenarios"], ["Questions fréquentes", "/faq"]])}
    </section>
  </>, index: true },
  scenarios: { title: "Mini-jeux de budget gratuits et scénarios de vie", description: "Joue à trois mini-jeux de budget en français. Équipe un studio, partage des dépenses en colocation ou prévois les frais d’un animal de compagnie.", content: <>
    <Scenarios/><SiteFaq topic="mini-jeux"/>{links([["Jouer au jeu de vie complet", "/jeu-de-vie"], ["Guide des mini-jeux", "/guide-du-jeu#mini-jeux"], ["Voir toute la FAQ", "/faq"]])}
  </>, index: true },
  quotidien: { title: "Organiser ses courses, factures et tâches", description: "Planifie tes courses, tes factures et les tâches de la semaine dans une liste à cocher.", content: <Tasks/>, index: true },
  quiz: { title: "Quiz du premier budget et du premier appartement", description: "Trois questions corrigées sur le premier logement. Teste tes réflexes sur le dépôt de garantie, les imprévus et le solde de fin de mois.", content: <><Quiz/>{links([["Essayer les mini-jeux de budget", "/scenarios"], ["Calculer mon budget", "/budget"]])}</>, index: true },
  coach: { title: "Mon coach", description: "Obtiens des pistes pour mieux gérer ton budget, ton installation et ton quotidien.", content: <Coach/> },
  progression: { title: "Ma progression", description: "Retrouve tes points et tes badges après les scénarios, le quiz et les tâches.", content: <Progress/> },
  communaute: { title: "La communauté Chumchoo", description: "Des défis d’autonomie à faire à ton rythme.", content: <section className="card narrow">
    <h2>Défi de la semaine</h2><p>Prépare trois repas pour la semaine et estime le coût total de tes courses. Compare-le ensuite avec le montant prévu dans ton budget.</p>
    {links([["Préparer mes tâches", "/quotidien"], ["Vérifier mon budget", "/budget"]])}
    <p className="hint">Les profils publics et les échanges entre membres sont en préparation.</p>
  </section> },
  compte: { title: "Mon espace", description: "Retrouve tes parties, ton profil et ta progression.", content: <PlayerSpace/> },
  gratuit: { title: "Accès gratuit à vie, sans abonnement", description: "Le jeu de vie, la gestion du personnage, les mini-jeux et les outils de budget de Chumchoo restent gratuits à vie et accessibles sans compte.", index: true, content: <section className="card narrow">
    <h2>Tout le jeu, dès la première partie</h2><p>La gestion du personnage, les aventures, les mini-jeux et les outils pour préparer ton budget restent gratuits à vie. Ouvre Chumchoo dans ton navigateur et commence directement, sans compte ni paiement.</p>
    {links([["Jouer une autre vie", "/jeu-de-vie"], ["Essayer les mini-jeux", "/scenarios"], ["Voir les conditions d’utilisation", "/conditions-utilisation"]])}
  </section> },
  contact: { title: "Contacter Chumchoo", description: "Pour une question sur le jeu, le budget ou tes données.", content: <section className="card narrow"><h2>Contact par e-mail</h2><p>{contact}</p>{links([["Questions fréquentes", "/faq"], ["Politique de confidentialité", "/confidentialite"]])}</section> },
  cookies: { title: "Politique de cookies", description: "Découvre ce qui est enregistré dans ton navigateur et comment modifier tes choix.", content: <div className="prose">
    <h2>Cookie de préférence</h2><p>Le cookie <code>chumchoo_consent_v2</code> mémorise ton choix sur ce navigateur pendant 180 jours. Avec ton accord, Vercel Web Analytics compte les visites sur les pages publiques de navigation. Les adresses envoyées excluent les paramètres et ancres de navigation. Tu peux retirer ton accord dans les paramètres cookies.</p>
    <h2>Stockage local</h2><p>Le stockage local conserve ton profil, tes montants, tes tâches, ta partie et ta progression jusqu’à leur suppression par toi ou ton navigateur. Il sert à reprendre tes activités sur cet appareil. Il mémorise aussi si tu as déjà répondu à l’invitation à la visite guidée.</p>
    <h2>Modifier ton choix</h2><p>Ouvre « Paramètres cookies » en bas de chaque page pour accepter, refuser ou retirer ton accord. Tu peux aussi effacer les cookies dans ton navigateur.</p>
    <ClearLocalData/>
  </div> },
  confidentialite: { title: "Politique de confidentialité", description: "Comment Chumchoo traite les données dans la version test.", content: <div className="prose">
    <h2>Ce que tu saisis</h2><p>Les données du profil de test, tes montants, tes tâches, ta partie de jeu et tes résultats sont enregistrés dans le navigateur pour retrouver ta simulation. Elles ne sont pas envoyées par ces fonctions à Chumchoo. Les questions du coach de test restent en mémoire sur sa page.</p>
    <h2>Durée et destinataires</h2><p>Les données locales restent sur l’appareil tant qu’elles ne sont pas effacées. Le cookie de préférence est conservé 180 jours. Le jeu fonctionne sans compte ni paiement. Le coach proposé sur le site fonctionne localement. Avec ton accord, Vercel Web Analytics mesure les visites sur des pages publiques. Tu peux modifier cet accord dans les paramètres cookies.</p>
    <h2>Météo près de toi</h2><p>Si tu actives la météo locale et autorises la localisation, le navigateur arrondit tes coordonnées avant de les envoyer à Chumchoo. La position approximative sert à obtenir les conditions actuelles auprès d’<a href="https://open-meteo.com/">Open-Meteo</a>. Elle ne fait pas partie de ton profil ni de ta sauvegarde. Tu peux couper la météo dans le bandeau du jeu.</p>
    <h2>Tes droits et ta maîtrise des données</h2><p>Tu peux modifier tes données dans les écrans de simulation et les effacer ci-dessous. Pour toute question ou demande relative à tes droits, passe par la page <Link href="/contact">Contact</Link>. Tu peux également adresser une réclamation à la <a href="https://www.cnil.fr/fr/adresser-une-plainte">CNIL</a>.</p>
    <ClearLocalData/>
    <h2>Compte et partage entre joueurs</h2><p>Si tu utilises un compte, Supabase héberge son identifiant et son adresse e-mail ainsi que les liens, les propositions de sorties et les cadeaux virtuels entre comptes liés. Le compte utilise un stockage de session dans ton navigateur. Si tu sauvegardes une partie dans un emplacement du compte, Supabase stocke une copie privée de cette partie, accessible depuis tes appareils connectés.</p>
    <p>En activant le partage, tes joueurs reliés peuvent voir le prénom ou pseudo choisi, le portrait, l’âge, la ville et le pays du personnage ainsi que les titres de ses huit événements les plus récents. Tu peux masquer cette fiche ou retirer un lien depuis ton espace. Les invitations sont à usage unique et expirent au bout de 48 heures.</p>
    <p>Les SMS et les propositions entre comptes associés sont stockés avec leur date et leur état de lecture ou de réponse. Les deux comptes associés peuvent lire leur conversation. Retirer un lien supprime les SMS échangés entre les deux comptes.</p>
  </div> },
  "conditions-utilisation": { title: "Conditions d’utilisation de Chumchoo", description: "Les conditions d’accès gratuit, les règles de sauvegarde et le rôle des simulations dans Chumchoo.", content: <div className="prose">
    <h2>Accès gratuit à vie</h2><p>Chumchoo propose le jeu de vie, la gestion complète du personnage, les mini-jeux et les outils de budget gratuitement à vie. Tu peux y accéder sans inscription, sans abonnement et sans paiement.</p>
    <h2>Simulations et montants fictifs</h2><p>Les salaires, crédits, locations et autres opérations du jeu concernent ton personnage. Les outils de budget donnent des estimations à partir des chiffres que tu saisis.</p>
    <h2>Sauvegardes de partie</h2><p>Ta progression en cours est enregistrée dans ton navigateur. Avec un compte, tu peux aussi sauvegarder jusqu’à dix parties et les reprendre sur un autre appareil. Effacer les données du site supprime les parties enregistrées uniquement dans ce navigateur.</p>
    <h2>Questions sur le service</h2><p>Consulte la <Link href="/faq">FAQ</Link>, la <Link href="/confidentialite">politique de confidentialité</Link> ou la page <Link href="/contact">Contact</Link>.</p>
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
