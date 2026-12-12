import { useState } from "react";
import { GamePanel } from "./game-panel";
import { dailyPantryCents, findMenu, mealCatalog, mealDays, mealMonthlyExtra, mealSurcharge, menuTotal, repetitiveMenu } from "../lib/life-meals";
import { menuTiers, type Menu, type MenuTier } from "../lib/life-menu-catalog";
import { euros } from "./use-local";

const tiers = Object.entries(menuTiers);


function MenuIngredients({ menu }: { menu: Menu }) {
  return <dl className="game-budget">{menu.ingredients.map(({ name, cents }) =>
    <div key={name}><dt>{name}</dt>{cents !== undefined && <dd>{euros.format(cents / 100)}</dd>}</div>)}</dl>;
}

function menuHealth(menu: Menu) {
  if (!menu.tier) return "";
  const points = menuTiers[menu.tier].health;
  return (points > 0 ? "+" : "−") + Math.abs(points) + " santé dans le jeu";
}


export function MealPlanner({ month, target, saved, savedTotal, onSave, onClose }: {
  month: string; target: number; saved?: number[]; savedTotal?: number; onSave: (menus: number[]) => void; onClose: () => void;
}) {
  const [picked, setPicked] = useState<(number | undefined)[]>(() => saved ?? Array.from({ length: mealDays }));
  const [day, setDay] = useState(0);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("");
  const chosen = picked.filter((id): id is number => id !== undefined);
  const cost = savedTotal ?? menuTotal(chosen, Boolean(saved));
  const repetitive = repetitiveMenu(chosen);
  const ingredients = new Map<string, { portions: number; cents: number }>();
  for (const id of chosen) {
    for (const ingredient of findMenu(id)?.ingredients ?? []) {
      const previous = ingredients.get(ingredient.name) ?? { portions: 0, cents: 0 };
      ingredients.set(ingredient.name, { portions: previous.portions + 1, cents: previous.cents + (ingredient.cents ?? 0) });
    }
  }
  const available = mealCatalog.filter(item => (!category || category === item.tier)
    && (item.name + " " + item.ingredients.map(ingredient => ingredient.name).join(" ")).toLocaleLowerCase("fr").includes(filter.trim().toLocaleLowerCase("fr")));
  const item = findMenu(picked[day] ?? -1);
  function assign(id: number) {
    setPicked(current => current.map((value, i) => i === day ? id : value));
    const next = picked.findIndex((value, i) => value === undefined && i !== day);
    setDay(next < 0 ? day
      : next);
  }

  return <GamePanel title={"Menus et courses · " + month} onClose={onClose}>
    <p>{saved ? "Les courses de ce mois sont déjà payées. Consulte tes menus jour par jour." :
      "Prévois un plat principal par jour. Les effets sur la santé s’appliquent aux repas de chaque semaine, avec une jauge de 0 à 100. Le total inclut un panier de base pour le petit-déjeuner et un repas simple. Il sera débité à la validation."}</p>
    <dl className="game-budget">
      <div><dt>Jours planifiés</dt><dd>{chosen.length}/{mealDays}</dd></div>
      <div><dt>Panier de base inclus</dt><dd>{euros.format(chosen.length * dailyPantryCents / 100)}</dd></div>
      <div><dt>Budget courses prévu</dt><dd>{euros.format(target)}</dd></div>
      <div><dt>{saved ? "Total payé" : "Total du planning"}</dt><dd>{euros.format(cost)}</dd></div>
      {cost > target && <div><dt>Dépassement</dt><dd>{euros.format(cost - target)}</dd></div>}
    </dl>
    <fieldset className="meal-days">
      <legend>{saved ? "Consulter un jour" : "Choisis le jour à remplir ou à modifier"}</legend>
      {picked.map((id, i) => <button key={i} type="button" className="button outline" aria-pressed={i === day}
        onClick={() => setDay(i)} aria-label={"Jour " + (i + 1) + " · " + (id === undefined ? "À choisir" : findMenu(id)?.name)}>
        {i + 1}{id === undefined ? "" : " ✓"}
      </button>)}
    </fieldset>
    <p role="status"><strong>Jour {day + 1}</strong> · {item ? item.name : "À choisir dans le catalogue"}</p>
    {item && <article className="card"><MenuPhoto menu={item}/><h3>{item.name}</h3>
      <p>{euros.format((item.cents + (saved && savedTotal === undefined ? 0 : mealSurcharge(item.tier))) / 100)} par portion{item.tier && " · " + menuHealth(item)}</p>
      {!saved && <button className="text-button" type="button" onClick={() => setPicked(current => current.map((id, i) => day === i ? undefined : id))}>Retirer ce repas</button>}
      <MenuIngredients menu={item}/></article>}
    {!saved && repetitive && <p role="status">Ton personnage se lasse de manger « {repetitive.name} ». Tu peux remplacer certains jours pour varier.</p>}
    {ingredients.size > 0 && <details>
      <summary>Liste des courses · portions à prévoir</summary>
      <p>Panier de base · pain ou céréales, lait ou yaourt, fruits et provisions pour un repas simple.</p>
      <ul>{[...ingredients].sort(([a], [b]) => a.localeCompare(b, "fr")).map(([name, { portions, cents }]) => <li key={name}>{name} · {portions} portion(s){cents > 0 && " · " + euros.format(cents / 100)}</li>)}</ul>
    </details>}
    {!saved && <>
      <details className="card" open>
        <summary>Comparer et compléter avec une gamme</summary>
        <div className="meal-tier-list">
          {tiers.map(([key, { label }]) => {
            const tier = key as MenuTier;
            const menus = mealCatalog.filter(item => item.tier === tier);
            const fullPrice = menuTotal(menus.map(menu => menu.id));
            return <div key={tier}><strong>{label}</strong>
              <p>{euros.format(fullPrice)} pour 30 repas{mealMonthlyExtra[tier] ? " · dont supplément mensuel de " + euros.format(mealMonthlyExtra[tier]) : ""}</p>
              <button className="button outline" type="button" disabled={chosen.length === mealDays} onClick={() =>
                setPicked(current => current.map((id, i) => id ?? menus[i].id))}>Compléter les jours vides</button>
              <button className="text-button" type="button" onClick={() => setPicked(menus.map(menu => menu.id))}>Remplacer les 30 jours</button>
            </div>;
          })}
        </div>
      </details>
      <div className="meal-checkout"><button className="button primary" type="button" disabled={chosen.length !== mealDays} onClick={() => onSave(chosen)}>Valider et payer {euros.format(cost)}</button></div>
      <label className="market-filter">Chercher un plat ou un ingrédient
        <input type="search" value={filter} onChange={event => setFilter(event.target.value)}/>
      </label>
      <label className="market-filter">Gamme de menus
        <select value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">Toutes les gammes</option>{tiers.map(([key, { label }]) => <option key={key} value={key}>{label} · 30 menus</option>)}
        </select>
      </label>
      {!available.length && <p>Aucun menu trouvé.</p>}
      <div className="game-vehicle-list">{available.map(menu => <article className="card" key={menu.id}>
        <MenuPhoto menu={menu}/><h3>{menu.name}</h3>
        <p>{menu.tier && menuTiers[menu.tier].label} · {menuHealth(menu)}</p>
        <details><summary>Ingrédients et prix par portion</summary><MenuIngredients menu={menu}/></details>
        <button className="button outline" type="button" onClick={() => assign(menu.id)}>{item ? "Remplacer" : "Choisir pour"} le jour {day + 1} · {euros.format((menu.cents + mealSurcharge(menu.tier)) / 100)}</button>
      </article>)}</div>
    </>}
  </GamePanel>;
}

function MenuPhoto({ menu }: { menu: Menu }) {
  // IDs 0–199 remain readable in saved plans. Only the four standalone dishes
  // from that catalog have a matching legacy illustration.
  const legacy = menu.tier === undefined;
  if (legacy && menu.id < 196) return null;
  const index = legacy ? menu.id - 176 : menu.id - 200;
  const sheet = Math.floor(index / 15) + 1;
  const cell = legacy ? index : index % 15;
  const columns = legacy ? 4 : 3;
  const rows = legacy ? 6 : 5;
  const image = legacy ? "/images/chumchoo-menus.webp" : "/images/menus/planche-" + sheet + ".webp";

  return <div className="meal-photo" aria-hidden="true" style={{
    backgroundImage: `url("${image}")`,
    backgroundSize: `${columns * 100}% ${rows * 100}%`,
    backgroundPosition: `${cell % columns * (100 / (columns - 1))}% ${Math.floor(cell / columns) * (100 / (rows - 1))}%`,
  }}/>;
}
