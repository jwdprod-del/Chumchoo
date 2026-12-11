"use client";

import { useEffect, useRef, useState } from "react";
import { adultState } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { longState } from "../lib/life-long";
import { financeListing, marketListings, propertyName, propertySale, rentalListings, type PropertyAction } from "../lib/life-property";
import { rentalApplicants } from "../lib/life-rentals";
import { euros } from "./use-local";

const money = (amount: number) => euros.format(amount);

export function PropertyPhoto({ cell, title }: { cell: number; title: string }) {
  const expansion = cell >= 12;
  const index = expansion ? cell - 12 : cell;
  return <span className={"property-photo" + (expansion ? " property-photo-expansion" : "")} role="img" aria-label={"Photo · " + title} style={{
    backgroundPosition: `${index % 4 * (100 / 3)}% ${Math.floor(index / 4) * (expansion ? 100 : 50)}%`,
  }}/>;
}

export function PropertyMarket({ life, onTrade, onTenant, onClose }: {
  life: Life; onTrade: (action: PropertyAction) => void; onTenant: (id: string, index?: number) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const state = adultState(life);
  const { home, care, rental, investments } = longState(state.long);
  const [buyToLet, setBuyToLet] = useState(false);
  const investment = Boolean(home) || buyToLet;
  const full = (investments?.length ?? 0) >= 5;
  const sale = home && propertySale(life, state, home);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return <dialog ref={dialog} className="month-dialog property-market" aria-labelledby="market-title" onClose={onClose}>
    <header className="month-title property-market-header">
      <div><h2 id="market-title">Annonces immobilières</h2><p>{life.city} et alentours · Réserve {money(life.cash)}</p></div>
      <button type="button" className="button outline" onClick={() => dialog.current?.close()}>Fermer</button>
    </header>
    <div className="property-market-body">
      {home && sale && <section className="card property-sale">
        <h3>Revendre · {propertyName(home)}</h3>
        <p>Prix {money(sale.price)} · Frais {money(sale.fees)} · Prêt à solder {money(sale.balance)}</p>
        <p><strong>{sale.gain < 0 ? "Reste à payer" : "Montant net reçu"} · {money(Math.abs(sale.gain))}</strong></p>
        {life.cash + sale.gain < 0 && <p className="hint">Il te manque {money(-(life.cash + sale.gain))} pour couvrir la vente.</p>}
        <button type="button" className="button primary" disabled={life.cash + sale.gain < 0} onClick={() => {
          if (window.confirm("Confirmer la vente ? Tu repasseras en location jusqu’à ton prochain achat, hors résidence de retraite.")) onTrade({ kind: "sell" });
        }}>Revendre mon bien</button>
        <button type="button" className="button outline" disabled={full} onClick={() => onTrade({ kind: "let-home" })}>Proposer ce logement à la location</button>
      </section>}
      {care === "residence" && <p className="hint">Tu peux consulter le marché depuis ta résidence de retraite.</p>}
      {!home && care !== "residence" && <section className="card property-sale">
        <h3>Locations adaptées à tes revenus</h3>
        <p className="hint">Loyer calculé avec tes revenus au moment de la signature · Installation {money(90)}</p>
        <div className="game-choices">
          {rentalListings(life, state).map(item => <button key={item.id} className="button outline"
            disabled={!item.eligible || life.cash < 90 || rental === item.title} onClick={() => onTrade({ kind: "rent", id: item.id })}>
            <span>{item.title}{!item.eligible && <small className="game-choice-hint">Plafond simulé dépassé</small>}</span><strong>{money(item.rent)}/mois</strong>
          </button>)}
        </div>
      </section>}
      {Boolean(investments?.length) && <section className="card property-sale">
        <h3>Mes biens à louer · {investments?.length}/5</h3>
        <div className="game-vehicle-list">{investments?.map(item => {
          const title = propertyName(item.home);
          const resale = propertySale(life, state, item.home);
          return <article className="card" key={item.id}>
            <PropertyPhoto cell={item.home.listing ?? 4} title={title}/>
            <h4>{title}</h4>
            <p className="hint">Entretien · {money(item.home.upkeep ?? 95)}/mois{item.home.remaining > 0 && " · Crédit · " + item.home.remaining + " mensualités"}</p>
            {item.tenant ? <p>{item.tenant.name} · {money(item.tenant.rent)}/mois{Boolean(item.arrears) && " · Impayés " + money(item.arrears ?? 0)}</p> : <>
              <p>Choisir un dossier de location</p>
              <div className="game-choices">
                {rentalApplicants(life, state, item).map((candidate, index) => <button key={candidate.name} className="button outline" onClick={() => onTenant(item.id, index)}>
                  <span>{candidate.name}<small className="game-choice-hint">Dossier {candidate.certainty >= 87 ? "solide" : candidate.certainty >= 75 ? "correct" : "moins stable"}</small></span><strong>{money(candidate.rent)}/mois</strong>
                </button>)}
              </div>
              <div className="actions">
                <button className="button outline" onClick={() => onTenant(item.id)}>Voir d’autres dossiers</button>
                {care !== "residence" && <button className="button outline" onClick={() => onTrade({ kind: "occupy", id: item.id })}>Habiter ce bien</button>}
              </div>
            </>}
            <button type="button" className="button outline" disabled={life.cash + resale.gain < 0} onClick={() => {
              if (window.confirm("Confirmer la vente de ce bien locatif ?")) onTrade({ kind: "sell-investment", id: item.id });
            }}>Revendre ce bien</button>
          </article>;
        })}</div>
      </section>}
      {home ? <p className="hint">Les prochains achats seront ajoutés à tes biens à louer. Tu peux ensuite choisir d’y habiter si le logement est libre.</p>
        : care !== "residence" && <label><input type="checkbox" checked={buyToLet} onChange={event => setBuyToLet(event.target.checked)}/> Acheter pour louer</label>}
      <div className="property-grid">
        {marketListings(life, state).map(listing => {
          const plan = financeListing(life, state, listing);
          const locked = investment ? full : care === "residence";
          return <article className="card property-listing" key={listing.id}>
            <PropertyPhoto cell={listing.id} title={listing.title}/>
            <div className="property-details">
              <h3>{listing.title}</h3>
              <p>{listing.rooms} · {listing.area} m²</p>
              <p className="property-price">{money(listing.price)}</p>
              <p className="hint">Frais d’achat {money(plan.fees)} · Charges {money(listing.upkeep)}/mois</p>
              <p className="hint">Prêt sur {plan.months / 12} ans · {money(plan.payment)}/mois · {money(plan.loanUpfront)} à verser au départ</p>
              <div className="actions">
                <button className="button outline" disabled={locked || !plan.cashEligible} onClick={() => onTrade({ kind: "cash", id: listing.id, investment })}
                  aria-label={"Acheter comptant · " + listing.title}>Comptant · {money(plan.cashPrice)}</button>
                <button className="button outline" disabled={locked || !plan.loanEligible} onClick={() => onTrade({ kind: "loan", id: listing.id, investment })}
                  aria-label={"Acheter avec un prêt · " + listing.title}>Acheter avec un prêt</button>
              </div>
            </div>
          </article>;
        })}
      </div>
    </div>
  </dialog>;
}
