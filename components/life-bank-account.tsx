import { banks } from "../lib/life-bank";
import { accountBank, adviserNames, bankPortrait, enforcementNames, type BankNotice, type Banking } from "../lib/life-bank-account";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { debtRescueOffer, rescueRate } from "../lib/life-debt-rescue";
import { savingsKinds, savingsProducts } from "../lib/life-savings";
import { LifeArt } from "./life-art";
import { WeekNotice } from "./life-week-notice";
import { euros } from "./use-local";

export function BankPortrait({ life, state, enforcement = false }: { life: Life; state: AdultLife; enforcement?: boolean }) {
  const portrait = bankPortrait(life, state, enforcement);
  return <div className="game-recruiter">
    <LifeArt sheet="banque" index={portrait} size="tile"/>
    <div><strong>{enforcement ? enforcementNames[portrait - 8] + " · Cabinet du Rivage" : adviserNames[portrait] + " · " + accountBank(state).name}</strong>
      <small>{enforcement ? "Recouvrement simulé" : "Compte courant simulé"}</small></div>
  </div>;
}

export function ChooseBank({ life, state, onChoose }: { life: Life; state: AdultLife; onChoose: (id: Banking["bank"]) => void }) {
  return <WeekNotice title="Ouvre ton premier compte bancaire" mandatory>
    <p>Choisis ta banque. Ton conseiller te contactera pour les placements, le suivi du solde et les alertes de découvert.</p>
    <div className="game-choices">{banks.map((bank, index) => <button key={bank.id} type="button" className="button outline" onClick={() => onChoose(bank.id)}>
      <LifeArt sheet="banque" index={index + 4 * Math.floor(bankPortrait(life, state) / 4)} size="tile"/>
      <span>{bank.name}<small className="game-choice-hint">Crédit classique jusqu’à {euros.format(bank.maximum)} · {(bank.rate * 100).toLocaleString("fr-FR")} % simulés</small></span>
    </button>)}</div>
  </WeekNotice>;
}

export function BankMessage({ life, state, notice, onRespond, onRescue }: {
  life: Life; state: AdultLife; notice: BankNotice;
  onRespond: (action: "dismiss" | "review" | "collect") => void;
  onRescue: () => void;
}) {
  const count = state.banking?.letters ?? 0;
  const title = notice === "investment" ? "Ton conseiller te propose un placement"
    : notice === "overdraft" ? "Ton découvert mérite un point budget"
    : notice === "agios" ? "Agios sur ton découvert"
    : notice === "letter" ? (["Première relance", "Deuxième relance", "Troisième relance"][count] ?? "Relance") + " de l’huissier"
    : "Saisie des biens";
  const recovery = notice === "overdraft" || notice === "agios" || notice === "letter" || notice === "seizure";
  const rescue = recovery && debtRescueOffer(life, state);
  return <WeekNotice title={title} mandatory>
    <BankPortrait life={life} state={state} enforcement={notice === "letter" || notice === "seizure"}/>
    <p>Solde du compte · <strong>{euros.format(life.cash)}</strong></p>
    {notice === "overdraft" && <p>Tu as atteint −3 000 €. Revois tes dépenses et regarde ce que tu peux transférer depuis ton épargne ou revendre.</p>}
    {notice === "agios" && <p>Chaque mois clôturé à −5 000 € ou moins génère des agios de 2 % du découvert dans le jeu. Si le solde reste à ce niveau, tu recevras trois relances avant une éventuelle saisie.</p>}
    {notice === "letter" && <p>{count === 2 ? "C’est la dernière relance avant saisie." : "Ton solde reste au seuil critique."} Repasse au-dessus de −5 000 € pour arrêter les relances. Répondre te laisse six semaines avant la suite. Ignorer la lettre t’en laisse quatre.</p>}
    {notice === "seizure" && <p>Les trois relances sont passées. La saisie peut toucher ton épargne, tes meubles, ton véhicule et tes biens immobiliers. Si le découvert reste à −5 000 € ou moins après la saisie, la partie se termine.</p>}
    {notice === "investment" && <ul>{savingsKinds.map(kind => {
      const product = savingsProducts[kind];
      return <li key={kind}><strong>{product.label}</strong> · {product.rate === null ? "cours variable" : (product.rate * 100).toLocaleString("fr-FR") + " % simulés/an"}. {product.risk}</li>;
    })}</ul>}
    <div className="week-notice-actions">
      <button className="button primary" onClick={() => onRespond("review")}>{notice === "investment" ? "Comparer les placements" : notice === "letter" ? "Répondre et ouvrir mon budget" : "Trouver une solution dans mon budget"}</button>
      <button className="button outline" onClick={() => onRespond(notice === "seizure" ? "collect" : "dismiss")}>{notice === "seizure" ? "Laisser la saisie s’appliquer" : notice === "letter" ? "Ignorer la relance" : "Plus tard"}</button>
    </div>
    {rescue && <details>
      <summary>Voir le crédit d’urgence</summary>
      <p>{euros.format(rescue.amount)} empruntés à {rescueRate * 100} % simulés/an sur {rescue.terms.remaining} mois. Mensualité de {euros.format(rescue.terms.payment)}. Total à rembourser de {euros.format(rescue.total)}.</p>
      <button type="button" className="button outline" onClick={onRescue}>Souscrire le crédit d’urgence</button>
    </details>}
  </WeekNotice>;
}
