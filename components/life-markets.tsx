"use client";

import { LifeArt } from "./life-art";
import { useState, type ReactNode } from "react";
import { giftDetails, type ReceivedGift } from "../lib/life-birthday-gifts";
import { GiftImage } from "./life-gifts";
import { garmentStatus, garmentRepairLimit, garmentRepairPrice, repairWardrobe, clothingCatalog, furnitureCatalog, furnitureCredit, furnitureOnCredit, homeComfort } from "../lib/life-furniture";
import type { LongLife } from "../lib/life-long";
import type { PersonalLoan } from "../lib/life-support";
import { travelCatalog } from "../lib/life-travel-market";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";
import { NewItemsBadge } from "./character-profile";
import { equipmentKey, giftSection, inventorySections, ownedEquipmentIn, receivedKey, type InventoryKey, type InventorySection } from "../lib/life-inventory";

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
        {cash - plan.price < 0 && <p className="hint">Solde estimé après paiement · {euros.format(cash - plan.price)}</p>}
        <p className="hint">Au retour · Santé +{plan.recovery.food} · Sommeil +{plan.recovery.sleep} · Énergie +{plan.recovery.energy} · Bien-être +{plan.recovery.health}</p>
        <button type="button" className="button outline" disabled={travelling} onClick={() => onReserve(plan.id)}>
          Réserver {plan.name}
        </button>
      </article>)}
    </div>
  </GamePanel>;
}

function EquipmentImage({ id }: { id: number }) {
  const item = furnitureCatalog[id];
  if (!item) return null;
  if (item.sprite !== undefined) return <div className="furniture-photo clothing-photo" aria-hidden="true" style={{
    backgroundPosition: String(item.sprite % 4 * (100 / 3)) + "% " + String(Math.floor(item.sprite / 4) * 25) + "%",
  }}/>;
  return id < 28 ? <div className="furniture-photo" aria-hidden="true" style={{
    backgroundPosition: String(id % 4 * (100 / 3)) + "% " + String(Math.floor(id / 4) * (100 / 6)) + "%",
  }}/> : <LifeArt sheet="inventaire" index={id - 28}/>;
}

export function ReceivedGiftThumbnail({ kind, id }: Pick<ReceivedGift, "kind" | "id">) {
  return <div className="gift-thumbnail">
    {kind === "gift" ? <GiftImage id={id}/> : <EquipmentImage id={id}/>}
  </div>;
}

function InventoryItem({ name, thumbnail, unread, onConsult, children, action }: {
  name: string; thumbnail: ReactNode; unread: boolean; onConsult: () => void; children: ReactNode; action?: ReactNode;
}) {
  return <article className="card inventory-item">
    {thumbnail}
    <div>
      <details className="inventory-item-details" onToggle={event => {
        if (event.currentTarget.open && unread) onConsult();
      }}>
        <summary>{name} <NewItemsBadge count={unread ? 1 : 0}/></summary>
        <div className="inventory-item-content">{children}</div>
      </details>
      {action && <div className="inventory-item-action">{action}</div>}
    </div>
  </article>;
}

