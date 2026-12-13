import { LifeArt } from "./life-art";
import { useState } from "react";
import { GamePanel } from "./game-panel";
import { activeFoodPlan, foodDurations, foodPlanPrice, foodPlans, mealCatalog, mealMonth, type FoodStyle } from "../lib/life-meals";
import { menuTiers, type MenuTier } from "../lib/life-menu-catalog";
import { calendarMonthLabel } from "../lib/life-calendar";
import type { AdultLife } from "../lib/life-adult";
import { euros } from "./use-local";

export function MealPlanner({ state, target, onSave, onCancelPlan, onClose }: {
  state: AdultLife; target: number; onSave: (style: FoodStyle, months: number) => void; onCancelPlan: () => void; onClose: () => void;
}) {
  const month = mealMonth(state.week);
  const old = state.mealPlan?.month === month;
  const active = activeFoodPlan(state.foodPlan, month);
  const next = state.foodPlan?.start === month + 1 ? state.foodPlan : undefined;
  const [style, setStyle] = useState<FoodStyle>(active?.style ?? next?.style ?? "balanced");
  const [duration, setDuration] = useState(active?.months ?? next?.months ?? 3);
  const [browse, setBrowse] = useState(false);
  const [browseTier, setBrowseTier] = useState<MenuTier>();
  const recipeTier = browseTier ?? foodPlans[style].recipe;
  const start = month + Number(old);
  const price = (i: number) => euros.format(foodPlanPrice(target, style, i));
  const priceLast = price(duration - 1);

  return <GamePanel title="Courses et repas" onClose={onClose}>
    <LifeArt sheet="outils" index={13}/>
    <p>Choisis un forfait pour plusieurs mois. Les repas varient automatiquement et les courses sont débitées dans chaque bilan.</p>
    {old && <p>Tes menus de ce mois sont déjà payés. Le nouveau forfait commencera le mois prochain.</p>}
    {active && <p><strong>Forfait {foodPlans[active.style].label.toLowerCase()} en cours</strong> · {euros.format(foodPlanPrice(active.base, active.style, month - active.start))} ce mois-ci · jusqu’à {calendarMonthLabel(active.start + active.months - 1)}</p>}
    {next && <p><strong>Forfait {foodPlans[next.style].label.toLowerCase()} prévu</strong> · à partir de {calendarMonthLabel(next.start)}</p>}
    <form className="card" onSubmit={event => { event.preventDefault(); onSave(style, duration); }}>
      <label className="market-filter">Formule
        <select value={style} onChange={event => setStyle(event.target.value as FoodStyle)}>
          {Object.entries(foodPlans).map(([id, plan]) => <option key={id} value={id}>{plan.label} · {euros.format(foodPlanPrice(target, id as FoodStyle, 0))} le premier mois</option>)}
        </select>
      </label>
      <label className="market-filter">Durée
        <select value={duration} onChange={event => setDuration(Number(event.target.value))}>
          {foodDurations.map(months => <option key={months} value={months}>{months} mois</option>)}
        </select>
      </label>
      <p><strong>{price(0)} le premier mois · {priceLast} le dernier mois</strong><br/>5 % d’économie en plus chaque mois, jusqu’à 20 %. Début en {calendarMonthLabel(start)}.</p>
      <div className="actions">
        <button className="button primary">{active || next ? "Modifier mon forfait" : "Activer mon forfait"}</button>
        {(active || next) && <button type="button" className="button outline" onClick={onCancelPlan}>Revenir aux courses habituelles</button>}
      </div>
    </form>
    <details className="card" onToggle={event => setBrowse(event.currentTarget.open)}>
      <summary>Voir des exemples de repas</summary>
      {browse && <>
        <label className="market-filter">Rayon de recettes
          <select value={recipeTier} onChange={event => setBrowseTier(event.target.value as MenuTier)}>
            {Object.entries(menuTiers).map(([id, tier]) => <option key={id} value={id}>{tier.label}</option>)}
          </select>
        </label>
        <div className="game-vehicle-list">{mealCatalog.filter(menu => menu.tier === recipeTier).map(menu => {
        const index = menu.id - 200;
        const cell = index % 15;
        return <article className="card" key={menu.id}>
          <div className="meal-photo pixel-asset" aria-hidden="true" style={{
            backgroundImage: `url("/images/pixel/menus/planche-${Math.floor(index / 15) + 1}.webp")`,
            backgroundSize: "300% 500%", backgroundPosition: `${cell % 3 * 50}% ${Math.floor(cell / 3) * 25}%`,
          }}/><h3>{menu.name}</h3>
        </article>;
      })}</div></>}
    </details>
  </GamePanel>;
}
