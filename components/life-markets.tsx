"use client";

import { useState } from "react";
import { furnitureCatalog, homeComfort } from "../lib/life-furniture";
import { travelCatalog } from "../lib/life-travel-market";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";

export function TravelMarket({ cash, booked, travelling, onReserve, onClose }: {
  cash: number; booked?: string; travelling: boolean; onReserve: (id: number) => void; onClose: () => void;
}) {
  const [tier, setTier] = useState("all");
  const plans = travelCatalog.filter(plan => tier === "all" || (tier === "low" ? plan.price < 500 : tier === "mid" ? plan.price >= 500 && plan.price < 1200 : plan.price >= 1200));
  return <GamePanel title="Agence de voyages" onClose={onClose}>
    <p>Deux semaines de séjour. Le prix couvre le transport, le logement et les dépenses sur place. Tu paies au départ.</p>
    {booked && <p className="hint">{travelling ? "Séjour en cours" : "Réservation actuelle"} · {booked}. {travelling ? "Tu pourras réserver au retour." : "Une nouvelle réservation remplace celle-ci."}</p>}
    <label className="market-filter">Budget du séjour
      <select value={tier} onChange={event => setTier(event.target.value)}>
        <option value="all">Toutes les destinations</option><option value="low">Moins de 500 €</option>
        <option value="mid">De 500 à 1 199 €</option><option value="premium">À partir de 1 200 €</option>
      </select>
    </label>
    <div className="game-vehicle-list">
      {plans.map(plan => <article className="card" key={plan.id}>
        <div className="travel-photo" aria-hidden="true" style={{ backgroundPosition: `${plan.photo % 5 * 25}% ${Math.floor(plan.photo / 5) * 100}%` }}/>
        <h3>{plan.name}</h3>
        <p>{plan.packageName} · <strong>{euros.format(plan.price)}</strong></p>
        <p className="hint">Au retour · Santé +{plan.recovery.health} · Sommeil +{plan.recovery.sleep} · Énergie +{plan.recovery.energy} · Nourriture +{plan.recovery.food}</p>
        <button type="button" className="button outline" disabled={travelling || cash - plan.price < -350} onClick={() => onReserve(plan.id)}>
          {cash - plan.price < -350 ? "Budget insuffisant" : "Réserver " + plan.name}
        </button>
      </article>)}
    </div>
  </GamePanel>;
}

export function FurnitureMarket({ cash, owned, inventory, onTrade, onShop, onClose }: {
  cash: number; owned: number[]; inventory: boolean; onTrade?: (id: number, selling: boolean) => void; onShop?: () => void; onClose: () => void;
}) {
  const [category, setCategory] = useState("");
  const categories = [...new Set(furnitureCatalog.map(item => item.category))];
  const items = furnitureCatalog.filter(item => inventory ? owned.includes(item.id) : !category || item.category === category);
  return <GamePanel title={inventory ? "Équipement de mon logement" : "Magasin de la maison"} onClose={onClose}>
    <p><strong>Confort du logement · {homeComfort(owned)}/100</strong></p>
    <p className="hint">Le meilleur équipement de chaque catégorie contribue au confort et améliore le bien-être au fil des semaines.</p>
    {onShop && <button className="button outline" type="button" onClick={onShop}>Ouvrir le magasin</button>}
    {!inventory && <label className="market-filter">Type d’équipement
      <select value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">Tous les équipements</option>
        {categories.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </label>}
    {!items.length && <p>Tu n’as encore acheté aucun équipement pour ton logement.</p>}
    <div className="game-vehicle-list">
      {items.map(item => <article key={item.id} className="card">
        <h3>{item.name}</h3>
        <p>Confort +{item.comfort} · {inventory ? "Revente" : "Prix"} {euros.format(inventory ? item.resale : item.price)}</p>
        {inventory ? onTrade && <button className="button outline" type="button" onClick={() => onTrade(item.id, true)}>Revendre {item.name}</button>
          : <button className="button outline" type="button" disabled={!onTrade || owned.includes(item.id) || cash < item.price} onClick={() => onTrade?.(item.id, false)}>
            {owned.includes(item.id) ? "Déjà chez toi" : cash < item.price ? "Budget insuffisant" : "Acheter " + item.name}
          </button>}
      </article>)}
    </div>
  </GamePanel>;
}
