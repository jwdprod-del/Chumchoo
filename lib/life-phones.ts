import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { longState } from "./life-long";
import { decide, event, pay, type AdultContext } from "./life-weekly-choice";

export const phoneCatalog = [
  ["Mobi Simple", "Téléphone à touches", 39, 19, .40],
  ["Mobi Pocket", "Smartphone économique", 109, 32, .48],
  ["Orbit Mini", "Reconditionné", 165, 59, .54],
  ["Aster One", "Écran OLED", 279, 72, .58],
  ["Orbit City", "Milieu de gamme", 429, 95, .60],
  ["Aster Trek", "Coque renforcée", 549, 120, .50],
  ["Nova Photo", "Haut de gamme", 779, 159, .64],
  ["Nova Fold", "Écran pliable", 1179, 259, .70],
] as const;

export function repairPrice(model: (typeof phoneCatalog)[number], screen: boolean) {
  return Math.round((model[3] + model[2] * model[4] * (screen ? .24 : .06)) / 5) * 5;
}

export function buyPhone(life: Life, state: AdultLife, id: number): Life {
  const long = longState(state.long);
  const model = phoneCatalog[id];
  if (!model || life.cash < model[2] || state.ended || state.adventure || state.justice?.case?.stage === "custody" || long.phone?.model === id && !long.phone.broken) return life;
  return { ...life, cash: life.cash - model[2], adult: { ...state, long: { ...long, phone: { model: id, broken: false } },
    spend: [...state.spend, { label: "Téléphone · " + model[0], amount: -model[2] }] } };
}

export function phoneIncident({ state, draw }: AdultContext) {
  const phone = state.long?.phone;
  const model = phone && phoneCatalog[phone.model];
  if (!phone || !model || phone.broken || state.recent.includes("phone-repair") || state.week < 4 || draw(731103) >= .033) return;
  const screen = draw(731107) < .68;
  return event("phone-repair", screen ? "Écran de téléphone fissuré" : "Ton téléphone ne charge plus",
    "Ton " + model[0] + " est en panne. Le prix de la réparation dépend de la marque et du modèle.",
    pay("Payer la réparation", repairPrice(model, screen), "Le téléphone fonctionne de nouveau.", { expense: "Réparation · " + model[0] }),
    decide("Reporter la réparation", "Tu peux garder le téléphone en panne ou le remplacer dans la boutique.", {
      stress: 3, resolve: () => ({ long: { phone: { ...phone, broken: screen ? "screen" : "battery" } } }),
    }));
}

export function repairPhone(life: Life, state: AdultLife): Life {
  const long = longState(state.long);
  const phone = long.phone;
  const model = phone && phoneCatalog[phone.model];
  if (!phone?.broken || !model || state.ended || state.adventure || state.justice?.case?.stage === "custody") return life;
  const cost = repairPrice(model, phone.broken === "screen");
  if (life.cash < cost) return life;
  return { ...life, cash: life.cash - cost, adult: { ...state, long: { ...long, phone: { ...phone, broken: false } },
    spend: [...state.spend, { label: "Réparation · " + model[0], amount: -cost }] } };
}
