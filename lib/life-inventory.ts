import { adultState } from "./life-adult";
import { giftDetails, isWardrobeGift, type ReceivedGift } from "./life-birthday-gifts";
import { furnitureCatalog } from "./life-furniture";
import type { Life } from "./life-game";

export const inventorySections = {
  furniture: "Mobilier et équipements",
  wardrobe: "Penderie",
  objects: "Autres objets",
} as const;
export type InventorySection = keyof typeof inventorySections;
export type InventoryKey = `equipment:${number}` | `gift:${string}`;

export const equipmentKey = (id: number): InventoryKey => `equipment:${id}`;
export const receivedKey = (gift: ReceivedGift): InventoryKey => `gift:${gift.key}`;

export function equipmentSection(id: number): InventorySection | undefined {
  if (id === 1 || !furnitureCatalog[id]) return;
  return furnitureCatalog[id].category === "vêtements" ? "wardrobe" : "furniture";
}

export function ownedEquipmentIn(owned: readonly number[], section: InventorySection) {
  const ids = new Set(owned);
  return furnitureCatalog.filter(item => ids.has(item.id) && equipmentSection(item.id) === section);
}

export function consultInventory(life: Life, keys: Iterable<InventoryKey>): Life {
  const seen = new Set(keys);
  const unreadInventory = life.unreadInventory?.filter(key => !seen.has(key));
  return unreadInventory?.length === life.unreadInventory?.length ? life : { ...life, unreadInventory };
}

export function giftSection(gift: ReceivedGift): InventorySection {
  if (isWardrobeGift(gift)) return "wardrobe";
  return gift.kind === "equipment" || giftDetails(gift)?.category === "Maison" ? "furniture" : "objects";
}

export function inventoryEntries(life: Life) {
  const adult = adultState(life);
  const entries = new Map<InventoryKey, InventorySection>();
  for (const id of adult.long?.furniture ?? []) {
    const section = equipmentSection(id);
    if (section) entries.set(equipmentKey(id), section);
  }
  for (const gift of adult.receivedGifts ?? []) {
    if (giftDetails(gift)) entries.set(receivedKey(gift), giftSection(gift));
  }
  return entries;
}

export function trackInventory(previous: Life, next: Life, replacement?: InventoryKey): Life {
  if (previous.seed !== next.seed) return next;
  const before = inventoryEntries(previous);
  const after = inventoryEntries(next);
  const unread = new Set((next.unreadInventory ?? []).filter(key => after.has(key)));
  for (const key of after.keys()) {
    if (!before.has(key) || key === replacement) unread.add(key);
  }
  if (unread.size === (next.unreadInventory?.length ?? 0) && !next.unreadInventory?.some(key => !unread.has(key))) return next;
  return { ...next, unreadInventory: [...unread] };
}
