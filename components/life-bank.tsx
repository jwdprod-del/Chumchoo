import { useEffect, useRef, useState } from "react";
import { assessBank, banks, takeBankCredit } from "../lib/life-bank";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";

export function BankMarket({ life, state, onSave, onClose }: { life: Life; state: AdultLife; onSave: (life: Life) => void; onClose: () => void }) {
  const [amount, setAmount] = useState("1000");
  const [decision, setDecision] = useState<string>();
  const result = decision && assessBank(life, state, decision, Number(amount));
  const answer = useRef<HTMLElement>(null);
  useEffect(() => {
    if (decision) answer.current?.focus();
  }, [decision]);
  const locked = state.long?.bankCreditWeek === state.week;
  return <GamePanel title="Demander un crédit à la banque" onClose={onClose}>
    <label className="market-filter">Somme à emprunter
      <input type="number" min={200} max={6000} step={1} value={amount} onChange={event => { setAmount(event.target.value); setDecision(undefined); }}/>
    </label>
    {decision && <section ref={answer} tabIndex={-1} className="card" aria-live="polite">
      <h3>{result && !result.reason ? "Crédit accepté" : "Dossier refusé"}</h3>
      {!result ? <p>Vérifie le montant et le plafond de la banque choisie. Le minimum est de 200 €.</p> : <>
        <p>Disponible après charges · {euros.format(result.available)}/mois. Mensualité · {euros.format(result.terms.payment)} maximum.</p>
        {result.reason ? <p>{result.reason}</p> : <>
          <p>Montant total remboursé · {euros.format(result.total)}. Intérêts · {euros.format(result.total - Number(amount))}.</p>
          <button className="button primary" disabled={locked} onClick={() => onSave(takeBankCredit(life, state, decision, Number(amount)))}>
            {locked ? "Un crédit a déjà été signé cette semaine" : "Signer le crédit"}
          </button>
        </>}
      </>}
    </section>}
    <div className="game-vehicle-list">{banks.map((bank, index) => <article className="card" key={bank.id}>
      <div className="bank-photo" aria-hidden="true" style={{ backgroundPositionX: index * 50 + "%" }}/>
      <h3>{bank.name}</h3>
      <p>Taux annuel simulé {(100 * bank.rate).toLocaleString("fr-FR")}% · Jusqu’à {euros.format(bank.maximum)} · {bank.months} mois</p>
      <button className="button outline" onClick={() => setDecision(bank.id)}>Étudier mon dossier</button>
    </article>)}</div>
  </GamePanel>;
}
