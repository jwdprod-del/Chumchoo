import { useState } from "react";
import { choiceBlocked } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import type { WeeklyEvent } from "../lib/life-weekly-choice";
import { euros } from "./use-local";

export function GiftImage({ id }: { id: number }) {
  const group = Math.floor(id / 20);
  const cell = id % 20;
  const rows = group === 8 ? 5 : 4;
  return <div className="gift-image pixel-asset" aria-hidden="true" style={{
    backgroundImage: `url("/images/pixel/gifts/planche-${group + 1}.webp")`,
    backgroundSize: `300% ${rows * 100}%`,
    backgroundPosition: `${cell % 3 * 50}% ${Math.floor(cell / 3) * 100 / (rows - 1)}%`,
  }}/>;
}

export function GiftChoices({ event, life, onChoose, disabled }: { event: WeeklyEvent; life: Life; onChoose: (index: number) => void; disabled: boolean }) {
  const catalogue = event.giftOptions ?? [];
  const recipients = [...new Set(catalogue.map(item => item.recipient))];
  const [recipient, setRecipient] = useState(recipients[0]);
  const [id, setId] = useState<number>();
  const [section, setSection] = useState(catalogue[0]?.section);
  const available = catalogue.filter(item => item.recipient === recipient);
  const choice = id === undefined ? undefined : event.options[id];
  const selected = available.find(item => item.option === id);
  const blocked = choice && choiceBlocked(life, choice);
  return <section className="card">
    <h3>Boutique cadeaux</h3>
    <div className="player-form">
      <label>Pour<select value={recipient} onChange={event => { setRecipient(event.target.value); setId(undefined); }}>
        {recipients.map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Cadeau<select value={id ?? ""} onChange={event => setId(event.target.value ? Number(event.target.value) : undefined)}>
        <option value="">Choisir un cadeau</option>
        {[...new Set(available.map(item => item.section))].map(section => <optgroup key={section} label={section}>
          {available.filter(item => item.section === section).map(({ option }) => <option key={option} value={option}>
            {event.options[option].label} · {euros.format(event.options[option].cost ?? 0)}
          </option>)}
        </optgroup>)}</select></label>
      <button className="button outline" type="button" disabled={disabled || id === undefined || Boolean(blocked)}
        onClick={() => { if (id !== undefined) onChoose(id); }}>Offrir le cadeau</button>
    </div>
    {selected && <div className="gift-preview"><GiftImage id={selected.giftId}/><strong>{choice?.label}</strong></div>}
    <details className="gift-catalog">
      <summary>Parcourir les cadeaux illustrés</summary>
      <label className="market-filter">Rayon
        <select value={section} onChange={event => setSection(event.target.value)}>{[...new Set(available.map(item => item.section))].map(name => <option key={name}>{name}</option>)}</select>
      </label>
      <div className="gift-grid">{available.filter(item => item.section === section).map(item => <button type="button" className="button outline"
        key={item.option} aria-pressed={id === item.option} onClick={() => setId(item.option)}>
        <GiftImage id={item.giftId}/><span>{event.options[item.option].label} · {euros.format(event.options[item.option].cost ?? 0)}</span>
      </button>)}</div>
    </details>
    {blocked && <p>Cette dépense dépasse ta limite de découvert.</p>}
    <div className="actions">{event.options.slice(0, 2).map((option, index) => <button type="button" className="button outline" disabled={disabled} key={option.label}
      onClick={() => onChoose(index)}>{option.label}</button>)}</div>
  </section>;
}
