const costumes = [
  "Viking aux tresses", "Viking à la barbe rousse", "Zombie farceur", "Zombie aux fleurs", "Squelette en nœud papillon",
  "Reine", "Roi", "Peintre de la Renaissance", "Noble de la Renaissance", "Bouffon du roi",
  "Pompière", "Pompier", "Policier", "Médecin en blouse", "Médecin en tenue de soins",
  "Ouvrier du bâtiment", "Maçonne", "Chef cuisinier", "Jardinière", "Mécanicien",
  "Astronaute", "Sorcière aux étoiles", "Pirate", "Elfe de la forêt", "Robot souriant",
] as const;

const counterparts = [
  "Viking aux tresses · Homme", "Viking rousse · Femme", "Zombie farceuse", "Zombie aux fleurs · Homme", "Squelette en nœud papillon · Femme",
  "Roi au manteau violet", "Reine au manteau rouge", "Peintre de la Renaissance · Femme", "Noble de la Renaissance · Homme", "Bouffonne du roi",
  "Pompier · Casque rouge", "Pompière · Casque jaune", "Policière", "Médecin en blouse · Femme", "Médecin en tenue de soins · Homme",
  "Ouvrière du bâtiment", "Maçon", "Cheffe cuisinière", "Jardinier", "Mécanicienne",
  "Astronaute · Femme", "Sorcier aux étoiles", "Pirate · Femme", "Elfe de la forêt · Homme", "Robote souriante",
] as const;

const newCostumes = [
  "Père Noël", "Mère Noël", "Lutin grognon · Homme", "Lutine grognonne · Femme", "Squelette de bal · Homme", "Squelette de bal · Femme",
  "Épouvantail des moissons · Homme", "Épouvantail des moissons · Femme", "Pilote des étoiles · Homme", "Pilote des étoiles · Femme",
  "Adepte du kung-fu des nuages · Homme", "Adepte du kung-fu des nuages · Femme", "Inventeur des portails", "Inventrice des portails",
  "Ingénieur des dimensions", "Ingénieure des dimensions", "Orc émeraude · Homme", "Orc émeraude · Femme", "Elfe des astres · Homme",
  "Elfe des astres · Femme", "Nain des mines de cuivre", "Naine des mines de cuivre", "Barbare des montagnes · Homme", "Barbare des montagnes · Femme",
] as const;

export const everydayAvatarCount = 75;
const costumeSheets = [
  { image: "costumes", labels: costumes, columns: 5, rows: 5 },
  { image: "costume-variants", labels: counterparts, columns: 5, rows: 5 },
  { image: "festive-costumes", labels: newCostumes, columns: 4, rows: 6 },
];

export const playerAvatarCount = everydayAvatarCount + costumes.length + counterparts.length + newCostumes.length;

export function costumeSprite(id: number) {
  let index = id - everydayAvatarCount;
  for (const sheet of costumeSheets) {
    if (index >= 0 && index < sheet.labels.length) return { ...sheet, index };
    index -= sheet.labels.length;
  }
}
export const validPlayerAvatar = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value < playerAvatarCount;

export function playerAvatarLabel(id: number) {
  const sprite = costumeSprite(id);
  return sprite ? sprite.labels[sprite.index] : "Portrait " + (id + 1);
}
