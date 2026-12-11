export function LifeFamilyPhoto({ album, cell }: { album: "jeunes" | "animaux" | "nouveaux-animaux" | "fantastiques"; cell: number }) {
  const columns = album === "jeunes" ? 4 : album === "fantastiques" ? 2 : 3;
  const rows = album === "nouveaux-animaux" ? 2 : columns;
  const column = cell % columns;
  const row = Math.floor(cell / columns);
  return <span aria-hidden="true" className={"life-family-photo life-family-photo-" + album}
    style={{ backgroundPosition: `${column * 100 / (columns - 1)}% ${row * 100 / (rows - 1)}%` }}/>;
}
