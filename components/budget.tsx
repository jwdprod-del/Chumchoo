"use client";
import { euros, keys, useLocal } from "./use-local";

const incomeFields = [["salary", "Salaire ou alternance"], ["aid", "Aides et autres revenus"]];
const expensesFields = [
  ["rent", "Loyer et charges"], ["groceries", "Courses"], ["transport", "Transports"],
  ["phone", "Téléphone et abonnements"], ["insurance", "Assurances et santé"], ["pet", "Animal de compagnie"],
  ["other", "Loisirs et autres dépenses"], ["savings", "Épargne et imprévus"],
];
const groups = [
  { label: "Ce qui rentre", fields: incomeFields },
  { label: "Ce que tu dépenses ou mets de côté", fields: expensesFields },
];
const example = { salary: "1200", aid: "150", rent: "510", groceries: "220", transport: "65", phone: "30", insurance: "40", pet: "35", other: "110", savings: "100" };

function amount(raw = "") {
  const value = Number(raw.trim().replace(",", "."));
  return /^\d{0,7}(?:[.,]\d{0,2})?$/.test(raw.trim()) && Number.isFinite(value) && value <= 1_000_000
    ? Math.round(value * 100) : null;
}

export function Budget() {
  const { value: budget, save, ready, error } = useLocal<Record<string, string>>(keys.budget, {});
  const total = (fields: string[][]) => fields.reduce((sum, [id]) => sum + (amount(budget[id]) ?? 0), 0);
  const invalid = [...incomeFields, ...expensesFields].some(([id]) => amount(budget[id]) === null);
  const income = total(incomeFields);
  const spending = total(expensesFields);
  const remainder = income - spending;
  const format = (cents: number) => !ready || invalid ? "—" : euros.format(cents / 100);

  return <div className="tool-grid">
    <form className="card" onSubmit={event => event.preventDefault()}>
      {groups.map(({ label, fields }) =>
        <fieldset key={label} disabled={!ready}>
          <legend>{label}</legend>
          <div className="fields">{fields.map(([id, name]) => <label key={id}>{name}
            <input inputMode="decimal" value={budget[id] ?? ""} placeholder="0 €" maxLength={14}
              aria-invalid={amount(budget[id]) === null} onChange={event => save({ ...budget, [id]: event.target.value })}/>
          </label>)}</div>
        </fieldset>)}
      <div className="actions">
        <button type="button" className="button outline" disabled={!ready} onClick={() => {
          if (Object.values(budget).some(Boolean) && !window.confirm("Remplacer tes montants par ceux de l’exemple ?")) return;
          save(example);
        }}>Essayer un exemple</button>
        <button type="button" className="text-button" disabled={!ready} onClick={() => { if (window.confirm("Effacer les montants de ton budget ?")) save({}); }}>Réinitialiser</button>
      </div>
      <p className="hint">{error ? "La sauvegarde locale est indisponible." : "Tes montants restent dans ce navigateur."}</p>
    </form>
    <aside className="card summary">
      <h2>Ton reste en fin de mois</h2>
      <output>{format(remainder)}</output>
      <p>{invalid ? "Saisis un montant entre 0 et 1 000 000 €, avec deux décimales au maximum." : remainder < 0 ? "Tes sorties dépassent tes revenus. Essaie d’ajuster une dépense." : "Après les dépenses et l’épargne prévues."}</p>
      <dl><div><dt>Revenus</dt><dd>{format(income)}</dd></div><div><dt>Dépenses et épargne</dt><dd>{format(spending)}</dd></div></dl>
    </aside>
  </div>;
}
