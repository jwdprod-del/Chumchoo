const atlases = {
  outils: [4, 4],
  telephones: [4, 2],
  inventaire: [7, 3],
  aventures: [4, 2],
  loisirs: [6, 5],
  sport: [4, 2],
  employeurs: [4, 4],
  recruteurs: [5, 5],
  banque: [4, 3],
} as const;

export function LifeArt({ sheet, index, size = "card" }: {
  sheet: keyof typeof atlases;
  index: number;
  size?: "card" | "tile";
}) {
  const [columns, rows] = atlases[sheet];
  return <span aria-hidden="true" className={"life-art life-art-" + size} style={{
    backgroundImage: "url(/images/pixel/" + sheet + ".webp)",
    backgroundSize: (columns * 100) + "% " + (rows * 100) + "%",
    backgroundPosition: ((index % columns) * 100 / (columns - 1)) + "% " + (Math.floor(index / columns) * 100 / (rows - 1)) + "%",
  }}/>;
}
