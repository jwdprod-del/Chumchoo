import { travelRestricted } from "./life-justice";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import type { Trip, TripRecovery } from "./life-holidays";

const destinations = [
  ["Camping des saules", "Bus et emplacement", 168, 0],
  ["Lac de Madine", "Bus et bungalow partagé", 196, 0],
  ["Les gorges du Verdon", "Covoiturage et camping", 235, 0],
  ["Parc du Morvan", "Train et cabane", 249, 0],
  ["Lac de Vassivière", "Bus et chalet collectif", 278, 0],
  ["Les Hautes Vosges", "Train et gîte", 290, 1],
  ["Cirque de Gavarnie", "Bus et refuge", 324, 1],
  ["Annecy", "Train et auberge", 379, 1],
  ["Massif du Jura", "Train et chalet", 403, 1],
  ["Dolomites", "Train et pension", 579, 1],
  ["Île d’Oléron", "Bus et camping", 316, 2],
  ["Côte de Granit Rose", "Train et chambre d’hôtes", 422, 2],
  ["Saint-Jean-de-Luz", "Train et studio", 468, 2],
  ["Baie de Somme", "Train et gîte", 489, 2],
  ["Côte sauvage de Quiberon", "Train et petite pension", 530, 2],
  ["Valence", "Train et auberge", 455, 3],
  ["Sardaigne", "Ferry et location", 619, 3],
  ["Palma de Majorque", "Avion et appartement", 680, 3],
  ["Crète", "Avion et demi-pension", 775, 3],
  ["Côte amalfitaine", "Train et hôtel", 996, 3],
  ["Bruxelles", "Bus et auberge", 267, 4],
  ["Strasbourg", "Train et pension", 351, 4],
  ["Prague", "Train et appartement", 499, 4],
  ["Vienne", "Train de nuit et hôtel", 639, 4],
  ["Florence", "Train et maison d’hôtes", 735, 4],
  ["Bergen", "Avion et auberge", 849, 5],
  ["Îles Lofoten", "Avion et cabane de pêcheur", 1140, 5],
  ["Islande du Sud", "Avion et gîte", 1290, 5],
  ["Rovaniemi", "Avion et chalet", 1420, 5],
  ["Îles Féroé", "Ferry et pension", 1520, 5],
  ["Djerba", "Avion et hôtel", 590, 6],
  ["Marrakech", "Avion et riad", 705, 6],
  ["Oasis de Tozeur", "Avion et pension", 812, 6],
  ["Merzouga", "Avion et lodge", 960, 6],
  ["Vallée du Dadès", "Avion et maison d’hôtes", 1080, 6],
  ["Hanoï", "Avion et pension", 1190, 7],
  ["Séoul", "Avion et hôtel", 1475, 7],
  ["Kyoto", "Avion et ryokan", 1730, 7],
  ["Taipei", "Avion et hôtel", 1595, 7],
  ["Osaka", "Avion et appartement", 1650, 7],
  ["Guadeloupe", "Avion et bungalow", 1340, 8],
  ["Martinique", "Avion et gîte", 1395, 8],
  ["Seychelles", "Avion et pension au bord de l’eau", 2180, 8],
  ["Île Maurice", "Avion et demi-pension", 2320, 8],
  ["Zanzibar", "Avion et lodge tropical", 1880, 8],
  ["Espagne côté spa", "Train et hôtel avec spa", 1245, 9],
  ["Portugal côté océan", "Avion et suite vue mer", 1825, 9],
  ["Côte d’Azur côté jardin", "Train et hôtel de charme", 2080, 9],
  ["Maldives", "Avion et villa sur pilotis", 2690, 9],
  ["Polynésie", "Avion et séjour tout compris", 3490, 9],
] as const;

export const travelCatalog = destinations.map(([name, packageName, price, photo], id) => {
  const level = Math.min(93, Math.round(10 + (price - 168) / 30));
  const recovery: TripRecovery = id === destinations.length - 1
    ? { health: 100, sleep: 100, energy: 100, food: 100 }
    : { health: level, sleep: Math.min(99, level + id % 7), energy: Math.min(99, level + id % 5), food: Math.min(99, level + id % 11) };
  return { id, name, packageName, price, photo, recovery };
}).sort((a, b) => a.price - b.price);

export function reserveTrip(life: Life, state: AdultLife, id: number, month: number): Life {
  const plan = travelCatalog.find(item => item.id === id);
  if (!plan || travelRestricted(state) || state.adventure || state.ended || state.justice?.case?.stage === "custody" || state.trip?.returns !== undefined || life.cash - plan.price < -350) return life;
  const transport = Math.round(plan.price * .30);
  const stay = Math.round(plan.price * .45);
  const trip: Trip = { name: plan.name, due: month, transport, stay, other: plan.price - transport - stay,
    weeks: 2, reviewed: true, departWeek: state.week, recovery: plan.recovery };
  return { ...life, adult: { ...state, trip } };
}
