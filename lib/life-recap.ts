import type { AdultLife } from "./life-adult";
import { weeksPerYear } from "./life-calendar";
import { furnitureCatalog } from "./life-furniture";
import { eventText, type Life } from "./life-game";
import { retirementAge } from "./life-long";

export function lifeRecap(life: Life, state: AdultLife) {
  const finished = state.ended !== undefined && !(state.ended === "adventure" && (state.adventure?.vitality ?? 0) > 0);
  const title = finished ? "Toute une vie" : life.age >= retirementAge ? "L’heure du bilan" : life.age >= 30 ? "La vie depuis tes 18 ans" : "Les débuts de ta vie";
  const decisions = life.journal.filter(entry => entry.choice !== undefined);
  const memories = decisions.filter(entry => entry.eventId?.startsWith("echo-") || entry.eventId?.startsWith("npc-") || entry.eventId?.startsWith("improv-"));
  const lines = [
    state.jobChanges !== undefined ? "Changements de poste suivis : " + state.jobChanges + "." : "Dernier poste : " + life.job + ".",
    "Décisions inscrites au journal : " + decisions.length + ".",
  ];
  const since = state.long?.furnitureSince ?? {};
  const oldest = (state.long?.furniture ?? []).filter(id => id >= 2 && since[id] !== undefined)
    .map(id => ({ item: furnitureCatalog[id], weeks: state.week - since[id] }))
    .filter(({ item, weeks }) => Boolean(item) && weeks > 0)
    .sort((a, b) => b.weeks - a.weeks)[0];
  if (oldest) {
    const years = Math.floor(oldest.weeks / weeksPerYear);
    const duration = years ? years + (years === 1 ? " an" : " ans") : oldest.weeks + (oldest.weeks === 1 ? " semaine" : " semaines");
    lines.push("La star de l’inventaire : " + oldest.item.name + ", toujours là après " + duration + ".");
  }
  const memory = memories[0] ?? decisions.find(entry => entry.pivotal);
  if (memory?.choice) lines.push("À " + memory.age + " ans, « " + eventText(memory.choice, life) + " » (" + memory.event + ").");
  const echoes = memories.filter(entry => entry.eventId?.startsWith("echo-return-") || entry.eventId?.startsWith("echo-finale-")).length;
  if (echoes > 0) lines.push(echoes === 1 ? "Une vieille histoire a fait son grand retour." : echoes + " retours d’histoires qu’on croyait terminées.");
  return { title, subject: life.name + " · " + life.age + " ans", lines };
}
