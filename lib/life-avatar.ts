const costumes = [
  "Viking aux tresses", "Viking à la barbe rousse", "Zombie farceur", "Zombie aux fleurs", "Squelette en nœud papillon",
  "Reine", "Roi", "Peintre de la Renaissance", "Noble de la Renaissance", "Bouffon du roi",
  "Pompière", "Pompier", "Policier", "Médecin en blouse", "Médecin en tenue de soins",
  "Ouvrier du bâtiment", "Maçonne", "Chef cuisinier", "Jardinière", "Mécanicien",
  "Astronaute", "Sorcière aux étoiles", "Pirate", "Elfe de la forêt", "Robot souriant",
] as const;

export const everydayAvatarCount = 75;
export const playerAvatarCount = everydayAvatarCount + costumes.length;
export const validPlayerAvatar = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value < playerAvatarCount;

export function playerAvatarLabel(id: number) {
  return costumes[id - everydayAvatarCount] ?? "Portrait " + (id + 1);
}
