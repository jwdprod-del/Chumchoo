import type { Life } from "./life-game";
import type { AdultLife } from "./life-adult";
import { gifts } from "./life-gifts";

export const challenges = {
  story: { label: "Histoire en trois phrases", detail: "Écrivez chacun trois phrases inventées avec les mots nuage, porte et étoile." },
  riddle: { label: "Devinette à distance", detail: "Inventez une devinette sur un objet banal et échangez vos réponses dans le jeu." },
  drawing: { label: "Dessin minute", detail: "Imaginez un animal qui pourrait habiter Chumchoo. Dessinez-le sur du papier si vous en avez envie, puis décrivez-le dans le fil." },
  kindness: { label: "Une idée qui aide", detail: "Échangez une idée simple pour accueillir quelqu’un de nouveau dans un groupe fictif." },
} as const;

export type SocialActionKind = "gift" | "challenge" | "flirt";
export type SocialAction = {
  id: string; sender: string; recipient: string; action_kind: SocialActionKind | null;
  action_code: string | null; action_status: "pending" | "accepted" | "declined" | null;
  action_price: number | null; source_seed: number | null; target_seed: number | null;
};

export function applyAccountGifts(life: Life, adult: AdultLife, player: string, actions: SocialAction[], contactName: (id: string) => string): Life {
  const applied = new Set(life.accountGiftEvents);
  let cash = life.cash;
  const spend = [...adult.spend];
  const received = [...(adult.receivedGifts ?? [])];
  let changed = false;
  function once(token: string, action: () => void) {
    if (applied.has(token)) return;
    applied.add(token);
    changed = true;
    action();
  }
  for (const item of actions) {
    if (item.action_kind !== "gift") continue;
    const gift = gifts.find(gift => String(gift.id) === item.action_code);
    if (!gift) continue;
    if (item.sender === player && item.source_seed === life.seed && item.action_price === gift.cost) {
      once(item.id + ":paid", () => {
        cash -= gift.cost;
        spend.push({ label: "Cadeau envoyé · " + gift.name, amount: -gift.cost });
      });
      if (item.action_status === "declined") once(item.id + ":refund", () => {
        cash += gift.cost;
        spend.push({ label: "Cadeau refusé · remboursement", amount: gift.cost });
      });
    }
    if (item.recipient === player && item.target_seed === life.seed && item.action_status === "accepted") {
      once(item.id + ":received", () => received.push({ id: gift.id, key: item.id, from: contactName(item.sender), kind: "gift" }));
    }
  }
  return changed ? { ...life, cash, accountGiftEvents: [...applied], adult: { ...adult, spend, receivedGifts: received } } : life;
}
