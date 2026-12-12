import { useState } from "react";
import { GamePanel } from "./game-panel";
import { dailyPantryCents, findMenu, mealCatalog, mealDays, menuTotal } from "../lib/life-meals";
import { menuTiers, type Menu } from "../lib/life-menu-catalog";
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


export function MealPlanner({ month, target, saved, onSave, onClose }: {
  month: string; target: number; saved?: number[]; onSave: (menus: number[]) => void; onClose: () => void;
}) {
  const [picked, setPicked] = useState<(number | undefined)[]>(() => saved ?? Array.from({ length: mealDays }));
  const [day, setDay] = useState(0);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("");
  const chosen = picked.filter((id): id is number => id !== undefined);
  const cost = menuTotal(chosen);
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
    setDay(Math.min(day + 1, mealDays - 1));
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
    <label className="market-filter">Jour
      <select value={day} onChange={event => setDay(Number(event.target.value))}>
        {picked.map((id, i) => <option key={i} value={i}>Jour {i + 1} · {id === undefined ? "À choisir" : findMenu(id)?.name}</option>)}
      </select>
    </label>
    {item && <article className="card"><MenuPhoto menu={item}/><h3>{item.name}</h3><p>{euros.format(item.cents / 100)} par portion{item.tier && " · " + menuHealth(item)}</p><MenuIngredients menu={item}/></article>}
    {ingredients.size > 0 && <details>
      <summary>Liste des courses · portions à prévoir</summary>
      <p>Panier de base · pain ou céréales, lait ou yaourt, fruits et provisions pour un repas simple.</p>
      <ul>{[...ingredients].sort(([a], [b]) => a.localeCompare(b, "fr")).map(([name, { portions, cents }]) => <li key={name}>{name} · {portions} portion(s){cents > 0 && " · " + euros.format(cents / 100)}</li>)}</ul>
    </details>}
    {!saved && <>
      <div className="actions">
        {tiers.map(([tier, { label }]) => <button key={tier} className="button outline" type="button" onClick={() => {
          const menus = mealCatalog.filter(item => item.tier === tier);
          setPicked(current => current.map((id, i) => id ?? menus[i].id));
        }}>Compléter · {label}</button>)}
        <button className="button primary" type="button" disabled={chosen.length !== mealDays} onClick={() => onSave(chosen)}>Valider et payer {euros.format(cost)}</button>
      </div>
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
        <button className="button outline" type="button" onClick={() => assign(menu.id)}>Jour {day + 1} · {euros.format(menu.cents / 100)}</button>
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