export function FurnitureMarket({ cash, owned, loans, clothing, wardrobe, initialSection, received = [], unread, counts, onConsult, onTrade, onRepair, onSellGift, onShop, onClothingShop, onVehicles, onClose }: {
  initialSection?: InventorySection; wardrobe?: LongLife; onRepair?: () => void; clothing?: boolean; received?: ReceivedGift[]; onVehicles?: () => void; onSellGift?: (key: string) => void;
  unread: ReadonlySet<InventoryKey>; counts: Record<InventorySection, number>; onConsult: (keys: InventoryKey[]) => void;
  cash: number; owned: number[]; loans?: PersonalLoan[]; onTrade?: (id: number, mode: "cash" | "loan" | "sell") => void; onShop?: () => void; onClothingShop?: () => void; onClose: () => void;
}) {
  const [category, setCategory] = useState("");
  const [inventorySection, setInventorySection] = useState<InventorySection>(initialSection ?? "objects");
  const inventory = initialSection !== undefined;
  const inWardrobe = inventory && inventorySection === "wardrobe";
  const displayedGifts = received.filter(gift => inventorySection === giftSection(gift));
  const catalog = clothing ? clothingCatalog : furnitureCatalog;
  const categories = [...new Set(catalog.flatMap(item => clothing ? item.tier ?? [] : item.category))];
  const items = inventory ? ownedEquipmentIn(owned, inventorySection)
    : catalog.filter(item => !category || (clothing ? item.tier : item.category) === category);
  const visibleUnread = [...displayedGifts.map(receivedKey), ...items.map(item => equipmentKey(item.id))].filter(key => unread.has(key));
  return <GamePanel title={inventory ? "Mes objets et équipements" : clothing ? "Boutique de vêtements" : "Magasin de la maison"} onClose={onClose}>
    {inventory && <div className="gift-shelves" role="group" aria-label="Rubriques du logement">
      {(Object.keys(inventorySections) as InventorySection[]).map(section => <button key={section} className="button outline inventory-badged-button"
        type="button" aria-pressed={inventorySection === section} onClick={() => setInventorySection(section)}>
        {inventorySections[section]} <NewItemsBadge count={counts[section]}/>
      </button>)}
    </div>}
    {inWardrobe ? <h3>Penderie</h3> : clothing ? <p>Les vêtements achetés remettent ta tenue en état. Tu peux les revendre depuis la penderie de ton logement.</p> : <>
      <p><strong>Confort du logement · {homeComfort(owned)}/100</strong></p>
      <p className="hint">Le meilleur équipement de chaque catégorie contribue au confort et améliore le bien-être au fil des semaines.</p>
    </>}
    {inventory && visibleUnread.length > 0 && <button className="text-button inventory-clear" type="button" onClick={() => onConsult(visibleUnread)}>
      Marquer les nouveautés de cette rubrique comme vues
    </button>}
    <div className="actions">
      {inWardrobe
        ? onClothingShop && <button className="button outline" type="button" onClick={onClothingShop}>Boutique de vêtements</button>
        : <>
          {onShop && <button className="button outline" type="button" onClick={onShop}>Ouvrir le magasin</button>}
          {onVehicles && <button className="button outline" type="button" onClick={onVehicles}>Gérer mon véhicule</button>}
        </>}
      {(inWardrobe || clothing) && onRepair && wardrobe && repairWardrobe(wardrobe) &&
        <button className="button outline" type="button" onClick={onRepair}>Réparer les vêtements · {euros.format(garmentRepairPrice)}</button>}
    </div>
    {!inventory && <label className="market-filter">{clothing ? "Gamme de vêtements" : "Type d’équipement"}
      <select value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">{clothing ? "Toutes les gammes" : "Tous les équipements"}</option>
        {categories.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </label>}
    {inventory && displayedGifts.length > 0 && <section>
      <h3>Cadeaux reçus</h3>
      <div className="game-vehicle-list">{displayedGifts.map(gift => {
        const details = giftDetails(gift);
        if (!details) return null;
        const key = receivedKey(gift);
        return <InventoryItem key={key} name={details.name} thumbnail={<ReceivedGiftThumbnail kind={gift.kind} id={gift.id}/>}
          unread={unread.has(key)} onConsult={() => onConsult([key])}
          action={onSellGift && <button className="button outline" type="button" onClick={() => onSellGift(gift.key)}>Revendre ce cadeau</button>}>
          <p>{details.category} · De la part de {gift.from} · Revente {euros.format(details.resale)}</p>
        </InventoryItem>;
      })}</div>
    </section>}
    {inWardrobe && !items.length && wardrobe && <p>Tenue de départ · État {wardrobe.clothes} % · Réparations {wardrobe.starterOutfitRepairs ?? 0}/{garmentRepairLimit}</p>}
    {inventory && !inWardrobe && !items.length && !displayedGifts.length && <p>Cette rubrique est encore vide.</p>}
    <div className="game-vehicle-list">
      {items.map(item => {
        const condition = wardrobe && item.category === "vêtements" ? garmentStatus(wardrobe, item.id) : undefined;
        const alreadyOwned = owned.includes(item.id);
        const replaceable = condition !== undefined && condition.condition < 100;
        const loan = onTrade && !alreadyOwned && !inventory && item.id < 29 ? furnitureCredit(item.id, loans) : undefined;
        const financed = furnitureOnCredit(item.id, loans);
        const description = <>
          <p>{item.category === "vêtements" ? item.tier ?? "Vêtements" : "Confort +" + item.comfort}
            {" · "}{inventory ? "Revente" : "Prix"} {euros.format(inventory ? item.resale : item.price)}</p>
          {!inventory && cash - item.price < 0 && <p className="hint">Solde après achat comptant · {euros.format(cash - item.price)}</p>}
          {alreadyOwned && condition && <p className="hint">État {condition.condition} % · Réparations {condition.repairs}/{garmentRepairLimit}</p>}
        </>;
        const key = equipmentKey(item.id);
        if (inventory) return <InventoryItem key={key} name={item.name}
          thumbnail={<ReceivedGiftThumbnail kind="equipment" id={item.id}/>} unread={unread.has(key)} onConsult={() => onConsult([key])}
          action={onTrade && <button className="button outline" type="button" disabled={financed} onClick={() => onTrade(item.id, "sell")}>
            {financed ? "Revente après remboursement" : "Revendre"}
          </button>}>
          {description}
        </InventoryItem>;
        return <article key={item.id} className="card">
          <EquipmentImage id={item.id}/>
          <h3>{item.name}</h3>{description}
          <div className="actions">
            <button className="button outline" type="button" disabled={!onTrade || alreadyOwned && !replaceable} onClick={() => onTrade?.(item.id, "cash")}>
              {alreadyOwned && !replaceable ? "Déjà chez toi" : alreadyOwned ? "Remplacer mon vêtement" : "Payer comptant"}
            </button>
            {loan && <button className="button outline" type="button" onClick={() => {
              if (window.confirm("Financer " + item.name + " sur " + loan.remaining + " mois à " + euros.format(loan.payment) + " par mois maximum, sans apport ?")) onTrade?.(item.id, "loan");
            }}>À crédit · {euros.format(loan.payment)}/mois sur {loan.remaining} mois</button>}
            {!loan && onTrade && !alreadyOwned && item.id < 29 && <small className="hint">Plafond du crédit équipement atteint</small>}
          </div>
        </article>;
      })}
    </div>
  </GamePanel>;
}
