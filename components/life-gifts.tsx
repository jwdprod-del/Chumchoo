import { useState } from "react";
import type { Life } from "../lib/life-game";
import type { GiftRecipient, WeeklyEvent } from "../lib/life-weekly-choice";
import { GamePanel } from "./game-panel";
import { LifeFamilyPhoto, ParentPortrait } from "./life-family-photo";
import { ContactPortrait } from "./life-social";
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

export function GiftRecipientCard({ recipient, country }: { recipient: GiftRecipient; country?: string }) {
  const { name, reason, portrait } = recipient;
  return <div className="gift-recipient">
    <div className="gift-recipient-avatar">
      {portrait.type === "contact" ? <ContactPortrait person={portrait.person} country={country}/>
        : portrait.type === "parent" ? <ParentPortrait cell={portrait.cell}/>
          : <LifeFamilyPhoto album="jeunes" cell={portrait.cell}/>}
    </div>
    <div><strong>{name}</strong><small>{reason}</small></div>
  </div>;
}

export function GiftChoices({ event, life, onChoose, onClose, disabled }: {
  event: WeeklyEvent; life: Life; onChoose: (index: number) => void; onClose: () => void; disabled: boolean;
}) {
  const catalogue = event.giftOptions ?? [];
  const sections = [...new Set(catalogue.map(item => item.section))];
  const [section, setSection] = useState(sections[0]);
  const [picked, setPicked] = useState<number>();
  const choice = picked === undefined ? undefined : event.options[picked];
  const projected = choice ? life.cash - (choice.cost ?? 0) : undefined;
  const footer = <div className="gift-checkout">
    <div aria-live="polite">{choice ? <><strong>{choice.label}</strong><span>{euros.format(choice.cost ?? 0)}{projected !== undefined && projected < 0 && <small> · Solde après achat {euros.format(projected)}</small>}</span></>
      : <span>Choisis un cadeau pour l’offrir.</span>}</div>
    <button className="button primary" type="button" disabled={disabled || picked === undefined}
      onClick={() => { if (picked !== undefined) onChoose(picked); }}>Offrir le cadeau</button>
  </div>;

  return <GamePanel title="Boutique de cadeaux" onClose={onClose} footer={footer}>
    {event.giftRecipient && <GiftRecipientCard recipient={event.giftRecipient} country={life.countryCode}/>}
    <div className="actions gift-alternatives">{event.options.slice(0, 2).map((option, index) => <button type="button"
      className="text-button" disabled={disabled} key={option.label} onClick={() => onChoose(index)}>{option.label}</button>)}</div>
    <div className="gift-shelves" role="group" aria-label="Rayons de la boutique">
      {sections.map(name => <button className="button outline" type="button" key={name}
        aria-pressed={section === name} onClick={() => setSection(name)}>{name}</button>)}
    </div>
    <ul className="gift-shop-list" role="list" aria-label={"Cadeaux · " + section}>
      {catalogue.filter(item => item.section === section).map(item => {
        const option = event.options[item.option];
        return <li key={item.option}>
          <button type="button" className="button outline gift-shop-row" aria-pressed={picked === item.option}
            disabled={disabled} onClick={() => setPicked(item.option)}>
            <GiftImage id={item.giftId}/>
            <span className="gift-shop-details">
              <strong>{option.label}</strong>
              <span>{euros.format(option.cost ?? 0)}</span>
            </span>
          </button>
        </li>;
      })}
    </ul>
  </GamePanel>;
}
