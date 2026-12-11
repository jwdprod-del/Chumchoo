"use client";

import { useEffect, useRef } from "react";
import { adultState } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { longState } from "../lib/life-long";
import { financeListing, marketListings, propertyName, propertySale, rentalListings, type PropertyAction } from "../lib/life-property";
import { euros } from "./use-local";

const money = (amount: number) => euros.format(amount);

export function PropertyPhoto({ cell, title }: { cell: number; title: string }) {
  const expansion = cell >= 12;
  const index = expansion ? cell - 12 : cell;
  return <div className={"property-photo" + (expansion ? " property-photo-expansion" : "")} role="img" aria-label={"Photo · " + title} style={{
    backgroundPosition: `${index % 4 * (100 / 3)}% ${Math.floor(index / 4) * (expansion ? 100 : 50)}%`,
  }}/>;
}

export function PropertyMarket({ life, onTrade, onClose }: {
  life: Life; onTrade: (action: PropertyAction) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const state = adultState(life);
  const { home, care, rental } = longState(state.long);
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
        <p className="hint">Tu peux continuer à comparer les annonces. Revends ton bien avant d’en acheter un autre.</p>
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
      <div className="property-grid">
        {marketListings(life, state).map(listing => {
          const plan = financeListing(life, state, listing);
          const locked = Boolean(home) || care === "residence";
          return <article className="card property-listing" key={listing.id}>
            <PropertyPhoto cell={listing.id} title={listing.title}/>
            <div className="property-details">
              <h3>{listing.title}</h3>
              <p>{listing.rooms} · {listing.area} m²</p>
              <p className="property-price">{money(listing.price)}</p>
              <p className="hint">Frais d’achat {money(plan.fees)} · Charges {money(listing.upkeep)}/mois</p>
              <p className="hint">Prêt sur {plan.months / 12} ans · {money(plan.payment)}/mois · {money(plan.loanUpfront)} à verser au départ</p>
              <div className="actions">
                <button className="button outline" disabled={locked || !plan.cashEligible} onClick={() => onTrade({ kind: "cash", id: listing.id })}
                  aria-label={"Acheter comptant · " + listing.title}>Comptant · {money(plan.cashPrice)}</button>
                <button className="button outline" disabled={locked || !plan.loanEligible} onClick={() => onTrade({ kind: "loan", id: listing.id })}
                  aria-label={"Acheter avec un prêt · " + listing.title}>Acheter avec un prêt</button>
              </div>
            </div>
          </article>;
        })}
      </div>
    </div>
  </dialog>;
}
