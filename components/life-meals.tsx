import { useState } from "react";
import { GamePanel } from "./game-panel";
import { dailyPantryCents, mealCatalog, mealDays, menuTotal } from "../lib/life-meals";
import { euros } from "./use-local";

const categories = [...new Set(mealCatalog.map(item => item.category))];

export function MealPlanner({ month, target, saved, onSave, onClose }: {
  month: string; target: number; saved?: number[]; onSave: (menus: number[]) => void; onClose: () => void;
}) {
  const [picked, setPicked] = useState<(number | undefined)[]>(() => saved ?? Array.from({ length: mealDays }));
  const [day, setDay] = useState(0);
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("");
  const chosen = picked.filter((id): id is number => id !== undefined);
  const cost = menuTotal(chosen);
  const ingredients = new Map<string, number>();
  for (const id of chosen) {
    if (mealCatalog[id].category !== "Cuisine maison") continue;
    for (const ingredient of mealCatalog[id].ingredients) ingredients.set(ingredient, (ingredients.get(ingredient) ?? 0) + 1);
  }
  const available = mealCatalog.filter(item => (!category || category === item.category)
    && (item.name + " " + item.ingredients.join(" ")).toLocaleLowerCase("fr").includes(filter.trim().toLocaleLowerCase("fr")));
  const item = mealCatalog[picked[day] ?? -1];
  function assign(id: number) {
    setPicked(current => current.map((value, i) => i === day ? id : value));
    setDay(Math.min(day + 1, mealDays - 1));
  }

  return <GamePanel title={"Menus et courses · " + month} onClose={onClose}>
    <p>{saved ? "Les courses de ce mois sont déjà payées. Consulte tes menus jour par jour." :
      "Prévois un plat principal par jour. Le total inclut un panier de base pour le petit-déjeuner et un repas simple. Il sera débité à la validation."}</p>
    <dl className="game-budget">
      <div><dt>Jours planifiés</dt><dd>{chosen.length}/{mealDays}</dd></div>
      <div><dt>Panier de base inclus</dt><dd>{euros.format(chosen.length * dailyPantryCents / 100)}</dd></div>
      <div><dt>Budget courses prévu</dt><dd>{euros.format(target)}</dd></div>
      <div><dt>{saved ? "Total payé" : "Total du planning"}</dt><dd>{euros.format(cost)}</dd></div>
      {cost > target && <div><dt>Dépassement</dt><dd>{euros.format(cost - target)}</dd></div>}
    </dl>
    <label className="market-filter">Jour
      <select value={day} onChange={event => setDay(Number(event.target.value))}>
        {picked.map((id, i) => <option key={i} value={i}>Jour {i + 1} · {id === undefined ? "À choisir" : mealCatalog[id].name}</option>)}
      </select>
    </label>
    {item && <article className="card"><MenuPhoto photo={item.photo}/><h3>{item.name}</h3><p>{item.ingredients.join(" · ")}</p></article>}
    {ingredients.size > 0 && <details>
      <summary>Liste des courses · portions à prévoir</summary>
      <p>Panier de base · pain ou céréales, lait ou yaourt, fruits et provisions pour un repas simple.</p>
      <ul>{[...ingredients].sort(([a], [b]) => a.localeCompare(b, "fr")).map(([name, count]) => <li key={name}>{name} · {count}</li>)}</ul>
    </details>}
    {!saved && <>
      <div className="actions">
        <button className="button outline" type="button" onClick={() => setPicked(current => current.map((id, i) => id ?? (i * 13 + 19) % 196))}>Compléter les jours vides</button>
        <button className="button primary" type="button" disabled={chosen.length !== mealDays} onClick={() => onSave(chosen)}>Valider et payer {euros.format(cost)}</button>
      </div>
      <label className="market-filter">Chercher un plat ou un ingrédient
        <input type="search" value={filter} onChange={event => setFilter(event.target.value)}/>
      </label>
      <label className="market-filter">Type de repas
        <select value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">Tous les repas</option>{categories.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      {!available.length && <p>Aucun menu trouvé.</p>}
      <div className="game-vehicle-list">{available.map(menu => <article className="card" key={menu.id}>
        <MenuPhoto photo={menu.photo}/><h3>{menu.name}</h3><p>{menu.ingredients.join(" · ")}</p>
        <button className="button outline" type="button" onClick={() => assign(menu.id)}>Jour {day + 1} · {euros.format(menu.cents / 100)}</button>
      </article>)}</div>
    </>}
  </GamePanel>;
}

function MenuPhoto({ photo }: { photo: number }) {
  return <div className="meal-photo" aria-hidden="true" style={{
    backgroundPosition: `${photo % 4 * (100 / 3)}% ${Math.floor(photo / 4) * 20}%`,
  }}/>;
}
