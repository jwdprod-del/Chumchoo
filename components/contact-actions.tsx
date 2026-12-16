import { useState } from "react";
import { contactGiftChoices } from "../lib/life-gifts";
import type { OutingContact } from "../lib/life-planned-outing";
import { euros } from "./use-local";

export type ContactActionProps = {
  onGift?: (contact: OutingContact, name: string, gift: number) => string;
};

export function ContactActions({ contact, name, onGift, onOuting, onEnd, endLabel }: ContactActionProps & {
  contact: OutingContact; name: string; onOuting?: () => void; onEnd?: () => void; endLabel?: string;
}) {
  const [choosingGift, setChoosingGift] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState("");
  if (!onGift && !onOuting && !onEnd) return null;
  return <section className="contact-actions" aria-label={"Actions avec " + name}>
    <div className="actions">
      {onOuting && <button className="button outline" type="button" onClick={onOuting}>Proposer une activité</button>}
      {onGift && <button className="button outline" type="button" aria-expanded={choosingGift} onClick={() => setChoosingGift(open => !open)}>Offrir un cadeau</button>}
      {onEnd && <button className="button outline" type="button" aria-expanded={confirming} onClick={() => setConfirming(open => !open)}>{endLabel ?? "Mettre fin à la relation"}</button>}
    </div>
    {onGift && choosingGift && <form className="player-form" onSubmit={event => {
      event.preventDefault();
      const id = Number(new FormData(event.currentTarget).get("gift"));
      setStatus(onGift(contact, name, id));
      setChoosingGift(false);
    }}>
      <label>Cadeau pour {name}
        <select name="gift">{contactGiftChoices.map(gift => <option key={gift.id} value={gift.id}>{gift.name} · {euros.format(gift.cost)}</option>)}</select>
      </label>
      <button className="button primary">Confirmer le cadeau</button>
    </form>}
    {confirming && onEnd && <div>
      <p>Confirmer la fin de ta relation avec {name} ?</p>
      <div className="actions"><button type="button" className="button outline" onClick={() => setConfirming(false)}>Annuler</button>
        <button type="button" className="button primary" onClick={onEnd}>Confirmer</button></div>
    </div>}
    <span role="status">{status}</span>
  </section>;
}
