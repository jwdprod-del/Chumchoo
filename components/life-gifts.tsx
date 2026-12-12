import { useState } from "react";
import { choiceBlocked } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import type { WeeklyEvent } from "../lib/life-weekly-choice";
import { euros } from "./use-local";

export function GiftChoices({ event, life, onChoose, disabled }: { event: WeeklyEvent; life: Life; onChoose: (index: number) => void; disabled: boolean }) {
  const catalogue = event.giftOptions ?? [];
  const recipients = [...new Set(catalogue.map(item => item.recipient))];
  const [recipient, setRecipient] = useState(recipients[0]);
  const [id, setId] = useState<number>();
  const available = catalogue.filter(item => item.recipient === recipient);
  const choice = id === undefined ? undefined : event.options[id];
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
    {blocked && <p>Cette dépense dépasse ta limite de découvert.</p>}
    <div className="actions">{event.options.slice(0, 2).map((option, index) => <button type="button" className="button outline" disabled={disabled} key={option.label}
      onClick={() => onChoose(index)}>{option.label}</button>)}</div>
  </section>;
}
