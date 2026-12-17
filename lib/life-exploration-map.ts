export type Facing = 0 | 1 | 2 | 3;
export const compass = ["Nord", "Est", "Sud", "Ouest"] as const;
export type Movement = "advance" | "reverse" | "right" | "left" | "back";

const rooms = [[2,6],[2,4],[0,4],[4,4],[0,2],[2,2],[4,2],[0,0],[2,0],[2,-2]] as const;
const corridors = [
  { rooms: [0,1], label: "Couloir d’entrée" },
  { rooms: [1,2], label: "Passage des documents", doors: [2] },
  { rooms: [1,3], label: "Galerie de service", doors: [3] },
  { rooms: [1,5], label: "Couloir du mécanisme" },
  { rooms: [2,4], label: "Coursive ouest", doors: [4] },
  { rooms: [3,6], label: "Couloir du personnel", doors: [6] },
  { rooms: [4,5], label: "Passage de l’atelier" },
  { rooms: [4,7], label: "Galerie des repères", doors: [7] },
  { rooms: [5,8], label: "Couloir du verrou" },
  { rooms: [7,8], label: "Passage du fond", doors: [8] },
  { rooms: [8,9], label: "Seuil de la découverte", doors: [8] },
] as const;

export const roomCount = rooms.length;
export const gateRoom = 8;
export const discoveryRoom = 9;
export const corridorContactRoom = roomCount + 3;
export const corridorEvidenceRoom = roomCount + 7;
export const mainViews: readonly Facing[] = [0,0,3,1,3,1,1,0,0,0];

const coordinates = [...rooms, ...corridors.map(({ rooms: [a,b] }) => [
  (rooms[a][0] + rooms[b][0]) / 2, (rooms[a][1] + rooms[b][1]) / 2,
])];
const directions = [[0,-1],[1,0],[0,1],[-1,0]] as const;

export function opposite(facing: Facing): Facing {
  return ((facing + 2) % 4) as Facing;
}

export function ahead(room: number, facing: Facing) {
  const position = coordinates[room];
  if (!position) return -1;
  const [dx,dy] = directions[facing];
  return coordinates.findIndex(([cx, cy]) => cx === position[0] + dx && cy === position[1] + dy);
}

export function corridorName(room: number) {
  return corridors[room - roomCount]?.label;
}

export function doorBetween(from: number, to: number) {
  if (to < 0 || from < 0) return;
  const room = Math.min(from, to);
  const passage = Math.max(from, to);
  const corridor = corridors[passage - roomCount];
  if (!corridor || !("doors" in corridor) || !(corridor.doors as readonly number[]).includes(room)) return;
  return { id: passage + "-" + room, gate: passage === roomCount + corridors.length - 1 };
}
